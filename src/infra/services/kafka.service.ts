import {
  Inject,
  Injectable,
  type OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common'
import { ClientKafka } from '@nestjs/microservices'

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  constructor(@Inject('RESUMES_SERVICE') private readonly kafka: ClientKafka) {}

  subscribeToResponseOf(topic: string): void {
    this.kafka.subscribeToResponseOf(topic)
  }

  emit<TPayload = unknown>(topic: string, payload: TPayload): void {
    this.kafka.emit(topic, payload)
  }

  async onModuleInit() {
    await this.kafka.connect()
  }

  async onModuleDestroy() {
    await this.kafka.close()
  }
}
