import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for RespondExchangeDto (applied by ZodValidationPipe before the handler runs). */
export const RespondInput = z.object({
  id: z.string(), accept: z.boolean(), scheduledAt: z.string().datetime({ offset: true }).optional(), note: z.string().max(500).optional(),
});

/**
 * DTO: Accept or decline an exchange request.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class RespondExchangeDto {
  static readonly schema = RespondInput;
}
export interface RespondExchangeDto extends z.infer<typeof RespondInput> { actor?: Actor }
