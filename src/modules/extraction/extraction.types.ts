export const NATIVE_TEXT_PROVIDERS = ['docling', 'pdfplumber', 'pymupdf'] as const;
export type NativeTextProvider = (typeof NATIVE_TEXT_PROVIDERS)[number];

export const OCR_PROVIDERS = ['tesseract', 'paddleocr'] as const;
export type OcrProvider = (typeof OCR_PROVIDERS)[number];

export const LAYOUT_PROVIDERS = ['docling', 'amazon_textract'] as const;
export type LayoutProvider = (typeof LAYOUT_PROVIDERS)[number];

export const EXTRACTION_STAGE_TYPES = ['native_text', 'ocr', 'layout_aware'] as const;
export type ExtractionStageType = (typeof EXTRACTION_STAGE_TYPES)[number];

export const EXTRACTION_RUN_STATUSES = ['planned', 'queued', 'completed', 'failed'] as const;
export type ExtractionRunStatus = (typeof EXTRACTION_RUN_STATUSES)[number];

export const EXTRACTION_ROUTES = ['native_text_first', 'ocr_first', 'uad_xml_route'] as const;
export type ExtractionRoute = (typeof EXTRACTION_ROUTES)[number];

export const EXTRACTION_RUNTIME_TYPES = ['python_service', 'aws_managed'] as const;
export type ExtractionRuntimeType = (typeof EXTRACTION_RUNTIME_TYPES)[number];

export interface ProviderExecutionPlan {
  provider: string;
  runtime: ExtractionRuntimeType;
  entrypoint: string;
  capabilities: string[];
  fallbackProviders: string[];
}

export interface ExtractionStagePlan {
  stage: ExtractionStageType;
  enabled: boolean;
  status: 'planned';
  primaryProvider: string;
  fallbackProviders: string[];
  rationale: string;
  executionPlans: ProviderExecutionPlan[];
}

export interface ExtractionProviderSelections {
  nativeTextProvider: NativeTextProvider;
  ocrProvider: OcrProvider;
  layoutProvider: LayoutProvider;
}

export interface ExtractionRunRecord {
  id: string;
  packageId: string;
  sourceType: 'pdf' | 'uad_3_6_zip';
  status: ExtractionRunStatus;
  route: ExtractionRoute;
  requestedAt: string;
  requestedBy?: string;
  canonicalTarget: 'appraisal_document';
  providerSelections: ExtractionProviderSelections;
  stages: ExtractionStagePlan[];
  notes: string[];
}
