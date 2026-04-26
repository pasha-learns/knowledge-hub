import {
  DynamicModule,
  MiddlewareConsumer,
  Module,
  NestModule,
} from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { StorageModule } from './storage/storage.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { ArticleModule } from './article/article.module';
import { CategoryModule } from './category/category.module';
import { CommentModule } from './comment/comment.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { getAccessJwtSecret, getAccessTokenTtl } from './common/jwt-config';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { AppLogger } from './common/logging/app-logger.service';
import { LoggingModule } from './common/logging/logging.module';
import { HealthController } from './health/health.controller';

@Module({})
export class AppModule implements NestModule {
  static forRoot(options: { appLogger: AppLogger }): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        LoggingModule.forRoot(options.appLogger),
        StorageModule,
        JwtModule.registerAsync({
          global: true,
          imports: [ConfigModule],
          inject: [ConfigService],
          useFactory: (config: ConfigService) => ({
            secret: getAccessJwtSecret(config),
            signOptions: {
              expiresIn: getAccessTokenTtl(config),
            },
          }),
        }),
        UserModule,
        AuthModule,
        ArticleModule,
        CategoryModule,
        CommentModule,
      ],
      controllers: [HealthController],
      providers: [
        RequestLoggerMiddleware,
        {
          provide: APP_FILTER,
          useFactory: (logger: AppLogger) => new AllExceptionsFilter(logger),
          inject: [AppLogger],
        },
        {
          provide: APP_GUARD,
          useClass: JwtAuthGuard,
        },
      ],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
