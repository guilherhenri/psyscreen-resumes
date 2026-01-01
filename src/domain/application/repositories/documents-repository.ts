import type { Document } from '@/domain/enterprise/entities/document'

export abstract class DocumentsRepository {
  abstract create(document: Document): Promise<void>
}
