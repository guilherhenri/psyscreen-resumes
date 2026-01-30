import { Test } from '@nestjs/testing'
import type { Repository } from 'typeorm'

import { DocumentsRepository } from '@/domain/application/repositories/documents-repository'
import { Document } from '@/domain/enterprise/entities/document'
import { DatabaseModule } from '@/infra/database/database.module'
import { TypeOrmService } from '@/infra/database/typeorm.service'

import { Document as TypeOrmDocument } from '../entities/document.entity'

describe('TypeOrmDocumentsRepository (Integration)', () => {
  let repository: DocumentsRepository
  let typeormService: TypeOrmService
  let documentsRepository: Repository<TypeOrmDocument>

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule],
    }).compile()

    typeormService = moduleRef.get(TypeOrmService)
    repository = moduleRef.get<DocumentsRepository>(DocumentsRepository)
    documentsRepository = typeormService.getRepository(TypeOrmDocument)
  })

  beforeEach(async () => {
    await documentsRepository.clear()
  })

  it('should create a document', async () => {
    const document = Document.create({
      originalName: 'test-document.pdf',
      extractedText: 'Sample text content',
      url: 'https://example.com/file.pdf',
    })

    await repository.create(document)

    const savedDocument = await documentsRepository.find({
      where: { id: document.id.toString() },
    })

    expect(savedDocument).toHaveLength(1)
    expect(savedDocument[0].title).toBe('test-document.pdf')
    expect(savedDocument[0].rawText).toBe('Sample text content')
    expect(savedDocument[0].url).toBe('https://example.com/file.pdf')
  })

  it('should save document with domain events', async () => {
    const document = Document.create({
      originalName: 'test-document.pdf',
      extractedText: 'Sample text content',
      url: 'https://example.com/file.pdf',
    })

    await repository.create(document)

    expect(document.domainEvents).toHaveLength(1)
    expect(document.domainEvents[0].occurredAt).toBeInstanceOf(Date)
  })

  it('should handle multiple documents', async () => {
    const document1 = Document.create({
      originalName: 'doc1.pdf',
      extractedText: 'Content 1',
      url: 'https://example.com/doc1.pdf',
    })

    const document2 = Document.create({
      originalName: 'doc2.pdf',
      extractedText: 'Content 2',
      url: 'https://example.com/doc2.pdf',
    })

    await repository.create(document1)
    await repository.create(document2)

    const savedDocuments = await documentsRepository.find({
      order: { title: 'ASC' },
    })

    expect(savedDocuments).toHaveLength(2)
    expect(savedDocuments[0].title).toBe('doc1.pdf')
    expect(savedDocuments[1].title).toBe('doc2.pdf')
  })

  it('should create document with auto-generated ID', async () => {
    const document = Document.create({
      originalName: 'auto-generated.pdf',
      extractedText: 'Auto generated content',
      url: 'https://example.com/auto.pdf',
    })

    await repository.create(document)

    const savedDocument = await documentsRepository.find({
      where: { title: 'auto-generated.pdf' },
    })

    expect(savedDocument).toHaveLength(1)
    expect(savedDocument[0].id).toBeTruthy()
    expect(savedDocument[0].title).toBe('auto-generated.pdf')
  })
})
