import { SERVICES } from '@skillbridge/contracts';
import { bootstrapService } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';

// Subscribes to every domain event on Redis (@EventPattern), answers TCP queries and serves the
// live notification stream (Server-Sent Events) over HTTP.
await bootstrapService({ name: SERVICES.notification.name, module: AppModule, tcpPort: SERVICES.notification.port, httpPort: SERVICES.notification.httpPort, subscribeEvents: true });
