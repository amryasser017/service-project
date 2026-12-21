import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for AdjustBalanceDto (applied by ZodValidationPipe before the handler runs). */
export const AdjustInput = z.object({ userId: z.string().min(1), amount: z.number().int().min(-50).max(50).refine(n => n !== 0, 'amount cannot be 0'), reason: z.string().trim().min(5).max(200) });

/**
 * DTO: Admin balance adjustment.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class AdjustBalanceDto {
  static readonly schema = AdjustInput;
}
export interface AdjustBalanceDto extends z.infer<typeof AdjustInput> { actor?: Actor }
