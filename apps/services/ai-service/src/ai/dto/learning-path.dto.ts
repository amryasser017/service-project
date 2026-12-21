import type { Actor } from '@skillbridge/contracts';
import { z as kz } from 'zod';

/** Validation rules for LearningPathDto (applied by ZodValidationPipe before the handler runs). */
export const LearningIn = kz.object({ goal: kz.string().trim().min(5).max(200), interests: kz.array(kz.string().trim().max(40)).max(10).default([]), currentSkills: kz.array(kz.string().trim().max(60)).max(15).default([]) });

/**
 * DTO: Goal for a learning path.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class LearningPathDto {
  static readonly schema = LearningIn;
}
export interface LearningPathDto extends kz.infer<typeof LearningIn> { actor?: Actor }
