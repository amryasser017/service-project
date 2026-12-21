import type { Actor } from '@skillbridge/contracts';
import { z as kz } from 'zod';

/** Validation rules for ProblemAssistDto (applied by ZodValidationPipe before the handler runs). */
export const ProblemIn = kz.object({ title: kz.string().trim().min(5).max(140), description: kz.string().trim().min(40, 'Describe the problem a little more (40+ characters)').max(4000), field: kz.string().trim().max(60).optional() });

/**
 * DTO: Problem to analyse.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class ProblemAssistDto {
  static readonly schema = ProblemIn;
}
export interface ProblemAssistDto extends kz.infer<typeof ProblemIn> { actor?: Actor }
