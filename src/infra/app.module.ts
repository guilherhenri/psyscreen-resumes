import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { envSchema } from './env/env'
import { HandlersModule } from './handlers/handlers.module'
import { MessagingModule } from './messaging/messaging.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      validate: (env) => envSchema.parse(env),
      isGlobal: true,
    }),
    MessagingModule,
    HandlersModule,
  ],
})
export class AppModule {}
