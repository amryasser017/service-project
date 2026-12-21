import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for HoldCreditsDto (applied by ZodValidationPipe before the handler runs). */
export const HoldInput = z.object({
  payerId: z.string().min(1), payeeId: z.string().min(1),
  amount: z.number().int().min(1).max(20),
  refType: z.string().min(1), refId: z.string().min(1),
  idempotencyKey: z.string().min(8).max(120),
  description: z.string().max(200).optional(),
});

/**
 * DTO: Hold credits while an exchange is open (escrow).
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class HoldCreditsDto {
  static readonly schema = HoldInput;
}
export interface HoldCreditsDto extends z.infer<typeof HoldInput> { actor?: Actor }
