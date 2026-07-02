import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { WorkflowStoreService } from './workflow-store.service';

@ApiTags('workflow')
@Controller('workflow')
export class WorkflowController {
  constructor(private readonly workflowStore: WorkflowStoreService) {}

  @Get('packages')
  @ApiOperation({ summary: 'List created document packages' })
  listPackages() {
    return this.workflowStore.listPackages();
  }

  @Get('packages/:packageId')
  @ApiOperation({ summary: 'Get one document package by id' })
  getPackage(@Param('packageId') packageId: string) {
    return this.workflowStore.getPackageOrThrow(packageId);
  }
}
