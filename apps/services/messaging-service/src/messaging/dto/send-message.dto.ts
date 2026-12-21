import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for SendMessageDto (applied by ZodValidationPipe before the handler runs). */
export const SendInput = z.object({
  conversationId: z.string().min(1),
  body: z.string().trim().min(1, 'Message cannot be empty').max(4000),
  clientId: z.string().max(64).optional(),
});

/**
 * DTO: Send a chat message.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class SendMessageDto {
  static readonly schema = SendInput;
}
export interface SendMessageDto extends z.infer<typeof SendInput> { actor?: Actor }
