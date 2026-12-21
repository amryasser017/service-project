import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';
import { FORMATS, tagList } from './common.js';

/** Validation rules for UpdateMentorDto (applied by ZodValidationPipe before the handler runs). */
export const MentorInput = z.object({
  enabled: z.boolean(), expertise: tagList(10).default([]), topics: tagList(10).default([]),
  availability: z.string().trim().max(120).default(''), format: z.enum(FORMATS).default('online'),
  bio: z.string().trim().max(1000).default(''),
  directions: z.array(z.enum(['traditional', 'reverse'])).min(1).default(['traditional']),
});

/**
 * DTO: Mentor settings (availability, topics).
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class UpdateMentorDto {
  /** The API Gateway sends the settings wrapped as { mentor: {...} }. */
  static readonly schema = z.object({ mentor: MentorInput });
}
export interface UpdateMentorDto { mentor: z.infer<typeof MentorInput>; actor?: Actor }
