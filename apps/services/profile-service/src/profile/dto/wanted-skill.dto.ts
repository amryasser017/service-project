import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';
import { FORMATS, LEVELS } from './common.js';

/** Validation rules for WantedSkillDto (applied by ZodValidationPipe before the handler runs). */
export const WantedInput = z.object({
  name: z.string().trim().min(2).max(60), category: z.string().trim().min(2).max(60),
  currentLevel: z.enum(LEVELS).default('beginner'), objective: z.string().trim().max(500).default(''),
  format: z.enum(FORMATS).default('online'), language: z.string().trim().min(2).max(30).default('English'),
});

/**
 * DTO: A skill the member wants to learn.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class WantedSkillDto {
  static readonly schema = WantedInput;
}
export interface WantedSkillDto extends z.infer<typeof WantedInput> { actor?: Actor }
