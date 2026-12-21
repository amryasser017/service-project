import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for SettleHoldDto (applied by ZodValidationPipe before the handler runs). */
export const SettleInput = z.object({ holdId: z.string().min(1), reason: z.string().max(200).optional() });

/**
 * DTO: Capture or release a hold.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class SettleHoldDto {
  static readonly schema = SettleInput;
}
export interface SettleHoldDto extends z.infer<typeof SettleInput> { actor?: Actor }
