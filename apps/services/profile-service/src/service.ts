import { SERVICES } from '@skillbridge/contracts';
import { AppModule } from './app.module.js';
import type { BootstrapOptions } from '@skillbridge/service-kit';

// profile-service has no HTTP port: the gateway, exchange-service and mentorship-service
// call it over TCP message patterns; it also listens to broker events.
/**
 * How profile-service starts. Shared by src/main.ts (long-running server: local, Docker) and
 * api/index.js (Vercel serverless function), so both run exactly the same application.
 */
export const serviceOptions: BootstrapOptions = { name: SERVICES.profile.name, module: AppModule, tcpPort: SERVICES.profile.port, subscribeEvents: true };
