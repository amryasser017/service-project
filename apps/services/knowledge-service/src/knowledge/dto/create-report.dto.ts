import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';
import { mediaSchema as media, tagsSchema as tags } from '../model.js';

/** Validation rules for CreateReportDto (applied by ZodValidationPipe before the handler runs). */
export const ReportInput = z.object({
  targetType: z.enum(['experience', 'problem', 'response', 'community_post', 'user']),
  targetId: z.string().min(1).max(60),
  reason: z.enum(['spam', 'harassment', 'misinformation', 'inappropriate', 'other']),
  details: z.string().trim().max(1000).default(''),
});

/**
 * DTO: Report content to moderators.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class CreateReportDto {
  static readonly schema = ReportInput;
}
export interface CreateReportDto extends z.infer<typeof ReportInput> { actor?: Actor }
