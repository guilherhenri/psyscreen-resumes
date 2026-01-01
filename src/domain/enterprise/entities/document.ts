import { AggregateRoot } from '@/core/entities/aggregate-root'
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'

import { DocumentTextExtractedEvent } from '../events/document-text-extracted'

export interface DocumentProps {
  originalName: string
  url: string
  extractedText: string
}

export class Document extends AggregateRoot<DocumentProps> {
  get originalName() {
    return this.props.originalName
  }

  get url() {
    return this.props.url
  }

  static create(props: DocumentProps, id?: UniqueEntityID) {
    const document = new Document(
      {
        ...props,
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
