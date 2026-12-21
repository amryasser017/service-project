import { Logger } from '@nestjs/common';
import { envInt, isHttpTransport } from '@skillbridge/service-kit';
import { createGatewayApp } from './app.js';

const logger = new Logger('api-gateway');
const app = await createGatewayApp();
const port = envInt('PORT', 4000);
await app.listen(port, '0.0.0.0');
logger.log(`API Gateway listening on http://0.0.0.0:${port}${isHttpTransport() ? ' (HTTP transport to services)' : ''}`);
