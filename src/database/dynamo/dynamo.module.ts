import { Global, Module } from '@nestjs/common';

import { DynamoClientService } from './dynamo.client';
import { WorkflowRepository } from './workflow.repository';

@Global()
@Module({
  providers: [
    DynamoClientService,
    WorkflowRepository,
  ],
  exports: [
    DynamoClientService,
    WorkflowRepository,
  ],
})
export class DynamoModule {}