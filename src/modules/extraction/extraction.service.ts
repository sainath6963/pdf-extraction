import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

import { LoggerService } from '../../common/logger/logger.service';
import { TextractExtractionService } from '../integration/aws-textract/textract-extraction.service';
import { PythonExtractionService } from '../integration/python-extraction/python-extraction.service';
import { WorkflowStoreService } from '../workflow/workflow-store.service';
import { RunExtractionDto } from './dto/run-extraction.dto';
import {
  ExtractionProviderSelections,
  ExtractionRunRecord,
  ExtractionStagePlan,
  LayoutProvider,
  LAYOUT_PROVIDERS,
  NativeTextProvider,
  NATIVE_TEXT_PROVIDERS,
  OcrProvider,
  OCR_PROVIDERS,
  ProviderExecutionPlan,
} from './extraction.types';

@Injectable()
export class ExtractionService {
  constructor(
    private readonly workflowStore: WorkflowStoreService,
    private readonly pythonExtractionService: PythonExtractionService,
    private readonly textractExtractionService: TextractExtractionService,
    private readonly logger: LoggerService,
  ) {}

  listProviderCatalog() {
    return {
      nativeText: {
        purpose: 'Use when the PDF already contains selectable text.',
        providers: NATIVE_TEXT_PROVIDERS.map((provider) =>
          this.pythonExtractionService.buildNativeTextPlan({ provider }),
        ),
      },
      ocr: {
        purpose: 'Use when the PDF is scanned or image-based.',
        providers: OCR_PROVIDERS.map((provider) =>
          this.pythonExtractionService.buildOcrPlan({ provider }),
        ),
      },
      layoutAware: {
        purpose: 'Use when extraction must preserve structure, tables, labels, and coordinates.',
        providers: LAYOUT_PROVIDERS.map((provider) =>
          provider === 'amazon_textract'
            ? this.textractExtractionService.buildLayoutPlan()
            : this.pythonExtractionService.buildLayoutPlan({ provider: 'docling' }),
        ),
      },
      defaults: this.resolveProviderSelections({}),
    };
  }

  listRuns(packageId: string) {
    return this.workflowStore.getPackageOrThrow(packageId).extractionRuns;
  }

  getLatestRun(packageId: string) {
    const runs = this.listRuns(packageId);
    return runs[0] ?? null;
  }

  runExtraction(packageId: string, dto: RunExtractionDto) {
    const documentPackage = this.workflowStore.getPackageOrThrow(packageId);
    const sourceDocument = documentPackage.sourceDocument;

    if (!sourceDocument) {
      throw new BadRequestException('Upload a source document before starting extraction');
    }

    const sourceType = sourceDocument.type === 'uad_3_6_zip' ? 'uad_3_6_zip' : 'pdf';
    const providerSelections = this.resolveProviderSelections(dto);
    const route =
      sourceType === 'uad_3_6_zip'
        ? 'uad_xml_route'
        : dto.forceOcr
          ? 'ocr_first'
          : 'native_text_first';

    const extractionRun: ExtractionRunRecord = {
      id: randomUUID(),
      packageId,
      sourceType,
      status: 'planned',
      route,
      requestedAt: new Date().toISOString(),
      requestedBy: dto.requestedBy,
      canonicalTarget: 'appraisal_document',
      providerSelections,
      stages: this.buildStagePlans({
        sourceType,
        providerSelections,
        forceOcr: dto.forceOcr ?? false,
        enableOcrFallback: dto.enableOcrFallback ?? true,
        includeLayout: dto.includeLayout ?? true,
      }),
      notes: this.buildNotes({
        sourceType,
        forceOcr: dto.forceOcr ?? false,
        includeLayout: dto.includeLayout ?? true,
      }),
    };

    const updatedPackage = this.workflowStore.updatePackage(packageId, (item) => {
      item.extractionRuns = [extractionRun, ...item.extractionRuns];
      return item;
    });

    this.logger.logExtractionEvent('extraction_run_planned', {
      packageId,
      extractionRunId: extractionRun.id,
      route: extractionRun.route,
      providers: extractionRun.providerSelections,
    });

    return {
      package: updatedPackage,
      extractionRun,
    };
  }

  private resolveProviderSelections(dto: Partial<RunExtractionDto>): ExtractionProviderSelections {
    return {
      nativeTextProvider:
        dto.nativeTextProvider ??
        ((process.env.DEFAULT_NATIVE_TEXT_PROVIDER as NativeTextProvider | undefined) || 'docling'),
      ocrProvider:
        dto.ocrProvider ??
        ((process.env.DEFAULT_OCR_PROVIDER as OcrProvider | undefined) || 'paddleocr'),
      layoutProvider:
        dto.layoutProvider ??
        ((process.env.DEFAULT_LAYOUT_PROVIDER as LayoutProvider | undefined) || 'docling'),
    };
  }

