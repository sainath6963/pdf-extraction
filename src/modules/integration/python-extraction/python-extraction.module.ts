import { Module } from '@nestjs/common';

import { LoggerModule } from '../../../common/logger/logger.module';
import { PythonExtractionService } from './python-extraction.service';

@Module({
  imports: [LoggerModule],
  providers: [PythonExtractionService],
  exports: [PythonExtractionService],
})
export class PythonExtractionModule {}
