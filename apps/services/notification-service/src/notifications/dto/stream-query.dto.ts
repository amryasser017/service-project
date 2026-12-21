import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for StreamQueryDto (applied by ZodValidationPipe before the handler runs). */
export const StreamQuery = z.object({ since: z.string().datetime({ offset: true }).optional() });

/**
 * DTO: Where the live stream starts (ISO time of the last notification already seen).
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class StreamQueryDto {
  static readonly schema = StreamQuery;
}
export interface StreamQueryDto extends z.infer<typeof StreamQuery> { actor?: Actor }
