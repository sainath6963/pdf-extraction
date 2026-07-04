import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CreateDocumentPackageDto } from './dto/create-document-package.dto';
import { UploadSourceDocumentDto } from './dto/upload-source-document.dto';
import { UploadSupportingDocumentDto } from './dto/upload-supporting-document.dto';
import { DocumentIntakeService } from './document-intake.service';
import { CompleteSourceDocumentDto } from './dto/complete-source-document.dto';
import { PresignSourceDocumentDto } from './dto/presign-source-document.dto';

@ApiTags('document-intake')
@Controller('document-intake')
export class DocumentIntakeController {
  constructor(private readonly documentIntakeService: DocumentIntakeService) {}

  @Post('packages')
  @ApiOperation({ summary: 'Create a new document package' })
  createPackage(@Body() dto: CreateDocumentPackageDto) {
    return this.documentIntakeService.createPackage(dto);
  }

  @Get('packages/:packageId/source-document/content')
  @ApiOperation({ summary: 'Fetch the uploaded source document content' })
  async getSourceDocumentContent(@Param('packageId') packageId: string, @Res() response: Response) {
    const file = await this.documentIntakeService.getSourceDocumentContent(packageId);

    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', String(file.sizeBytes));
    response.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.filename)}"`);
    response.send(file.buffer);
  }

  @Get('packages/:packageId/source-document/url')
  @ApiOperation({ summary: 'Generate a temporary presigned URL for the source document' })
  async getSourceDocumentUrl(@Param('packageId') packageId: string) {
    const url = await this.documentIntakeService.getSourceDocumentUrl(packageId);
    return { url };
  }

  @Post('packages/:packageId/source-document')
  @UseInterceptors(FileInterceptor('sourceDocument'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        sourceDocument: { type: 'string', format: 'binary' },
        sourceType: { type: 'string', enum: ['pdf', 'uad_3_6_zip'] },
        checksum: { type: 'string' },
      },
      required: ['sourceDocument'],
    },
  })
  @ApiOperation({ summary: 'Upload the primary source document (PDF or UAD 3.6 ZIP)' })
  uploadSourceDocument(
    @Param('packageId') packageId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadSourceDocumentDto,
  ) {
    return this.documentIntakeService.uploadSourceDocument(packageId, file, dto);
  }

  @Post('packages/:packageId/supporting-documents')
  @UseInterceptors(FileInterceptor('supportingDocument'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        supportingDocument: { type: 'string', format: 'binary' },
        label: { type: 'string' },
        documentType: { type: 'string' },
      },
      required: ['supportingDocument'],
    },
  })
  @ApiOperation({ summary: 'Upload one supporting document' })
  uploadSupportingDocument(
    @Param('packageId') packageId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadSupportingDocumentDto,
  ) {
    return this.documentIntakeService.uploadSupportingDocument(packageId, file, dto);
  }


  @Post('packages/:packageId/source-document/presign-upload')
@ApiOperation({ summary: 'Get a presigned URL to upload the source document directly to S3' })
presignSourceDocumentUpload(
  @Param('packageId') packageId: string,
  @Body() dto: PresignSourceDocumentDto,
) {
  return this.documentIntakeService.presignSourceDocumentUpload(packageId, dto);
}

@Post('packages/:packageId/source-document/complete')
@ApiOperation({ summary: 'Confirm a direct-to-S3 upload and persist its metadata' })
completeSourceDocumentUpload(
  @Param('packageId') packageId: string,
  @Body() dto: CompleteSourceDocumentDto,
) {
  return this.documentIntakeService.completeSourceDocumentUpload(packageId, dto);
}
}