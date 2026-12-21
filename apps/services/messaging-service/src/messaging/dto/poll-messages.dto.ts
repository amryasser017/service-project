import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for PollMessagesDto (applied by ZodValidationPipe before the handler runs). */
export const PollInput = z.object({
  id: z.string().min(1),
  after: z.string().datetime({ offset: true }).optional(),
  waitMs: z.coerce.number().int().min(0).max(25_000).optional(),
});

/**
 * DTO: Long-polling request: wait for messages newer than `after` in conversation `id`.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class PollMessagesDto {
  static readonly schema = PollInput;
}
export interface PollMessagesDto extends z.infer<typeof PollInput> { actor?: Actor }
