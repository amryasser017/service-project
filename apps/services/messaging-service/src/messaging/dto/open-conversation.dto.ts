import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for OpenConversationDto (applied by ZodValidationPipe before the handler runs). */
export const OpenInput = z.object({
  userId: z.string().min(1),
  context: z.object({ type: z.enum(['exchange', 'mentorship']), id: z.string().min(1), title: z.string().trim().max(120) }).optional(),
});

/**
 * DTO: Start (or reopen) a conversation with another member.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class OpenConversationDto {
  static readonly schema = OpenInput;
}
export interface OpenConversationDto extends z.infer<typeof OpenInput> { actor?: Actor }
