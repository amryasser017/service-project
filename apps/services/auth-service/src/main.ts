import { SERVICES } from '@skillbridge/contracts';
import { bootstrapService } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';

// auth-service is a plain REST service (HTTP), reached by the API Gateway only.
await bootstrapService({ name: SERVICES.auth.name, module: AppModule, httpPort: SERVICES.auth.port });
