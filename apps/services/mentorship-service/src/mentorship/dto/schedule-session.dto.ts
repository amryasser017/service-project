import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for ScheduleSessionDto (applied by ZodValidationPipe before the handler runs). */
export const ScheduleInput = z.object({
  id: z.string(), scheduledAt: z.string().datetime({ offset: true }),
  durationMinutes: z.number().int().refine(n => [30, 45, 60, 90].includes(n), 'Choose 30, 45, 60 or 90 minutes'),
  agenda: z.string().trim().min(5).max(1000),
  meetingLink: z.string().trim().max(300).refine(v => !v || /^https:\/\//.test(v), 'Use an https:// meeting link').default(''),
});

/**
 * DTO: Schedule a mentorship session.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class ScheduleSessionDto {
  static readonly schema = ScheduleInput;
}
export interface ScheduleSessionDto extends z.infer<typeof ScheduleInput> { actor?: Actor }
