import { Module } from '@nestjs/common';

import { AwsS3Module } from '../integration/aws-s3/aws-s3.module';
import { WorkflowModule } from '../workflow/workflow.module';
import { DocumentIntakeController } from './document-intake.controller';
import { DocumentIntakeService } from './document-intake.service';

@Module({
  imports: [AwsS3Module, WorkflowModule],
  controllers: [DocumentIntakeController],
  providers: [DocumentIntakeService],
})
export class DocumentIntakeModule {}
