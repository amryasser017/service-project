import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for RequestMentorshipDto (applied by ZodValidationPipe before the handler runs). */
export const RequestInput = z.object({
  mentorId: z.string().min(1),
  direction: z.enum(['traditional', 'reverse']),
  topic: z.string().trim().min(3).max(120),
  goals: z.string().trim().min(20, 'Describe your goals (20+ characters)').max(1500),
  message: z.string().trim().min(10).max(1000),
});

/**
 * DTO: Ask a mentor for mentorship.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class RequestMentorshipDto {
  static readonly schema = RequestInput;
}
export interface RequestMentorshipDto extends z.infer<typeof RequestInput> { actor?: Actor }
