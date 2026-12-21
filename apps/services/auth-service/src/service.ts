import { SERVICES } from '@skillbridge/contracts';
import { AppModule } from './app.module.js';
import type { BootstrapOptions } from '@skillbridge/service-kit';

// auth-service is a plain REST service (HTTP), reached by the API Gateway only.
/**
 * How auth-service starts. Shared by src/main.ts (long-running server: local, Docker) and
 * api/index.js (Vercel serverless function), so both run exactly the same application.
 */
export const serviceOptions: BootstrapOptions = { name: SERVICES.auth.name, module: AppModule, httpPort: SERVICES.auth.port };
