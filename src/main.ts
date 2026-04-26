import 'dotenv/config';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AppLogger } from './common/logging/app-logger.service';
import { buildValidationException } from './common/validation/validation-pipe-factory.utils';

let processGuardsAdded = false;

function attachProcessGuards(
  app: INestApplication,
  appLogger: AppLogger,
): void {
  if (processGuardsAdded) {
    return;
  }
  processGuardsAdded = true;
  let closing = false;
  const shutdown = async (reason: string, err: unknown) => {
    if (closing) {
      return;
    }
    closing = true;
    const stack = err instanceof Error ? err.stack : String(err);
    if (reason === 'uncaughtException') {
      appLogger.fatal(
        reason +
          (err instanceof Error ? `: ${err.message}` : ` ${String(err)}`),
        stack,
        'Process',
      );
    } else {
      appLogger.error(
        reason +
          (err instanceof Error ? `: ${err.message}` : ` ${String(err)}`),
        stack,
        'Process',
      );
    }
    try {
      await app.close();
    } catch (closeErr) {
      appLogger.error(
        closeErr instanceof Error ? closeErr.message : String(closeErr),
        closeErr instanceof Error ? closeErr.stack : undefined,
        'Process',
      );
    }
    process.exit(1);
  };
  process.on('uncaughtException', (err) => {
    void shutdown('uncaughtException', err);
  });
  process.on('unhandledRejection', (reason) => {
    void shutdown('unhandledRejection', reason);
  });
}

async function bootstrap() {
  const appLogger = new AppLogger();
  const app = await NestFactory.create(AppModule.forRoot({ appLogger }), {
    bufferLogs: true,
    logger: appLogger,
  });
  app.useLogger(appLogger);
  const configService = app.get(ConfigService);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) => buildValidationException(errors),
    }),
  );
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Knowledge Hub')
    .setDescription('REST API for articles, categories, comments, and users')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('doc', app, document);
  const port = configService.get<number>('PORT', 4000);
  await app.listen(port);
  attachProcessGuards(app, appLogger);
}

bootstrap().catch((err) => {
  const logger = new AppLogger();
  logger.error(
    err instanceof Error ? err.message : String(err),
    err instanceof Error ? err.stack : undefined,
    'Bootstrap',
  );
  process.exit(1);
});
