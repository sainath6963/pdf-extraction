import { Injectable } from '@nestjs/common';

import { LoggerService } from '../../../common/logger/logger.service';
import {
  NativeTextProvider,
  OcrProvider,
  ProviderExecutionPlan,
} from '../../extraction/extraction.types';

@Injectable()
export class PythonExtractionService {
  private readonly baseUrl =
    process.env.PYTHON_EXTRACTION_SERVICE_URL || 'http://localhost:8000';

  constructor(private readonly logger: LoggerService) {}

  buildNativeTextPlan(input: {
    provider: NativeTextProvider;
    fallbackProviders?: string[];
  }): ProviderExecutionPlan {
    const plan = {
      provider: input.provider,
      runtime: 'python_service' as const,
      entrypoint: `${this.baseUrl}/native-text/${input.provider}`,
      capabilities: ['text_extract', 'page_text', 'digital_pdf'],
      fallbackProviders: input.fallbackProviders ?? [],
    };

    this.logger.debug(
      `Prepared native text provider plan for ${input.provider}`,
      'PythonExtractionService',
    );

    return plan;
  }

  buildOcrPlan(input: {
    provider: OcrProvider;
    fallbackProviders?: string[];
  }): ProviderExecutionPlan {
    const capabilities =
      input.provider === 'paddleocr'
        ? ['ocr', 'line_detection', 'multilingual_support']
        : ['ocr', 'scanned_pdf', 'local_runtime'];

    return {
      provider: input.provider,
      runtime: 'python_service',
      entrypoint: `${this.baseUrl}/ocr/${input.provider}`,
      capabilities,
      fallbackProviders: input.fallbackProviders ?? [],
    };
  }

  buildLayoutPlan(input: {
    provider: 'docling';
    fallbackProviders?: string[];
  }): ProviderExecutionPlan {
    return {
      provider: input.provider,
      runtime: 'python_service',
      entrypoint: `${this.baseUrl}/layout/${input.provider}`,
      capabilities: ['layout_parse', 'tables', 'sections', 'coordinates'],
      fallbackProviders: input.fallbackProviders ?? [],
    };
  }
}
