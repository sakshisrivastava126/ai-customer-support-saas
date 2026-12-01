import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const DEFAULT_PORT = 5004;
const JWT_EXPIRES_IN_SECONDS_PATTERN = /^[1-9]\d*$/;
const JWT_EXPIRES_IN_TIMESPAN_PATTERN = /^[1-9]\d*[smhdwy]$/;
const WEB_PROTOCOLS = ['http:', 'https:'];
const ROOT_PATHNAME = '/';
const MONGODB_SCHEME_PATTERN = /^mongodb(\+srv)?:\/\//;
const MONGODB_DATABASE_PATTERN = /^[^/?]*\/([^/?]+)/;

const positiveInt = z.coerce.number().int().positive();
const requiredString = z.string().trim().min(1, 'is required');

function isBareOrigin(value) {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    WEB_PROTOCOLS.includes(url.protocol) &&
    url.pathname === ROOT_PATHNAME &&
    !url.search &&
    !url.hash &&
    !url.username &&
    !url.password
  );
}

const originString = requiredString
  .refine(isBareOrigin, 'must be an origin like https://api.example.com (no path)')
  .transform((value) => new URL(value).origin);

function mongoDatabaseName(uri) {
  if (!MONGODB_SCHEME_PATTERN.test(uri)) return null;
  const hostsAndPath = uri.replace(MONGODB_SCHEME_PATTERN, '').split('@').at(-1);
  return MONGODB_DATABASE_PATTERN.exec(hostsAndPath)?.[1] ?? null;
}

const mongoUriString = requiredString
  .refine((value) => MONGODB_SCHEME_PATTERN.test(value), 'must start with mongodb:// or mongodb+srv://')
  .refine(
    (value) => !MONGODB_SCHEME_PATTERN.test(value) || mongoDatabaseName(value) !== null,
    'must include a database name, like mongodb+srv://user:pass@cluster.mongodb.net/supportbot-prod',
  );

const originListString = requiredString
  .transform((value) => value.split(',').map((origin) => origin.trim()).filter(Boolean))
  .refine(
    (origins) => origins.length > 0 && origins.every(isBareOrigin),
    'must be comma-separated origins like https://app.example.com (no path)',
  )
  .transform((origins) => origins.map((origin) => new URL(origin).origin));

const envSchema = z.object({
  PORT: positiveInt.default(DEFAULT_PORT),
  NODE_ENV: z.enum(['development', 'production', 'test']),
  MONGODB_URI: mongoUriString,
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_EXPIRES_IN: z
    .string()
    .trim()
    .refine(
      (value) =>
        JWT_EXPIRES_IN_SECONDS_PATTERN.test(value) || JWT_EXPIRES_IN_TIMESPAN_PATTERN.test(value),
      'must be a positive number of seconds (e.g. 3600) or a timespan like 15m, 12h, 1d, 7d',
    )
    .transform((value) => (JWT_EXPIRES_IN_SECONDS_PATTERN.test(value) ? Number(value) : value)),
  CLIENT_ORIGIN: originListString,
  PUBLIC_API_ORIGIN: originString,
  GOOGLE_API_KEY: requiredString,
  LLM_MODEL: requiredString,
  EMBEDDING_MODEL: requiredString,
  EMBEDDING_DIMENSIONS: positiveInt,
  VECTOR_INDEX_NAME: requiredString,
  RAG_TOP_K: positiveInt,
  RAG_NUM_CANDIDATES: positiveInt,
  RAG_SIMILARITY_THRESHOLD: z.coerce.number().min(0).max(1),
  RAG_HISTORY_MESSAGES: z.coerce.number().int().min(6).max(10),
  MAX_MESSAGE_CHARS: positiveInt,
  MAX_UPLOAD_MB: positiveInt,
  MAX_DOCS_PER_TENANT: positiveInt,
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment variables:');
  for (const issue of result.error.issues) {
    console.error(`  ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

const env = result.data;

export const config = Object.freeze({
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  isDev: env.NODE_ENV === 'development',
  mongodbUri: env.MONGODB_URI,
  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN,
  clientOrigin: Object.freeze(env.CLIENT_ORIGIN),
  publicApiOrigin: env.PUBLIC_API_ORIGIN,
  googleApiKey: env.GOOGLE_API_KEY,
  llmModel: env.LLM_MODEL,
  embeddingModel: env.EMBEDDING_MODEL,
  embeddingDimensions: env.EMBEDDING_DIMENSIONS,
  vectorIndexName: env.VECTOR_INDEX_NAME,
  ragTopK: env.RAG_TOP_K,
  ragNumCandidates: env.RAG_NUM_CANDIDATES,
  ragSimilarityThreshold: env.RAG_SIMILARITY_THRESHOLD,
  ragHistoryMessages: env.RAG_HISTORY_MESSAGES,
  maxMessageChars: env.MAX_MESSAGE_CHARS,
  maxUploadMb: env.MAX_UPLOAD_MB,
  maxDocsPerTenant: env.MAX_DOCS_PER_TENANT,
});
