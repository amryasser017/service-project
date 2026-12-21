import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for DisputeExchangeDto (applied by ZodValidationPipe before the handler runs). */
export const DisputeInput = z.object({ id: z.string(), reason: z.string().trim().min(15, 'Describe what went wrong (15+ characters)').max(1000) });

/**
 * DTO: Open a dispute about an exchange.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class DisputeExchangeDto {
  static readonly schema = DisputeInput;
}
export interface DisputeExchangeDto extends z.infer<typeof DisputeInput> { actor?: Actor }
