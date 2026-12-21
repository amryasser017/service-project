import { SERVICES } from '@skillbridge/contracts';
import { AppModule } from './app.module.js';
import type { BootstrapOptions } from '@skillbridge/service-kit';

/**
 * How mentorship-service starts. Shared by src/main.ts (long-running server: local, Docker) and
 * api/index.js (Vercel serverless function), so both run exactly the same application.
 */
export const serviceOptions: BootstrapOptions = { name: SERVICES.mentorship.name, module: AppModule, tcpPort: SERVICES.mentorship.port };
