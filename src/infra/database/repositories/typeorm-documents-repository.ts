import { Injectable } from '@nestjs/common'
import type { Repository } from 'typeorm'

import { DomainEvents } from '@/core/events/domain-events'
import type { DocumentsRepository } from '@/domain/application/repositories/documents-repository'
import type { Document } from '@/domain/enterprise/entities/document'

import { Document as TypeOrmDocument } from '../entities/document.entity'
import { TypeOrmDocumentMapper } from '../mappers/typeorm-document-mapper'
import { TypeOrmService } from '../typeorm.service'

@Injectable()
export class TypeOrmDocumentsRepository implements DocumentsRepository {
  private readonly documentsRepository: Repository<TypeOrmDocument>

  constructor(private readonly typeorm: TypeOrmService) {
    this.documentsRepository = this.typeorm.getRepository(TypeOrmDocument)
  }

  async create(document: Document): Promise<void> {
    const typeOrmDocument = TypeOrmDocumentMapper.toTypeOrm(document)

    await this.documentsRepository.save(typeOrmDocument)

    DomainEvents.dispatchEventsForAggregate(document.id)
  }
}
