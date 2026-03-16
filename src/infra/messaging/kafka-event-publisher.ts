import { Injectable } from '@nestjs/common'
import type { ResumeTextExtractedEvent as ResumeTextExtractedPayload } from '@psyscreen/contracts'
import { ResumeTopics } from '@psyscreen/contracts'

import { DomainEvent } from '@/core/events/domain-event'
import { EventPublisher } from '@/core/ports/event-publisher'
import type { ResumeTextExtractedEvent } from '@/domain/enterprise/events/resume-text-extracted'
import { KafkaService } from '@/infra/services/kafka.service'

const EVENT_TO_TOPIC: Record<string, string> = {
  ResumeTextExtractedEvent: ResumeTopics.RESUME_TEXT_EXTRACTED,
}

@Injectable()
export class KafkaEventPublisher implements EventPublisher {
  constructor(private readonly kafkaService: KafkaService) {}

  async publish(event: DomainEvent): Promise<void> {
    await this.publishBatch([event])
  }

  async publishBatch(events: DomainEvent[]): Promise<void> {
    if (events.length === 0) return

    await Promise.all(
      events.map((event) => {
        const topic = this.getTopicName(event)
        const aggregateId = event.getAggregateId().toString()
        const payload = {
          eventType: event.constructor.name,
          occurredAt: event.occurredAt || new Date(),
          aggregateId,
          payload: this.buildPayload(event),
        }

        return this.kafkaService.emit(topic, {
          key: aggregateId,
          value: payload,
          headers: {
            eventType: event.constructor.name,
            aggregateId,
          },
        })
      })
    )
  }

  private getTopicName(event: DomainEvent): string {
    const eventName = event.constructor.name

    if (EVENT_TO_TOPIC[eventName]) {
      return EVENT_TO_TOPIC[eventName]
    }

    const dynamicTopic = eventName
      .replace(/Event$/, '')
      .replace(/([A-Z])/g, (match, p1, offset) =>
        offset > 0 ? `_${match.toLowerCase()}` : match.toLowerCase()
      )

    console.warn(
      `Event ${eventName} not found in static mapping. Using dynamic topic: ${dynamicTopic}. Consider adding to EVENT_TO_TOPIC mapping.`
    )

    return `resumes.event.${dynamicTopic}`
  }

  private buildPayload(
    event: DomainEvent
  ): ResumeTextExtractedPayload | Record<string, unknown> {
    if (event.constructor.name === 'ResumeTextExtractedEvent') {
      const resumeEvent = event as ResumeTextExtractedEvent
      const resume = resumeEvent.resume

      const payload: ResumeTextExtractedPayload = {
        documentId: resume.id.toString(),
        rawText: resume.extractedText,
        fileName: resume.originalName,
      }

      return payload
    }

    return this.serializeEvent(event)
  }

  private serializeEvent(event: DomainEvent): Record<string, unknown> {
    const serialized: Record<string, unknown> = {}

    for (const key in event) {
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

        const serializedId =
          typeof idValue === 'object' &&
          idValue !== null &&
          'toString' in idValue
            ? String(idValue)
            : String(idValue)

        const { id: _originalId, ...objWithoutId } = obj as Record<
          string,
          unknown
        >
        void _originalId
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
