import type { Actor } from '@skillbridge/contracts';
import { z } from '@skillbridge/service-kit';

/** Colour themes a community can use. */
export const COLORS = ['teal', 'amber', 'indigo', 'rose', 'emerald', 'sky', 'violet', 'orange'] as const;

/** Validation rules for CreateCommunityDto (applied by ZodValidationPipe before the handler runs). */
export const GroupInput = z.object({
  name: z.string().trim().min(4).max(60), tagline: z.string().trim().min(8).max(120),
  description: z.string().trim().min(30, 'Describe the community (30+ characters)').max(2000),
  category: z.string().trim().min(2).max(60), color: z.enum(COLORS).default('teal'),
  icon: z.string().trim().max(30).default('users'), guidelines: z.string().trim().max(2000).default(''),
});

/**
 * DTO: Create or edit a community.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class CreateCommunityDto {
  static readonly schema = GroupInput;
}
export interface CreateCommunityDto extends z.infer<typeof GroupInput> { actor?: Actor }
