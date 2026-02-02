import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import {
  type KafkaOptions,
  MicroserviceOptions,
  Transport,
} from '@nestjs/microservices'

import { AppModule } from './app.module'

const logger = new Logger('Bootstrap')

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const configService = app.get(ConfigService)

  const kafkaOptions: KafkaOptions = {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: configService.get('KAFKA_CLIENT_ID', 'resumes'),
        brokers: [configService.get('KAFKA_BROKER', 'localhost:9092')],
      },
      consumer: {
        groupId: configService.get('KAFKA_CONSUMER_GROUP', 'resumes-consumer'),
      },
    },
  }

  const microservice =
    await NestFactory.createMicroservice<MicroserviceOptions>(
      AppModule,
      kafkaOptions
    )

  await microservice.listen()

  logger.log('Resumes microservice started successfully')
}

bootstrap().catch((error) => {
  logger.error('Failed to bootstrap application', error)
  process.exit(1)
})
