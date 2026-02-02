import { AggregateRoot } from '@/core/entities/aggregate-root'
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { Optional } from '@/core/optional'

// import { ResumeTextExtractedEvent } from '../events/resume-text-extracted'

export interface ResumeProps {
  originalName: string
  url: string
  extractedText: string
  createdAt: Date
}

export class Resume extends AggregateRoot<ResumeProps> {
  get originalName() {
    return this.props.originalName
  }

  get url() {
    return this.props.url
  }

  get extractedText() {
    return this.props.extractedText
  }

  get createdAt() {
    return this.props.createdAt
  }

  static create(
    props: Optional<ResumeProps, 'createdAt'>,
    id?: UniqueEntityID
  ) {
    const resume = new Resume(
      {
        ...props,
        createdAt: props.createdAt ?? new Date(),
      },
      id
    )

    const isNewResume = !id

    if (isNewResume) {
      // resume.addDomainEvent(new ResumeTextExtractedEvent(resume))
    }

    return resume
  }
}
