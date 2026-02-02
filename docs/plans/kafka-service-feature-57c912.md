# Kafka Service Feature Plan

This plan implements a centralized Kafka service for publishing messages/events in the documents microservice, replacing hard-coded Kafka configurations with environment-based configuration.

## Current State Analysis

The project currently has:

- Basic Kafka setup in `main.ts` with hard-coded configurations
- Kafka environment variables defined in `env.ts` (only `KAFKA_BROKER`)
- Test configurations in `test/config/kafka.config.ts`
- Handlers using `@MessagePattern` decorators for consuming messages

## Implementation Plan

### Phase 1: Create Kafka Service Infrastructure

1. **Create `src/infra/services/` directory**
2. **Implement `kafka.service.ts`** - Centralized service for publishing messages with:
   - ClientKafka injection
   - Methods: `subscribeToResponseOf()`, `emit()`, lifecycle hooks
   - Proper logging and error handling

### Phase 2: Create Services Module

3. **Implement `services.module.ts`** with:
   - `ClientsModule.registerAsync()` for RESUMES_SERVICE
   - Environment-based configuration using ConfigService
   - Complete Kafka options (retry, consumer, producer settings)
   - Export KafkaService for use in other modules

### Phase 3: Environment Configuration Updates

4. **Update `env.ts`** to add missing Kafka environment variables:
   - `KAFKA_CLIENT_ID`
   - `KAFKA_CONSUMER_GROUP`
   - Additional retry and producer configurations

### Phase 4: Integration

5. **Update `app.module.ts`** to import ServicesModule
6. **Update `handlers.module.ts`** to import ServicesModule
7. **Refactor `main.ts`** to use environment-based configuration

### Phase 5: Validation

8. **Run tests** to ensure compatibility
9. **Type checking and linting**
10. **Build verification**

## Technical Specifications

### Kafka Service Features

- Publishing messages to topics
- Response subscription capabilities
- Proper connection lifecycle management
- Error handling and logging

### Configuration Standards

- Environment-based configuration (no hard-coding)
- Retry mechanisms compatible with project patterns
- Type-safe configuration with Zod schema validation
- Producer idempotency and partitioning strategies

### Integration Points

- Handlers module for event publishing
- App module for global availability
- Test configurations for integration testing

## Code Examples

### kafka.service.ts

```ts
// kafka.service.ts
import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common'
import { ClientKafka } from '@nestjs/microservices'
import { firstValueFrom, timeout } from 'rxjs'

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name)

  constructor(@Inject('GATEWAY_SERVICE') private readonly kafka: ClientKafka) {}

  subscribeToResponseOf(topic: string): void {
    this.kafka.subscribeToResponseOf(topic)
  }

  emit<TPayload = any>(topic: string, payload: TPayload): void {
    this.kafka.emit(topic, payload)
  }

  async onModuleInit() {
    await this.kafka.connect()
  }

  async onModuleDestroy() {
    await this.kafka.close()
  }
}
```

### services.module.ts

```ts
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
              brokers: configService.get('KAFKA_BROKERS', 'localhost:9092'),
              retry: {
                retries: 8,
                initialRetryTime: 300,
                maxRetryTime: 30000,
              },
            },
            consumer: {
              groupId: configService.get(
                'KAFKA_CONSUMER_GROUP',
                'resumes-consumer'
              ),
              sessionTimeout: 30000,
              heartbeatInterval: 3000,
              allowAutoTopicCreation: false,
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
```

## Quality Metrics

- All existing tests must pass
- TypeScript compilation without errors
- ESLint compliance
- Successful build process
- No breaking changes to existing functionality
