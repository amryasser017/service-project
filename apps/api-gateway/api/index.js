// Vercel serverless entry for the API Gateway: the single public backend address of SkillBridge.
// Every path is rewritten here (see vercel.json); the NestJS app is created once per instance.
import { createServerlessHandler } from '@skillbridge/service-kit';
import { createGatewayApp } from '../dist/app.js';

export default createServerlessHandler(() => createGatewayApp());
