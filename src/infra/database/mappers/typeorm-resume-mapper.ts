import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { Resume } from '@/domain/enterprise/entities/resume'

import type { Document as TypeOrmDocument } from '../entities/document.entity'

export class TypeOrmResumeMapper {
  static async toDomain(raw: TypeOrmDocument): Promise<Resume> {
    return Resume.create(
      {
        originalName: raw.title,
        url: raw.url,
        extractedText: raw.rawText,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id)
    )
  }

  static toTypeOrm(resume: Resume): TypeOrmDocument {
    return {
      id: resume.id.toString(),
      title: resume.originalName,
      url: resume.url,
      rawText: resume.extractedText,
      createdAt: resume.createdAt,
    }
  }
}
