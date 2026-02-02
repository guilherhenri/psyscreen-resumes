import { makeResume } from '@test/factories/make-resume'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { DomainEvent } from '@/core/events/domain-event'

import { ResumeTextExtractedEvent } from './resume-text-extracted'

const eventClasses: Array<{ name: string; instance: () => DomainEvent }> = [
  {
    name: ResumeTextExtractedEvent.name,
    instance: () => new ResumeTextExtractedEvent(makeResume()),
  },
]

describe('Resume Domain Events', () => {
  eventClasses.forEach(({ name, instance }) => {
    it(`should implement getAggregateId correctly for ${name}`, () => {
      const event = instance()
      expect(event.getAggregateId()).toBeInstanceOf(UniqueEntityID)
    })
  })
})
