import { Injectable } from '@nestjs/common'

import { DomainEvent } from '@/core/events/domain-event'
import { EventPublisher } from '@/core/ports/event-publisher'
import { KafkaService } from '@/infra/services/kafka.service'

const EVENT_TO_TOPIC: Record<string, string> = {
  ResumeTextExtractedEvent: 'resumes.event.text_extracted',
}

@Injectable()
export class KafkaEventPublisher implements EventPublisher {
  constructor(private readonly kafkaService: KafkaService) {}

  async publish(event: DomainEvent): Promise<void> {
    await this.publishBatch([event])
  }

  async publishBatch(events: DomainEvent[]): Promise<void> {
    if (events.length === 0) return

    events.forEach((event) => {
      const topic = this.getTopicName(event)
      const payload = {
        eventType: event.constructor.name,
        occurredAt: event.occurredAt || new Date(),
        aggregateId: event.getAggregateId().toString(),
        payload: this.serializeEvent(event),
      }

      this.kafkaService.emit(topic, payload)
    })
  }

  private getTopicName(event: DomainEvent): string {
    const eventName = event.constructor.name

    if (EVENT_TO_TOPIC[eventName]) {
      return EVENT_TO_TOPIC[eventName]
    }

    const dynamicTopic = eventName
      .replace(/Event$/, '')
      .replace(/([A-Z])/g, (match, p1, offset) =>
        offset > 0 ? `-${match.toLowerCase()}` : match.toLowerCase()
      )

    console.warn(
      `Event ${eventName} not found in static mapping. Using dynamic topic: ${dynamicTopic}. Consider adding to EVENT_TO_TOPIC mapping.`
    )

    return `domain.events.${dynamicTopic}`
  }

  private serializeEvent(event: DomainEvent): Record<string, unknown> {
    const serialized: Record<string, unknown> = {}

    for (const key in event) {
      // Pular propriedades que não devem ser serializadas
      if (
        key === 'occurredAt' ||
        key === 'constructor' ||
        key === 'getAggregateId'
      ) {
        continue
      }

      const value = event[key as keyof typeof event]

      if (value && typeof value === 'object' && 'toJSON' in value) {
        serialized[key] = (value as { toJSON(): unknown }).toJSON()
      } else if (
        value &&
        typeof value === 'object' &&
        value !== null &&
        'id' in value
      ) {
        const obj = value as Record<string, unknown>
        const idValue = obj.id

        // Se o id tem método toString, usar ele
        const serializedId =
          typeof idValue === 'object' &&
          idValue !== null &&
          'toString' in idValue
            ? String(idValue)
            : String(idValue)

        // Criar cópia do objeto sem o id original e adicionar o id serializado
        const { id: _originalId, ...objWithoutId } = obj as Record<
          string,
          unknown
        >
        void _originalId // Marcar como intencionalmente não usado
        serialized[key] = {
          id: serializedId,
          ...objWithoutId,
        }
      } else {
        serialized[key] = value
      }
    }

    return serialized
  }
}
