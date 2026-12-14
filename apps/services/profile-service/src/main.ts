import { SERVICES } from '@skillbridge/contracts';
import { bootstrapService } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';

// profile-service has no HTTP port: the gateway, exchange-service and mentorship-service
// call it over TCP message patterns; it also listens to broker events.
await bootstrapService({ name: SERVICES.profile.name, module: AppModule, tcpPort: SERVICES.profile.port, subscribeEvents: true });
