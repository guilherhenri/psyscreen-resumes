import { ConfigModule } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { kafkaSetup } from '@test/helpers/kafka-setup'
import type { StartedRedpandaContainer } from '@testcontainers/redpanda'

import { envSchema } from '@/infra/env/env'

import { KafkaService } from './kafka.service'
import { ServicesModule } from './services.module'

describe('KafkaService (Integration)', () => {
  let kafkaService: KafkaService
  let container: StartedRedpandaContainer

  beforeAll(async () => {
    const kafka = await kafkaSetup()
    container = kafka.container

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          validate: (env) =>
            envSchema.parse({
              ...env,
              KAFKA_BROKER: kafka.brokers[0],
              KAFKA_CLIENT_ID: 'test-resumes',
            }),
          isGlobal: true,
        }),
        ServicesModule,
      ],
    }).compile()

    kafkaService = moduleRef.get(KafkaService)
  })

  afterAll(async () => {
    if (container) {
      await container.stop()
    }
  })

  it('should have RESUMES_SERVICE client available', () => {
    expect(kafkaService['kafka']).toBeDefined()
  })

  describe('subscribeToResponseOf', () => {
    it('should subscribe to response topic', () => {
      const topic = 'test-topic'
      const subscribeSpy = jest.spyOn(
        kafkaService['kafka'],
        'subscribeToResponseOf'
      )

      kafkaService.subscribeToResponseOf(topic)

      expect(subscribeSpy).toHaveBeenCalledWith(topic)
    })
  })

  describe('emit', () => {
    it('should emit message to topic', () => {
      const topic = 'test-topic'
      const payload = { test: 'data' }
      const emitSpy = jest.spyOn(kafkaService['kafka'], 'emit')

      kafkaService.emit(topic, payload)

      expect(emitSpy).toHaveBeenCalledWith(topic, payload)
    })

    it('should handle emit errors gracefully', () => {
      const topic = 'test-topic'
      const payload = { test: 'data' }
      const error = new Error('Kafka connection error')
      const emitSpy = jest
        .spyOn(kafkaService['kafka'], 'emit')
        .mockImplementation(() => {
          throw error
        })

      expect(() => kafkaService.emit(topic, payload)).toThrow(error)
      expect(emitSpy).toHaveBeenCalledWith(topic, payload)
    })
  })
})
