import { SERVICES } from '@skillbridge/contracts';
import { bootstrapService } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';

// Subscribes to every domain event on Redis (@EventPattern) and answers TCP queries.
await bootstrapService({ name: SERVICES.notification.name, module: AppModule, tcpPort: SERVICES.notification.port, subscribeEvents: true });
