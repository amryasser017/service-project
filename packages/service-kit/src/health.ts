import { isHttpTransport } from './http-transport.js';
import { Controller, Get } from '@nestjs/common';

export function createHealthController(service: string, transport: string) {
  @Controller('health')
  class HealthController {
    @Get()
    check() { return { service, transport: isHttpTransport() ? 'http' : transport, status: 'ok', time: new Date().toISOString() }; }
  }
  return HealthController;
}
