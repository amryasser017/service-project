import { SERVICES } from '@skillbridge/contracts';
import { bootstrapService } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';

// knowledge-service is a REST (HTTP) service behind the API Gateway.
await bootstrapService({ name: SERVICES.knowledge.name, module: AppModule, httpPort: SERVICES.knowledge.port });
