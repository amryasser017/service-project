import { z } from 'zod';
import { ServiceError } from './errors.js';

export { z };

/** Validate untrusted input. Every service validates on its own side of the contract. */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  const messages = result.error.issues.map(i => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message));
  throw new ServiceError(400, messages.join('; '));
}

/** Common building blocks. */
export const zText = (min: number, max: number) => z.string().trim().min(min).max(max);
export const zOptText = (max: number) => z.string().trim().max(max).optional();
export const zTags = z.array(z.string().trim().toLowerCase().min(1).max(32)).max(12).default([]);
export const zPage = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
