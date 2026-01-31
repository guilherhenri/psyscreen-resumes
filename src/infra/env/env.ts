import { z } from 'zod'

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  LOG_LEVEL: z
    .enum(['error', 'warn', 'info', 'debug', 'verbose'])
    .default('info'),

  OTEL_ENABLED: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .default(false),

  OTEL_SERVICE_NAME: z.string().default('documents-service'),
  OTEL_SERVICE_VERSION: z.string().default('1.0.0'),

  DATABASE_HOST: z.string(),
  DATABASE_USER: z.string(),
  DATABASE_PASSWORD: z.string(),
  DATABASE_NAME: z.string(),
  DATABASE_PORT: z.coerce.number(),
  DATABASE_SCHEMA: z.string().optional().default('public'),

  SUPABASE_URL: z.string(),
  SUPABASE_ANON_KEY: z.string(),
  SUPABASE_SERVICE_ROLE_KEY: z.string(),
  SUPABASE_BUCKET_NAME: z.string().default('documents'),

  KAFKA_BROKER: z.string().default('localhost:9092'),
})

export type Env = z.infer<typeof envSchema>
