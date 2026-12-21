import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for ReviewExchangeDto (applied by ZodValidationPipe before the handler runs). */
export const ReviewInput = z.object({ id: z.string(), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(600).default('') });

/**
 * DTO: Rate the other member after a completed exchange.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class ReviewExchangeDto {
  static readonly schema = ReviewInput;
}
export interface ReviewExchangeDto extends z.infer<typeof ReviewInput> { actor?: Actor }
