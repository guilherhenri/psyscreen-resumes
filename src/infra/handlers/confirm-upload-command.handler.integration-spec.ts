import type { INestApplication } from '@nestjs/common'
import type { ClientKafka } from '@nestjs/microservices'
import { Test } from '@nestjs/testing'
import {
  ConfirmResumeUploadCodes,
  ConfirmResumeUploadCommand,
  ConfirmResumeUploadResult,
  ResumeTopics,
} from '@psyscreen/contracts'
import { createResumesTestClient } from '@test/config/clients.config'
import { getMicroserviceConfig } from '@test/config/microservice.config'
import { kafkaSetup } from '@test/helpers/kafka-setup'
import { UploadFile } from '@test/helpers/upload-file'
import { TestStorageModule } from '@test/modules/test-storage.module'
import { type StartedRedpandaContainer } from '@testcontainers/redpanda'
import { firstValueFrom } from 'rxjs'

import { AppModule } from '@/infra/app.module'
import { DatabaseModule } from '@/infra/database/database.module'

describe('ConfirmResumeUploadCommandHandler (Integration)', () => {
  let app: INestApplication
  let client: ClientKafka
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

    client = moduleRef.get('RESUMES_SERVICE')
    uploadFile = moduleRef.get(UploadFile)

    client.subscribeToResponseOf(ResumeTopics.CONFIRM_UPLOAD)
    await client.connect()

    await app.startAllMicroservices()
    await app.init()
  })

  afterAll(async () => {
    await client.close()
    await app.close()

    if (kafkaContainer) {
      await kafkaContainer.stop()
    }
  })

  afterEach(async () => {
    await uploadFile.cleanup()
  })

  it('should confirm upload successfully', async () => {
    const presignedResult = await uploadFile.uploadTestFile({
      fileName: 'cv.pdf',
      fileType: 'application/pdf',
      userId: 'test-user',
      localFilePath: 'test/integration/cv.pdf',
    })

    const event: ConfirmResumeUploadCommand = {
      filePath: `test-user/${presignedResult.fileId}-cv.pdf`,
    }

    const response = await firstValueFrom(
      client.send<ConfirmResumeUploadResult>(ResumeTopics.CONFIRM_UPLOAD, event)
    )

    expect(response.success).toBeTruthy()

    if (response.success) {
      expect(response.data).toBeNull()
    }
  })

  it('should return error when upload not found', async () => {
    const event: ConfirmResumeUploadCommand = {
      filePath: 'uploads/non-existent/file.pdf',
    }

    const response = await firstValueFrom(
      client.send<ConfirmResumeUploadResult>(ResumeTopics.CONFIRM_UPLOAD, event)
    )

    expect(response.success).toBeFalsy()

    if (!response.success) {
      expect(response.error.code).toBe(
        ConfirmResumeUploadCodes.UPLOAD_NOT_FOUND
      )
      expect(response.error.message).toBeDefined()
    }
  })

  it('should validate response format for success case', async () => {
    const presignedResult = await uploadFile.uploadTestFile({
      fileName: 'test-resume.pdf',
      fileType: 'application/pdf',
      userId: 'test-user',
      localFilePath: 'test/integration/cv.pdf',
    })

    const event: ConfirmResumeUploadCommand = {
      filePath: `test-user/${presignedResult.fileId}-test-resume.pdf`,
    }

    const response = await firstValueFrom(
      client.send<ConfirmResumeUploadResult>(ResumeTopics.CONFIRM_UPLOAD, event)
    )

    expect(response).toHaveProperty('success')

    if (response.success) {
      expect(response).toHaveProperty('data')
      expect(response.data).toBeNull()
    }
  })
})
