import { Logger } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import {
  type KafkaOptions,
  MicroserviceOptions,
  Transport,
} from '@nestjs/microservices'

import { AppModule } from './app.module'

const logger = new Logger('Bootstrap')

async function bootstrap() {
  const kafkaBroker = process.env.KAFKA_BROKER ?? 'localhost:9092'

  const kafkaOptions: KafkaOptions = {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'resumes',
        brokers: [kafkaBroker],
      },
      consumer: {
        groupId: 'resumes-consumer',
      },
    },
  }

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    kafkaOptions
  )

  await app.listen()

  logger.log('Resumes microservice started successfully')
}

bootstrap().catch((error) => {
  logger.error('Failed to bootstrap application', error)
  process.exit(1)
})
