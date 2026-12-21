import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for CreatePostDto (applied by ZodValidationPipe before the handler runs). */
export const PostInput = z.object({
  id: z.string(), kind: z.enum(['discussion', 'resource', 'session', 'project']).default('discussion'),
  title: z.string().trim().min(5).max(140), body: z.string().trim().min(10).max(6000),
  link: z.string().trim().max(400).refine(v => !v || /^https?:\/\//.test(v), 'Links must start with http:// or https://').optional(),
  eventAt: z.string().datetime({ offset: true }).optional(),
});

/**
 * DTO: Write a post in a community.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class CreatePostDto {
  static readonly schema = PostInput;
}
export interface CreatePostDto extends z.infer<typeof PostInput> { actor?: Actor }