  private buildStagePlans(input: {
    sourceType: 'pdf' | 'uad_3_6_zip';
    providerSelections: ExtractionProviderSelections;
    forceOcr: boolean;
    enableOcrFallback: boolean;
    includeLayout: boolean;
  }): ExtractionStagePlan[] {
    const stages: ExtractionStagePlan[] = [];

    if (input.sourceType === 'pdf') {
      stages.push(
        this.buildNativeTextStage(input.providerSelections.nativeTextProvider, !input.forceOcr),
      );
      stages.push(
        this.buildOcrStage(input.providerSelections.ocrProvider, input.forceOcr || input.enableOcrFallback),
      );
    } else {
      stages.push({
        stage: 'native_text',
        enabled: true,
        status: 'planned',
        primaryProvider: 'uad_3_6_xml',
        fallbackProviders: [],
        rationale: 'UAD 3.6 ZIP packages should be parsed from XML first before PDF-oriented OCR.',
        executionPlans: [
          {
            provider: 'uad_3_6_xml',
            runtime: 'python_service',
            entrypoint: `${process.env.PYTHON_EXTRACTION_SERVICE_URL || 'http://localhost:8000'}/uad/xml`,
            capabilities: ['xml_parse', 'canonical_mapping', 'structured_fields'],
            fallbackProviders: [],
          },
        ],
      });
    }

    stages.push(
      this.buildLayoutStage(input.providerSelections.layoutProvider, input.includeLayout),
    );

    return stages;
  }

  private buildNativeTextStage(
    primaryProvider: NativeTextProvider,
    enabled: boolean,
  ): ExtractionStagePlan {
    const orderedProviders = this.orderProviders(primaryProvider, NATIVE_TEXT_PROVIDERS);

    return {
      stage: 'native_text',
      enabled,
      status: 'planned',
      primaryProvider,
      fallbackProviders: orderedProviders.slice(1),
      rationale:
        'Native PDF text extraction is fastest and most accurate when the PDF already contains selectable text.',
      executionPlans: orderedProviders.map((provider) =>
        this.pythonExtractionService.buildNativeTextPlan({
          provider,
          fallbackProviders: orderedProviders.filter((item) => item !== provider),
        }),
      ),
    };
  }

  private buildOcrStage(primaryProvider: OcrProvider, enabled: boolean): ExtractionStagePlan {
    const orderedProviders = this.orderProviders(primaryProvider, OCR_PROVIDERS);

    return {
      stage: 'ocr',
      enabled,
      status: 'planned',
      primaryProvider,
      fallbackProviders: orderedProviders.slice(1),
      rationale:
        'OCR is required for scanned or image-based PDFs and can remain a fallback after native extraction.',
      executionPlans: orderedProviders.map((provider) =>
        this.pythonExtractionService.buildOcrPlan({
          provider,
          fallbackProviders: orderedProviders.filter((item) => item !== provider),
        }),
      ),
    };
  }

  private buildLayoutStage(primaryProvider: LayoutProvider, enabled: boolean): ExtractionStagePlan {
    const executionPlans: ProviderExecutionPlan[] =
      primaryProvider === 'amazon_textract'
        ? [
            this.textractExtractionService.buildLayoutPlan({
              fallbackProviders: ['docling'],
            }),
            this.pythonExtractionService.buildLayoutPlan({
              provider: 'docling',
              fallbackProviders: ['amazon_textract'],
            }),
          ]
        : [
            this.pythonExtractionService.buildLayoutPlan({
              provider: 'docling',
              fallbackProviders: ['amazon_textract'],
            }),
            this.textractExtractionService.buildLayoutPlan({
              fallbackProviders: ['docling'],
            }),
          ];

    return {
      stage: 'layout_aware',
      enabled,
      status: 'planned',
      primaryProvider,
      fallbackProviders: executionPlans.slice(1).map((plan) => plan.provider),
      rationale:
        'Layout-aware extraction preserves tables, labels, sections, and page coordinates for review highlighting.',
      executionPlans,
    };
  }

  private buildNotes(input: {
    sourceType: 'pdf' | 'uad_3_6_zip';
    forceOcr: boolean;
    includeLayout: boolean;
  }) {
    const notes = [
      'NestJS remains the control plane. Python-backed services execute Docling, pdfplumber, PyMuPDF, Tesseract, and PaddleOCR.',
    ];

    if (input.sourceType === 'uad_3_6_zip') {
      notes.push('UAD 3.6 ZIP should route to XML parsing before PDF-oriented extraction stages.');
    }

    if (input.forceOcr) {
      notes.push('OCR-first route was requested explicitly.');
    }

    if (input.includeLayout) {
      notes.push('Layout-aware stage is included so downstream review can use evidence coordinates.');
    }

    return notes;
  }

  private orderProviders<T extends string>(primary: T, providers: readonly T[]): T[] {
    const secondary = providers.filter((provider) => provider !== primary);
    return [primary, ...secondary];
  }
}
