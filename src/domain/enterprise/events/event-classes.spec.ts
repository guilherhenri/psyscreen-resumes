import { makeDocument } from '@test/factories/make-document'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { DomainEvent } from '@/core/events/domain-event'

import { DocumentTextExtractedEvent } from './document-text-extracted'

const eventClasses: Array<{ name: string; instance: () => DomainEvent }> = [
  {
    name: DocumentTextExtractedEvent.name,
    instance: () => new DocumentTextExtractedEvent(makeDocument()),
  },
]

describe('Domain Events', () => {
  eventClasses.forEach(({ name, instance }) => {
    it(`should implement getAggregateId correctly for ${name}`, () => {
      const event = instance()
      expect(event.getAggregateId()).toBeInstanceOf(UniqueEntityID)
    })
  })
})
