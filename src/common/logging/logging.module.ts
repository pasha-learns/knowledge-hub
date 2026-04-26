import { DynamicModule, Global, Module } from '@nestjs/common';
import { AppLogger } from './app-logger.service';

@Global()
@Module({})
export class LoggingModule {
  static forRoot(appLogger: AppLogger): DynamicModule {
    return {
      module: LoggingModule,
      providers: [{ provide: AppLogger, useValue: appLogger }],
      exports: [AppLogger],
    };
  }
}
