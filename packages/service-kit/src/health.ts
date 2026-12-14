import { Controller, Get } from '@nestjs/common';

export function createHealthController(service: string, transport: string) {
  @Controller('health')
  class HealthController {
    @Get()
    check() { return { service, transport, status: 'ok', time: new Date().toISOString() }; }
  }
  return HealthController;
}
