import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Validation rules for ListNotificationsDto (applied by ZodValidationPipe before the handler runs). */
export const ListInput = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(40),
  unread: z.union([z.boolean(), z.enum(['true', 'false']).transform(v => v === 'true')]).optional(),
});

/**
 * DTO: Which notifications to list.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class ListNotificationsDto {
  static readonly schema = ListInput;
}
export interface ListNotificationsDto extends z.infer<typeof ListInput> { actor?: Actor }
