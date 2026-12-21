import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for CreateExchangeDto (applied by ZodValidationPipe before the handler runs). */
export const CreateInput = z.object({
  providerId: z.string().min(1),
  skillId: z.string().min(1),
  type: z.enum(['credit', 'direct']),
  returnSkillId: z.string().optional(),
  durationMinutes: z.number().int().refine(n => [30, 60, 90, 120].includes(n), 'Choose 30, 60, 90 or 120 minutes'),
  scheduledAt: z.string().datetime({ offset: true }).optional(),
  format: z.enum(['online', 'in_person', 'hybrid', 'async']).default('online'),
  message: z.string().trim().min(10, 'Introduce yourself and what you hope to learn (10+ characters)').max(1000),
});

/**
 * DTO: Request a skill exchange.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class CreateExchangeDto {
  static readonly schema = CreateInput;
}
export interface CreateExchangeDto extends z.infer<typeof CreateInput> { actor?: Actor }
