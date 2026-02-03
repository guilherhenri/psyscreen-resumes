import type { INestApplication } from '@nestjs/common'
import type { ClientKafka } from '@nestjs/microservices'
import { Test } from '@nestjs/testing'
import {
  GenerateResumeSignedUrlCodes,
  ResumeTopics,
  ResumeUploadedEvent,
} from '@psyscreen/contracts'
import { createResumesTestClient } from '@test/config/clients.config'
import { getMicroserviceConfig } from '@test/config/microservice.config'
import { kafkaSetup } from '@test/helpers/kafka-setup'
import { UploadFile } from '@test/helpers/upload-file'
import { TestStorageModule } from '@test/modules/test-storage.module'
import { type StartedRedpandaContainer } from '@testcontainers/redpanda'
import { firstValueFrom } from 'rxjs'
import { Like, type Repository } from 'typeorm'

import { AppModule } from '@/infra/app.module'
import { DatabaseModule } from '@/infra/database/database.module'
import { TypeOrmService } from '@/infra/database/typeorm.service'

import { Resume } from '../database/entities/resume.entity'

describe('ResumeUploadedEventHandler (Integration)', () => {
  let app: INestApplication
  let client: ClientKafka
  let typeorm: TypeOrmService
  let resumesRepository: Repository<Resume>
  let uploadFile: UploadFile
  let kafkaContainer: StartedRedpandaContainer

  beforeAll(async () => {
    const { container, brokers } = await kafkaSetup()
    kafkaContainer = container

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule, TestStorageModule],
      providers: [UploadFile],
    })
      .overrideProvider('RESUMES_SERVICE')
      .useFactory({
        factory: () => createResumesTestClient(brokers),
      })
      .compile()

    app = moduleRef.createNestApplication()

    app.connectMicroservice(getMicroserviceConfig(brokers))

    typeorm = moduleRef.get(TypeOrmService)
    uploadFile = moduleRef.get(UploadFile)
    client = moduleRef.get('RESUMES_SERVICE')

    resumesRepository = typeorm.getRepository(Resume)

    client.subscribeToResponseOf(ResumeTopics.RESUME_UPLOADED)

    await client.connect()

    await app.startAllMicroservices()
    await app.init()
  })

  afterAll(async () => {
    await Promise.all([client.close(), typeorm.destroy()])
    await app.close()

    if (kafkaContainer) {
      await kafkaContainer.stop()
    }
  })

  afterEach(async () => {
    await Promise.all([resumesRepository.clear(), uploadFile.cleanup()])
  })

  it('should process resume upload successfully', async () => {
    const presignedResult = await uploadFile.uploadTestFile({
      fileName: 'resume.pdf',
      fileType: 'application/pdf',
      userId: 'test-user',
      localFilePath: 'test/integration/cv.pdf',
    })

    const event: ResumeUploadedEvent = {
      filePath: `test-user/${presignedResult.fileId}-resume.pdf`,
    }

    const response = await firstValueFrom(
      client.send<
        | { success: true }
        | {
            success: false
            error: {
              code: GenerateResumeSignedUrlCodes | 'UNEXPECTED_ERROR'
              message: string
            }
          }
      >(ResumeTopics.RESUME_UPLOADED, event)
    )

    expect(response.success).toBeTruthy()

    const resumeOnDatabase = await resumesRepository.findOne({
      where: { url: `test-user/${presignedResult.fileId}-resume.pdf` },
    })

    expect(resumeOnDatabase).toBeDefined()
    expect(resumeOnDatabase?.originalName).toBe('resume.pdf')
    expect(resumeOnDatabase?.extractedText).toBeTruthy()
  })

  it('should return error when invalid resume type is provided', async () => {
    const event: ResumeUploadedEvent = {
      filePath: 'test-user/test-file-456-test-image.jpg',
    }

    const response = await firstValueFrom(
      client.send<
        | { success: true }
        | {
            success: false
            error: {
              code: GenerateResumeSignedUrlCodes | 'UNEXPECTED_ERROR'
              message: string
            }
          }
      >(ResumeTopics.RESUME_UPLOADED, event)
    )

    expect(response.success).toBeFalsy()

    if (!response.success) {
      expect(response.error.code).toBe(
        GenerateResumeSignedUrlCodes.INVALID_RESUME_TYPE
      )
      expect(response.error.message).toContain('não é valido')
    }

    const resumes = await resumesRepository.find({
      where: { url: Like('%test-file-456%') },
    })

    expect(resumes).toHaveLength(0)
  })

  it('should return error when file does not exist in storage', async () => {
    const event: ResumeUploadedEvent = {
      filePath: 'test-user/non-existent-file-test-resume.pdf',
    }

    const response = await firstValueFrom(
      client.send<
        | { success: true }
        | {
            success: false
            error: {
              code: GenerateResumeSignedUrlCodes | 'UNEXPECTED_ERROR'
              message: string
            }
          }
      >(ResumeTopics.RESUME_UPLOADED, event)
    )

    expect(response.success).toBeFalsy()

    if (!response.success) {
      expect(response.error.code).toBe(
        GenerateResumeSignedUrlCodes.INVALID_RESUME_TYPE
      )
    }

    const resumes = await resumesRepository.find({
      where: { url: Like('%non-existent-file%') },
    })

    expect(resumes).toHaveLength(0)
  })
})
