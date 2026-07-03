import { Injectable } from '@nestjs/common';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

@Injectable()
export class DynamoClientService {
  private readonly client: DynamoDBDocumentClient;

  constructor() {
    const isLocal =
      process.env.NODE_ENV !== 'production' ||
      process.env.USE_LOCAL_DYNAMODB === 'true';

    const config: any = {
      region: process.env.AWS_REGION || 'us-east-1',
    };

    if (isLocal) {
      config.endpoint =
        process.env.DYNAMODB_ENDPOINT || 'http://localhost:8000';

      config.credentials = {
        accessKeyId:
          process.env.AWS_ACCESS_KEY_ID || 'dummy',

        secretAccessKey:
          process.env.AWS_SECRET_ACCESS_KEY || 'dummy',
      };

      console.log(
        `Connected to DynamoDB Local : ${config.endpoint}`,
      );
    }

    const client = new DynamoDBClient(config);

    this.client = DynamoDBDocumentClient.from(client, {
      marshallOptions: {
        removeUndefinedValues: true,
      },
    });
  }

  getClient() {
    return this.client;
  }
}