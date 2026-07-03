import { Injectable, NotFoundException } from '@nestjs/common';
import {
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

import { DynamoClientService } from './dynamo.client';
import { DocumentPackage } from '../../modules/workflow/workflow.types';

@Injectable()
export class WorkflowRepository {
  private readonly table =
    process.env.WORKFLOW_TABLE_NAME ||
    'pdf-extraction-workflow';

  constructor(
    private readonly dynamo: DynamoClientService,
  ) {}

  async createPackage(
    item: DocumentPackage,
  ): Promise<DocumentPackage> {
    await this.dynamo.getClient().send(
      new PutCommand({
        TableName: this.table,
        Item: item,
      }),
    );

    return item;
  }

  async getPackage(
    packageId: string,
  ): Promise<DocumentPackage> {
    const response =
      await this.dynamo.getClient().send(
        new GetCommand({
          TableName: this.table,
          Key: {
            id: packageId,
          },
        }),
      );

    if (!response.Item) {
      throw new NotFoundException(
        `Package ${packageId} not found`,
      );
    }

    return response.Item as DocumentPackage;
  }

  async listPackages(): Promise<DocumentPackage[]> {
    const response =
      await this.dynamo.getClient().send(
        new ScanCommand({
          TableName: this.table,
        }),
      );

    return (
      (response.Items as DocumentPackage[]) || []
    ).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  async updatePackage(
    item: DocumentPackage,
  ): Promise<DocumentPackage> {
    await this.dynamo.getClient().send(
      new PutCommand({
        TableName: this.table,
        Item: item,
      }),
    );

    return item;
  }
}