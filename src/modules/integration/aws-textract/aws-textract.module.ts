import { Module } from '@nestjs/common';

import { TextractExtractionService } from './textract-extraction.service';

@Module({
  providers: [TextractExtractionService],
  exports: [TextractExtractionService],
})
export class AwsTextractModule {}
