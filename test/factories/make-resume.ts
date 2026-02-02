import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { ResumeProps } from '@/domain/enterprise/entities/resume'
import { Resume } from '@/domain/enterprise/entities/resume'

export function makeResume(
  override: Partial<ResumeProps> = {},
  id?: UniqueEntityID
) {
  const resume = Resume.create(
    {
      originalName: 'resume.pdf',
      url: 'https://example.com/resume.pdf',
      extractedText: 'Sample resume text',
      createdAt: new Date(),
      ...override,
    },
    id
  )

  return resume
}
