import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { Resume } from '@/domain/enterprise/entities/resume'

import type { Resume as TypeOrmResume } from '../entities/resume.entity'

export class TypeOrmResumeMapper {
  static async toDomain(raw: TypeOrmResume): Promise<Resume> {
    return Resume.create(
      {
        originalName: raw.originalName,
        url: raw.url,
        extractedText: raw.extractedText,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id)
    )
  }

  static toTypeOrm(resume: Resume): TypeOrmResume {
    return {
      id: resume.id.toString(),
      originalName: resume.originalName,
      url: resume.url,
      extractedText: resume.extractedText,
      createdAt: resume.createdAt,
    }
  }
}
