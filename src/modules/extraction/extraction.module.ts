import { Module } from '@nestjs/common';

import { AwsTextractModule } from '../integration/aws-textract/aws-textract.module';
import { PythonExtractionModule } from '../integration/python-extraction/python-extraction.module';
import { WorkflowModule } from '../workflow/workflow.module';
import { ExtractionController } from './extraction.controller';
import { ExtractionService } from './extraction.service';

@Module({
  imports: [WorkflowModule, PythonExtractionModule, AwsTextractModule],
  controllers: [ExtractionController],
  providers: [ExtractionService],
})
export class ExtractionModule {}
