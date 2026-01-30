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
        clientId: 'documents',
        brokers: [kafkaBroker],
      },
      consumer: {
        groupId: 'documents-consumer',
      },
    },
  }

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    kafkaOptions
  )

  const healthService = app.get('HealthService')

  try {
    const health = await healthService.checkOverallHealth()
    logger.log(`Service health check: ${health.status}`)

    if (health.status === 'unhealthy') {
      logger.error('Critical services are unhealthy. Shutting down...')
      process.exit(1)
    }
  } catch (error) {
    logger.error('Failed to run health check on startup', error)
    process.exit(1)
  }

  setInterval(async () => {
    try {
      const health = await healthService.checkOverallHealth()
      logger.log(`Periodic health check: ${health.status}`)
    } catch (error) {
      logger.error('Periodic health check failed', error)
    }
  }, 60000)

  await app.listen()

  logger.log('Documents microservice started successfully')
}

bootstrap().catch((error) => {
  logger.error('Failed to bootstrap application', error)
  process.exit(1)
})
