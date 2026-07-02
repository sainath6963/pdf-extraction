import { Injectable } from '@nestjs/common';

import { ProviderExecutionPlan } from '../../extraction/extraction.types';

@Injectable()
export class TextractExtractionService {
  buildLayoutPlan(input?: { fallbackProviders?: string[] }): ProviderExecutionPlan {
    return {
      provider: 'amazon_textract',
      runtime: 'aws_managed',
      entrypoint: `aws://${process.env.AWS_REGION || 'us-east-1'}/textract/analyze-document`,
      capabilities: ['layout_parse', 'forms', 'tables', 'coordinates'],
      fallbackProviders: input?.fallbackProviders ?? [],
    };
  }
}
