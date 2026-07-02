import { Controller, Get } from '@nestjs/common';

import { LoggerService } from './common/logger/logger.service';
import { WorkflowStoreService } from './modules/workflow/workflow-store.service';

@Controller()
export class AppController {
  constructor(
    private readonly logger: LoggerService,
    private readonly workflowStore: WorkflowStoreService,
  ) {}

  @Get()
  getRoot() {
    return {
      name: 'PDF Extraction API',
      version: '0.1.0',
      description: 'Initial backend slice for package intake and raw file handling.',
      environment: process.env.NODE_ENV || 'development',
      documentation: '/api/docs',
      endpoints: {
        health: 'GET /health',
        workflow: {
          list: 'GET /workflow/packages',
          detail: 'GET /workflow/packages/:packageId',
        },
        intake: {
          create: 'POST /document-intake/packages',
          uploadSourceDocument: 'POST /document-intake/packages/:packageId/source-document',
          uploadSupportingDocument:
            'POST /document-intake/packages/:packageId/supporting-documents',
        },
      },
    };
  }

  @Get('health')
  getHealth() {
    const packageCount = this.workflowStore.listPackages().length;
    this.logger.log('Health check passed', 'AppController');

    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      services: {
        api: 'operational',
        storage: 's3-placeholder',
      },
      packageCount,
    };
  }
}
