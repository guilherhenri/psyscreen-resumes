import { ResumesRepository } from '@/domain/application/repositories/resumes-repository'
import { Resume } from '@/domain/enterprise/entities/resume'

export class InMemoryResumesRepository implements ResumesRepository {
  public items: Resume[] = []

  async create(resume: Resume): Promise<void> {
    this.items.push(resume)
  }
}
