import type { Actor } from '@skillbridge/contracts';
import { z as kz } from 'zod';

/** Validation rules for ExperienceAssistDto (applied by ZodValidationPipe before the handler runs). */
export const ExperienceIn = kz.object({ text: kz.string().trim().min(80, 'Write at least a few sentences first (80+ characters)').max(6000), title: kz.string().trim().max(140).optional(), field: kz.string().trim().max(60).optional() });

/**
 * DTO: Text to turn into a structured experience.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class ExperienceAssistDto {
  static readonly schema = ExperienceIn;
}
export interface ExperienceAssistDto extends kz.infer<typeof ExperienceIn> { actor?: Actor }
