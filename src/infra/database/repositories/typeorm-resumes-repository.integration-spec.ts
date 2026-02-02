import { Test } from '@nestjs/testing'
import type { Repository } from 'typeorm'

import { ResumesRepository } from '@/domain/application/repositories/resumes-repository'
import { Resume } from '@/domain/enterprise/entities/resume'
import { DatabaseModule } from '@/infra/database/database.module'
import { TypeOrmService } from '@/infra/database/typeorm.service'

import { Resume as TypeOrmResume } from '../entities/resume.entity'

describe('TypeOrmResumesRepository (Integration)', () => {
  let repository: ResumesRepository
  let typeormService: TypeOrmService
  let resumesRepository: Repository<TypeOrmResume>

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule],
    }).compile()

    typeormService = moduleRef.get(TypeOrmService)
    repository = moduleRef.get<ResumesRepository>(ResumesRepository)
    resumesRepository = typeormService.getRepository(TypeOrmResume)
  })

  beforeEach(async () => {
    await resumesRepository.clear()
  })

  afterAll(async () => {
    await typeormService.destroy()
  })

  it('should create a resume', async () => {
    const resume = Resume.create({
      originalName: 'test-resume.pdf',
      extractedText: 'Sample resume text content',
      url: 'https://example.com/resume.pdf',
    })

    await repository.create(resume)

    const savedResume = await resumesRepository.find({
      where: { id: resume.id.toString() },
    })

    expect(savedResume).toHaveLength(1)
    expect(savedResume[0].originalName).toBe('test-resume.pdf')
    expect(savedResume[0].extractedText).toBe('Sample resume text content')
    expect(savedResume[0].url).toBe('https://example.com/resume.pdf')
  })

  it('should save resume with domain events', async () => {
    const resume = Resume.create({
      originalName: 'test-resume.pdf',
      extractedText: 'Sample resume text content',
      url: 'https://example.com/resume.pdf',
    })

    await repository.create(resume)

    expect(resume.domainEvents).toHaveLength(1)
    expect(resume.domainEvents[0].occurredAt).toBeInstanceOf(Date)
  })

  it('should handle multiple resumes', async () => {
    const resume1 = Resume.create({
      originalName: 'resume1.pdf',
      extractedText: 'Resume Content 1',
      url: 'https://example.com/resume1.pdf',
    })

    const resume2 = Resume.create({
      originalName: 'resume2.pdf',
      extractedText: 'Resume Content 2',
      url: 'https://example.com/resume2.pdf',
    })

    await repository.create(resume1)
    await repository.create(resume2)

    const savedResumes = await resumesRepository.find({
      order: { originalName: 'ASC' },
    })

    expect(savedResumes).toHaveLength(2)
    expect(savedResumes[0].originalName).toBe('resume1.pdf')
    expect(savedResumes[1].originalName).toBe('resume2.pdf')
  })

  it('should create resume with auto-generated ID', async () => {
    const resume = Resume.create({
      originalName: 'auto-generated-resume.pdf',
      extractedText: 'Auto generated resume content',
      url: 'https://example.com/auto-resume.pdf',
    })

    await repository.create(resume)

    const savedResume = await resumesRepository.find({
      where: { originalName: 'auto-generated-resume.pdf' },
    })

    expect(savedResume).toHaveLength(1)
    expect(savedResume[0].id).toBeTruthy()
    expect(savedResume[0].originalName).toBe('auto-generated-resume.pdf')
  })
})
