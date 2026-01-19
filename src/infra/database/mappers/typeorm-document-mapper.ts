import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { Document } from '@/domain/enterprise/entities/document'

import type { Document as TypeOrmDocument } from '../entities/document.entity'

export class TypeOrmDocumentMapper {
  static async toDomain(raw: TypeOrmDocument): Promise<Document> {
    return Document.create(
      {
        originalName: raw.title,
        url: raw.url,
        extractedText: raw.rawText,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id)
    )
  }

  static toTypeOrm(raw: Document): TypeOrmDocument {
    return {
      id: raw.id.toString(),
      title: raw.originalName,
      url: raw.url,
      rawText: raw.extractedText,
      createdAt: raw.createdAt,
    }
  }
}
