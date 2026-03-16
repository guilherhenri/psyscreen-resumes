import { Injectable } from '@nestjs/common'
import type { Repository } from 'typeorm'

import { DomainEvents } from '@/core/events/domain-events'
import type { ResumesRepository } from '@/domain/application/repositories/resumes-repository'
import type { Resume } from '@/domain/enterprise/entities/resume'

import { Resume as TypeOrmResume } from '../entities/resume.entity'
import { TypeOrmResumeMapper } from '../mappers/typeorm-resume-mapper'
import { TypeOrmService } from '../typeorm.service'

@Injectable()
export class TypeOrmResumesRepository implements ResumesRepository {
  private readonly resumesRepository: Repository<TypeOrmResume>

  constructor(private readonly typeorm: TypeOrmService) {
    this.resumesRepository = this.typeorm.getRepository(TypeOrmResume)
  }

  async create(resume: Resume): Promise<void> {
    const typeOrmResume = TypeOrmResumeMapper.toTypeOrm(resume)

    await this.resumesRepository.save(typeOrmResume)

    await DomainEvents.dispatchEventsForAggregate(resume.id)
  }
}
