import { SERVICES } from '@skillbridge/contracts';
import { AppModule } from './app.module.js';
import type { BootstrapOptions } from '@skillbridge/service-kit';

// knowledge-service is a REST (HTTP) service behind the API Gateway.
/**
 * How knowledge-service starts. Shared by src/main.ts (long-running server: local, Docker) and
 * api/index.js (Vercel serverless function), so both run exactly the same application.
 */
export const serviceOptions: BootstrapOptions = { name: SERVICES.knowledge.name, module: AppModule, httpPort: SERVICES.knowledge.port };
