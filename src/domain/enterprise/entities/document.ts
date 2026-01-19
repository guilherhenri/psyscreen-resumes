import { AggregateRoot } from '@/core/entities/aggregate-root'
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { Optional } from '@/core/optional'

import { DocumentTextExtractedEvent } from '../events/document-text-extracted'

export interface DocumentProps {
  originalName: string
  url: string
  extractedText: string
  createdAt: Date
}

export class Document extends AggregateRoot<DocumentProps> {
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
    props: Optional<DocumentProps, 'createdAt'>,
    id?: UniqueEntityID
  ) {
    const document = new Document(
      {
        ...props,
        createdAt: props.createdAt ?? new Date(),
      },
      id
    )

    const isNewDocument = !id

    if (isNewDocument) {
      document.addDomainEvent(new DocumentTextExtractedEvent(document))
    }

    return document
  }
}
