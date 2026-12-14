import { Injectable, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { z } from 'zod';

export interface ClaudeResult<T> { data: T; inputTokens: number; outputTokens: number; model: string }

/**
 * Thin wrapper around the official Anthropic SDK. The API key never leaves this
 * service: it is read from the environment and is never sent to the browser.
 */
@Injectable()
export class ClaudeClient {
  private readonly logger = new Logger('ClaudeClient');
  readonly model = process.env.AI_MODEL || 'claude-opus-5-5';
  private readonly client: Anthropic | null;

  constructor() {
    const hasKey = !!process.env.ANTHROPIC_API_KEY;
    // maxRetries 1: one retry for transient errors, then we fall back to offline suggestions.
    this.client = hasKey ? new Anthropic({ maxRetries: 1, timeout: 60_000 }) : null;
    if (!hasKey) this.logger.warn('ANTHROPIC_API_KEY is not set: AI features use offline suggestions only');
  }

  get configured() { return this.client !== null; }

  /** One short, focused request that must return JSON matching the given schema. */
  async structured<S extends z.ZodType>(system: string, user: string, schema: S, maxTokens: number): Promise<ClaudeResult<z.infer<S>>> {
    if (!this.client) throw new Error('AI is not configured');
    const response = await this.client.messages.parse({
      model: this.model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
      // Low effort: these are small organisation tasks, not deep reasoning. Keeps cost down.
      output_config: { effort: 'low', format: zodOutputFormat(schema) },
    });
    const usage = { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens, model: response.model };
    if (response.stop_reason === 'refusal') throw Object.assign(new Error('The AI declined this request'), { usage });
    if (response.stop_reason === 'max_tokens' || !response.parsed_output) throw Object.assign(new Error('The AI answer was incomplete'), { usage });
    return { data: response.parsed_output as z.infer<S>, ...usage };
  }

  static describeError(error: unknown): string {
    if (error instanceof Anthropic.RateLimitError) return 'rate_limited';
    if (error instanceof Anthropic.AuthenticationError) return 'invalid_api_key';
    if (error instanceof Anthropic.BadRequestError) return 'bad_request';
    if (error instanceof Anthropic.APIConnectionError) return 'unreachable';
    if (error instanceof Anthropic.APIError) return `api_error_${error.status}`;
    return (error as Error)?.message ?? 'unknown';
  }
}
