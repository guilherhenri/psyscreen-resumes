import { faker } from '@faker-js/faker'

import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import {
  Document,
  type DocumentProps,
} from '@/domain/enterprise/entities/document'

export function makeDocument(
  override: Partial<DocumentProps> = {},
  id?: UniqueEntityID
) {
  const document = Document.create(
    {
      originalName: faker.system.commonFileName('pdf'),
      extractedText: faker.lorem.paragraph(),
      url: faker.internet.url(),
      ...override,
    },
    id
  )

  return document
}
