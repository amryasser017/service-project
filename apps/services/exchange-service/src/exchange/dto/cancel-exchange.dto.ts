import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for CancelExchangeDto (applied by ZodValidationPipe before the handler runs). */
export const CancelInput = z.object({ id: z.string(), reason: z.string().trim().max(300).optional() });

/**
 * DTO: Cancel an exchange.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class CancelExchangeDto {
  static readonly schema = CancelInput;
}
export interface CancelExchangeDto extends z.infer<typeof CancelInput> { actor?: Actor }
