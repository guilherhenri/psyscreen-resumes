import type { INestApplication } from '@nestjs/common'
import type { ClientKafka } from '@nestjs/microservices'
import { Test } from '@nestjs/testing'
import { getDocumentsClientConfig } from '@test/config/clients.config'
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

import { Document } from '../database/entities/document.entity'
import type { DocumentUploadedEventHandlerResponse } from './document-uploaded-event.handler'

jest.mock('office-text-extractor', () => ({
  getTextExtractor: () => ({
    extractText: jest.fn().mockResolvedValue('Mock extracted text content'),
  }),
}))

interface DocumentUploadedEvent {
  filePath: string
}

describe('DocumentUploadedEventHandler (Integration)', () => {
  let app: INestApplication
  let client: ClientKafka
  let typeorm: TypeOrmService
  let documentsRepository: Repository<Document>
  let uploadFile: UploadFile
  let kafkaContainer: StartedRedpandaContainer

  beforeAll(async () => {
    const { container, brokers } = await kafkaSetup()
    kafkaContainer = container

    const moduleRef = await Test.createTestingModule({
      imports: [
        AppModule,
        DatabaseModule,
        TestStorageModule,
        getDocumentsClientConfig(brokers),
      ],
      providers: [UploadFile],
    }).compile()

    app = moduleRef.createNestApplication()

    app.connectMicroservice(getMicroserviceConfig(brokers))

    typeorm = moduleRef.get(TypeOrmService)
    uploadFile = moduleRef.get(UploadFile)
    client = moduleRef.get('DOCUMENTS_SERVICE')

    documentsRepository = typeorm.getRepository(Document)

    client.subscribeToResponseOf('document.uploaded')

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
    await Promise.all([documentsRepository.clear(), uploadFile.cleanup()])
  })

  it('should process document upload successfully', async () => {
    const presignedResult = await uploadFile.uploadTestFile({
      fileName: 'cv.pdf',
      fileType: 'application/pdf',
      userId: 'test-user',
      localFilePath: 'test/integration/cv.pdf',
    })

    const event: DocumentUploadedEvent = {
      filePath: `test-user/${presignedResult.fileId}-cv.pdf`,
    }

    const response = await firstValueFrom(
      client.send<DocumentUploadedEventHandlerResponse>(
        'document.uploaded',
        event
      )
    )

    expect(response.success).toBeTruthy()

    const documentOnDatabase = await documentsRepository.findOne({
      where: { url: `test-user/${presignedResult.fileId}-cv.pdf` },
    })

    expect(documentOnDatabase).toBeDefined()
    expect(documentOnDatabase?.title).toBe('cv.pdf')
    expect(documentOnDatabase?.rawText).toBeTruthy()
  })

  it('should return error when invalid document type is provided', async () => {
    const event: DocumentUploadedEvent = {
      filePath: 'test-user/test-file-456-test-image.jpg',
    }

    const response = await firstValueFrom(
      client.send<DocumentUploadedEventHandlerResponse>(
        'document.uploaded',
        event
      )
    )

    expect(response.success).toBeFalsy()

    if (!response.success) {
      expect(response.error.code).toBe('INVALID_DOCUMENT_TYPE')
      expect(response.error.message).toContain('não é valido')
    }

    const documents = await documentsRepository.find({
      where: { url: Like('%test-file-456%') },
    })

    expect(documents).toHaveLength(0)
  })

  it('should return error when file does not exist in storage', async () => {
    const event: DocumentUploadedEvent = {
      filePath: 'test-user/non-existent-file-test-document.pdf',
    }

    const response = await firstValueFrom(
      client.send<DocumentUploadedEventHandlerResponse>(
        'document.uploaded',
        event
      )
    )

    expect(response.success).toBeFalsy()

    if (!response.success) {
      expect(response.error.code).toBe('INVALID_DOCUMENT_TYPE')
    }

    const documents = await documentsRepository.find({
      where: { url: Like('%non-existent-file%') },
    })

    expect(documents).toHaveLength(0)
  })
})
