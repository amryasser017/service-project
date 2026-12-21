import type { Actor } from '@skillbridge/contracts';
import { z as kz } from 'zod';

/** Validation rules for MatchExplainDto (applied by ZodValidationPipe before the handler runs). */
export const MatchIn = kz.object({
  me: kz.object({ name: kz.string().max(60), offered: kz.array(kz.string().max(60)).max(15), wanted: kz.array(kz.string().max(60)).max(15) }),
  them: kz.object({ name: kz.string().max(60), offered: kz.array(kz.string().max(60)).max(15), wanted: kz.array(kz.string().max(60)).max(15), headline: kz.string().max(120).default('') }),
});

/**
 * DTO: Two members to explain a match for.
 * The fields come from the schema above; `actor` is the signed-in user forwarded by the API Gateway.
 */
export class MatchExplainDto {
  static readonly schema = MatchIn;
}
export interface MatchExplainDto extends kz.infer<typeof MatchIn> { actor?: Actor }
