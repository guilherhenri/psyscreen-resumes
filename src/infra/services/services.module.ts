import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { ClientsModule, Transport } from '@nestjs/microservices'
import { Partitioners } from 'kafkajs'

import { KafkaService } from './kafka.service'

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'RESUMES_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: configService.get('KAFKA_CLIENT_ID', 'resumes'),
              brokers: [configService.get('KAFKA_BROKER', 'localhost:9092')],
              retry: {
                retries: 8,
                initialRetryTime: 300,
                maxRetryTime: 30000,
              },
            },
            producer: {
              allowAutoTopicCreation: false,
              idempotent: true,
              maxInFlightRequests: 5,
              createPartitioner: Partitioners.DefaultPartitioner,
            },
          },
        }),
      },
    ]),
  ],
  providers: [KafkaService],
  exports: [KafkaService],
})
export class ServicesModule {}
