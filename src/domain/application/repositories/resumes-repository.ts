import type { Resume } from '@/domain/enterprise/entities/resume'

export abstract class ResumesRepository {
  abstract create(resume: Resume): Promise<void>
}
