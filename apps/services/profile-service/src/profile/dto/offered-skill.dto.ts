import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';
import { FORMATS, LEVELS } from './common.js';

/** Validation rules for OfferedSkillDto (applied by ZodValidationPipe before the handler runs). */
export const OfferedInput = z.object({
  name: z.string().trim().min(2).max(60), category: z.string().trim().min(2).max(60),
  level: z.enum(LEVELS), description: z.string().trim().max(800).default(''),
  teachingExperience: z.string().trim().max(300).default(''), availability: z.string().trim().max(120).default(''),
  format: z.enum(FORMATS).default('online'), language: z.string().trim().min(2).max(30).default('English'),
});

/**
 * DTO: A skill the member can teach.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class OfferedSkillDto {
  static readonly schema = OfferedInput;
}
export interface OfferedSkillDto extends z.infer<typeof OfferedInput> { actor?: Actor }
