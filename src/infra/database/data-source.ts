import { DataSource, type DataSourceOptions } from 'typeorm'

import { envSchema } from '../env/env'

export const getDataSourceOptions = (): DataSourceOptions => {
  const env = envSchema.parse(process.env)

  return {
    type: 'postgres',
    host: env.DATABASE_HOST,
    port: env.DATABASE_PORT,
    username: env.DATABASE_USER,
    password: env.DATABASE_PASSWORD,
    database: env.DATABASE_NAME,
    schema: env.DATABASE_SCHEMA,
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    migrations: [__dirname + '/migrations/**/*{.js,.ts}'],
    migrationsRun: false,
    synchronize: false,

    // Connection pool optimizations
    extra: {
      max: 10, // Maximum number of connections in pool
      min: 2, // Minimum number of connections in pool
      idleTimeoutMillis: 30000, // Close idle connections after 30s
      connectionTimeoutMillis: 30000, // Connection timeout
      statement_timeout: 30000, // Query timeout
      query_timeout: 30000, // Query timeout
    },

    // Logging configuration
    logging: env.NODE_ENV === 'development' ? true : false,

    // SSL configuration for production
    ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  }
}

export default new DataSource(getDataSourceOptions())
