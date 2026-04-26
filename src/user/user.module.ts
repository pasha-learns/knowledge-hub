import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { StripSensitiveUserFieldsInterceptor } from '../common/interceptors/strip-sensitive-user-fields.interceptor';
import { UserService } from './user.service';
import { UserController } from './user.controller';

@Module({
  imports: [ConfigModule],
  controllers: [UserController],
  providers: [UserService, StripSensitiveUserFieldsInterceptor],
  exports: [UserService],
})
export class UserModule {}
