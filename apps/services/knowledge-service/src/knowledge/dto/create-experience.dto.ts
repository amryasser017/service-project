import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';
import { mediaSchema as media, tagsSchema as tags } from '../model.js';

/** Validation rules for CreateExperienceDto (applied by ZodValidationPipe before the handler runs). */
export const ExperienceInput = z.object({
  kind: z.enum(['experience', 'case_study']).default('experience'),
  title: z.string().trim().min(8, 'Give your experience a descriptive title (8+ characters)').max(140),
  field: z.string().trim().min(2).max(60), industry: z.string().trim().max(60).default(''),
  category: z.string().trim().min(2).max(60),
  summary: z.string().trim().min(20, 'Write a short summary (20+ characters)').max(400),
  situation: z.string().trim().max(4000).default(''),
  challenge: z.string().trim().min(20, 'Describe the challenge (20+ characters)').max(4000),
  approach: z.string().trim().min(20, 'Explain what you did (20+ characters)').max(6000),
  lessons: z.string().trim().min(10, 'Share at least one lesson learned').max(4000),
  advice: z.string().trim().max(3000).default(''),
  yearsInField: z.number().int().min(0).max(70).optional(),
  tags, media,
});

/**
 * DTO: Share a learning experience.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class CreateExperienceDto {
  static readonly schema = ExperienceInput;
}
export interface CreateExperienceDto extends z.infer<typeof ExperienceInput> { actor?: Actor }
