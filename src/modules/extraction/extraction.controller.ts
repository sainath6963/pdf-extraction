import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { RunExtractionDto } from './dto/run-extraction.dto';
import { ExtractionService } from './extraction.service';

@ApiTags('extraction')
@Controller('extraction')
export class ExtractionController {
  constructor(private readonly extractionService: ExtractionService) {}

  @Get('providers')
  @ApiOperation({ summary: 'List configured extraction providers by stage' })
  listProviders() {
    return this.extractionService.listProviderCatalog();
  }

  @Post('packages/:packageId/run')
  @ApiOperation({ summary: 'Plan an extraction run for one uploaded document package' })
  runExtraction(@Param('packageId') packageId: string, @Body() dto: RunExtractionDto) {
    return this.extractionService.runExtraction(packageId, dto);
  }

  @Get('packages/:packageId/runs')
  @ApiOperation({ summary: 'List planned extraction runs for one package' })
  listRuns(@Param('packageId') packageId: string) {
    return this.extractionService.listRuns(packageId);
  }

  @Get('packages/:packageId/runs/latest')
  @ApiOperation({ summary: 'Get the latest planned extraction run for one package' })
  getLatestRun(@Param('packageId') packageId: string) {
    return this.extractionService.getLatestRun(packageId);
  }
}
