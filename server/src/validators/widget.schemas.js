import { z } from 'zod';

const WIDGET_KEY_PATTERN = /^pk_[A-Za-z0-9_-]{24,64}$/;
const ORIGIN_SHAPE_PATTERN = /^[a-z][a-z0-9+.-]*:\/\/[^/?#\s]+\/?$/i;
const HOSTNAME_PATTERN = /^(\[[0-9a-f:.]+\]|[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*)$/;
const ALLOWED_ORIGIN_PROTOCOLS = ['http:', 'https:'];
const MAX_ALLOWED_ORIGINS = 10;
const MAX_ORIGIN_LENGTH = 255;
const INVALID_ORIGIN_MESSAGE =
  'must be an origin like https://shop.example.com (http or https, host and optional port, no path)';

function toOrigin(value) {
  if (!ORIGIN_SHAPE_PATTERN.test(value) || !URL.canParse(value)) return null;
  const url = new URL(value);
  if (!ALLOWED_ORIGIN_PROTOCOLS.includes(url.protocol) || url.username || url.password) return null;
  if (!HOSTNAME_PATTERN.test(url.hostname)) return null;
  return url.origin;
}

const originField = z
  .string()
  .trim()
  .max(MAX_ORIGIN_LENGTH)
  .transform((value, ctx) => {
    const origin = toOrigin(value);
    if (!origin) {
      ctx.addIssue({ code: 'custom', message: INVALID_ORIGIN_MESSAGE });
      return z.NEVER;
    }
    return origin;
  });

export const widgetKeyParamsSchema = z.object({
  key: z.string().regex(WIDGET_KEY_PATTERN, 'must be a valid widget key'),
});

export const updateAllowedOriginsSchema = z.object({
  allowedOrigins: z
    .array(originField)
    .max(MAX_ALLOWED_ORIGINS)
    .transform((origins) => [...new Set(origins)]),
});
