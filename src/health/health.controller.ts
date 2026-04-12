import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';

@Controller()
export class HealthController {
  @Public()
  @Get()
  getRoot() {
    return { status: 'ok' };
  }

  @Public()
  @Get('health')
  getHealth() {
    return { status: 'ok' };
  }
}
