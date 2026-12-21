import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';
import { mediaSchema as media, tagsSchema as tags } from '../model.js';

/** Validation rules for CreateResponseDto (applied by ZodValidationPipe before the handler runs). */
export const ResponseInput = z.object({
  kind: z.enum(['comment', 'solution', 'experience', 'question']).default('comment'),
  body: z.string().trim().min(2).max(5000),
  parentId: z.string().optional(),
  linkedExperienceId: z.string().optional(),
});

/**
 * DTO: Answer a problem or comment on an experience.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class CreateResponseDto {
  static readonly schema = ResponseInput;
}
export interface CreateResponseDto extends z.infer<typeof ResponseInput> { actor?: Actor }
