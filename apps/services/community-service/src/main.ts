import { SERVICES } from '@skillbridge/contracts';
import { bootstrapService } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';

await bootstrapService({ name: SERVICES.community.name, module: AppModule, tcpPort: SERVICES.community.port });
