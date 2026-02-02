import { Injectable } from '@nestjs/common'
import type { Repository } from 'typeorm'

import { DomainEvents } from '@/core/events/domain-events'
import type { ResumesRepository } from '@/domain/application/repositories/resumes-repository'
import type { Resume } from '@/domain/enterprise/entities/resume'

import { Document as TypeOrmDocument } from '../entities/document.entity'
import { TypeOrmResumeMapper } from '../mappers/typeorm-resume-mapper'
import { TypeOrmService } from '../typeorm.service'

@Injectable()
export class TypeOrmResumesRepository implements ResumesRepository {
  private readonly documentsRepository: Repository<TypeOrmDocument>

  constructor(private readonly typeorm: TypeOrmService) {
    this.documentsRepository = this.typeorm.getRepository(TypeOrmDocument)
  }

  async create(resume: Resume): Promise<void> {
    const typeOrmDocument = TypeOrmResumeMapper.toTypeOrm(resume)

    await this.documentsRepository.save(typeOrmDocument)

    DomainEvents.dispatchEventsForAggregate(resume.id)
  }
}
