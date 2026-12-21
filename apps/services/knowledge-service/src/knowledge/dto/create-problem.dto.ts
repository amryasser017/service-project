import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';
import { mediaSchema as media, tagsSchema as tags } from '../model.js';

/** Validation rules for CreateProblemDto (applied by ZodValidationPipe before the handler runs). */
export const ProblemInput = z.object({
  title: z.string().trim().min(10, 'Summarise the problem in a clear title (10+ characters)').max(140),
  field: z.string().trim().min(2).max(60), category: z.string().trim().min(2).max(60),
  context: z.string().trim().min(20, 'Describe the context (20+ characters)').max(3000),
  challenge: z.string().trim().min(20, 'Describe the challenge (20+ characters)').max(3000),
  tried: z.string().trim().max(2000).default(''),
  helpNeeded: z.string().trim().min(10, 'Say what kind of help you need').max(1000),
  urgency: z.enum(['low', 'normal', 'high']).default('normal'),
  tags,
});

/**
 * DTO: Ask the community about a problem.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class CreateProblemDto {
  static readonly schema = ProblemInput;
}
export interface CreateProblemDto extends z.infer<typeof ProblemInput> { actor?: Actor }
