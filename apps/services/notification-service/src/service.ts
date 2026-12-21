import { SERVICES } from '@skillbridge/contracts';
import { AppModule } from './app.module.js';
import type { BootstrapOptions } from '@skillbridge/service-kit';

// Subscribes to every domain event on Redis (@EventPattern), answers TCP queries and serves the
// live notification stream (Server-Sent Events) over HTTP.
/**
 * How notification-service starts. Shared by src/main.ts (long-running server: local, Docker) and
 * api/index.js (Vercel serverless function), so both run exactly the same application.
 */
export const serviceOptions: BootstrapOptions = { name: SERVICES.notification.name, module: AppModule, tcpPort: SERVICES.notification.port, httpPort: SERVICES.notification.httpPort, subscribeEvents: true };
