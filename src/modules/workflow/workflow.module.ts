import { Module } from '@nestjs/common';

import { WorkflowController } from './workflow.controller';
import { WorkflowStoreService } from './workflow-store.service';

@Module({
  controllers: [WorkflowController],
  providers: [WorkflowStoreService],
  exports: [WorkflowStoreService],
})
export class WorkflowModule {}
