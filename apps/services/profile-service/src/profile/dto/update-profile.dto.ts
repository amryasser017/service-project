import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';
import { STAGES, tagList } from './common.js';

/** Validation rules for UpdateProfileDto (applied by ZodValidationPipe before the handler runs). */
export const ProfileUpdate = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  headline: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(1500).optional(),
  location: z.string().trim().max(80).optional(),
  languages: tagList(8).optional(),
  careerStage: z.enum(STAGES).optional(),
  yearsExperience: z.number().int().min(0).max(70).optional(),
  fields: tagList(8).optional(),
  interests: tagList(15).optional(),
});

/**
 * DTO: Edit the signed-in member's profile.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class UpdateProfileDto {
  static readonly schema = ProfileUpdate;
}
export interface UpdateProfileDto extends z.infer<typeof ProfileUpdate> { actor?: Actor }
