import { plainToClass } from 'class-transformer';
import { IsEnum, IsNumber, IsString, IsUrl, Matches, Min, validateSync } from 'class-validator';

enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment = Environment.Development;

  @IsNumber()
  PORT: number = 4100;

  @IsString()
  @IsUrl({ require_tld: false })
  FRONTEND_URL: string = 'http://localhost:3000';

  @IsString()
  ALLOWED_ORIGINS: string = 'http://localhost:3000,http://localhost:5173';

  @IsString()
  AWS_REGION: string = 'us-east-1';

  @IsString()
  S3_BUCKET_NAME: string = 'pdf-extraction-raw-files';

  @IsString()
  @IsUrl({ require_tld: false })
  PYTHON_EXTRACTION_SERVICE_URL: string = 'http://localhost:8000';

  @IsNumber()
  @Min(1000)
  PYTHON_EXTRACTION_TIMEOUT_MS: number = 30000;

  @IsString()
  DEFAULT_NATIVE_TEXT_PROVIDER: string = 'docling';

  @IsString()
  DEFAULT_OCR_PROVIDER: string = 'paddleocr';

  @IsString()
  DEFAULT_LAYOUT_PROVIDER: string = 'docling';

  @IsNumber()
  @Min(1)
  MAX_FILE_SIZE_MB: number = 75;

  @IsNumber()
  @Min(1000)
  RATE_LIMIT_TTL: number = 60000;

  @IsNumber()
  @Min(1)
  RATE_LIMIT_MAX: number = 30;

  @IsString()
  @Matches(/^(error|warn|info|http|verbose|debug|silly)$/i, {
    message: 'LOG_LEVEL must be a valid winston log level',
  })
  LOG_LEVEL: string = 'info';
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToClass(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const errorMessages = errors
      .map((error) => {
        const constraints = error.constraints || {};
        return `${error.property}: ${Object.values(constraints).join(', ')}`;
      })
      .join('\n');

    throw new Error(
      `\nEnvironment validation failed:\n\n${errorMessages}\n\nSee .env.example for reference.\n`,
    );
  }

  return validatedConfig;
}
