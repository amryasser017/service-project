// Vercel serverless entry for notification-service.
// Every request is rewritten here (see vercel.json). The NestJS app is created once per
// function instance and then reused; message patterns arrive on POST /_rpc and broker events
// (webhooks) on POST /_events, because Vercel functions cannot keep TCP or Redis connections.
import { createServerlessHandler } from '@skillbridge/service-kit';
import { serviceOptions } from '../dist/service.js';

export default createServerlessHandler(serviceOptions);
