import type { INestApplication } from '@nestjs/common'
import type { ClientKafka } from '@nestjs/microservices'
import { Test } from '@nestjs/testing'
import { getDocumentsClientConfig } from '@test/config/clients.config'
import { getMicroserviceConfig } from '@test/config/microservice.config'
import { kafkaSetup } from '@test/helpers/kafka-setup'
import { TestStorageModule } from '@test/modules/test-storage.module'
import { type StartedRedpandaContainer } from '@testcontainers/redpanda'
import { firstValueFrom } from 'rxjs'

import { AppModule } from '@/infra/app.module'
import { DatabaseModule } from '@/infra/database/database.module'

jest.mock('office-text-extractor', () => ({
  getTextExtractor: () => ({
    extractText: jest.fn().mockResolvedValue('Mock extracted text content'),
  }),
}))

import type { GenerateSignedUrlCommandHandlerResponse } from './generate-signed-url-command.handler'

interface GenerateSignedUrlCommand {
  fileName: string
  mimeType: string
  fileSize?: number
  userId: string
}

describe('GenerateSignedUrlCommandHandler (Integration)', () => {
  let app: INestApplication
  let client: ClientKafka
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
    }).compile()

    app = moduleRef.createNestApplication()

    app.connectMicroservice(getMicroserviceConfig(brokers))

    client = moduleRef.get('DOCUMENTS_SERVICE')

    client.subscribeToResponseOf('documents.command.generate_signed_url')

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

  it('should generate presigned URL successfully for PDF file', async () => {
    const event: GenerateSignedUrlCommand = {
      fileName: 'test-document.pdf',
      mimeType: 'application/pdf',
      fileSize: 1024000,
      userId: 'test-user',
    }

    const response = await firstValueFrom(
      client.send<GenerateSignedUrlCommandHandlerResponse>(
        'documents.command.generate_signed_url',
        event
      )
    )

    expect(response.success).toBeTruthy()

    if (response.success) {
      expect(response.data.uploadUrl).toBeDefined()
      expect(response.data.fileId).toBeDefined()
      expect(response.data.expiresIn).toBeGreaterThan(0)
      expect(response.data.method).toBe('PUT')
      expect(response.data.headers['Content-Type']).toBe('application/pdf')
    }
  })

  it('should generate presigned URL successfully for Word file', async () => {
    const event: GenerateSignedUrlCommand = {
      fileName: 'test-document.docx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileSize: 2048000,
      userId: 'test-user',
    }

    const response = await firstValueFrom(
      client.send<GenerateSignedUrlCommandHandlerResponse>(
        'documents.command.generate_signed_url',
        event
      )
    )

    expect(response.success).toBeTruthy()

    if (response.success) {
      expect(response.data.uploadUrl).toBeDefined()
      expect(response.data.fileId).toBeDefined()
      expect(response.data.expiresIn).toBeGreaterThan(0)
      expect(response.data.method).toBe('PUT')
      expect(response.data.headers['Content-Type']).toBe(
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      )
    }
  })

  it('should generate presigned URL successfully for legacy Word file', async () => {
    const event: GenerateSignedUrlCommand = {
      fileName: 'test-document.doc',
      mimeType: 'application/msword',
      userId: 'test-user',
    }

    const response = await firstValueFrom(
      client.send<GenerateSignedUrlCommandHandlerResponse>(
        'documents.command.generate_signed_url',
        event
      )
    )

    expect(response.success).toBeTruthy()

    if (response.success) {
      expect(response.data.uploadUrl).toBeDefined()
      expect(response.data.fileId).toBeDefined()
      expect(response.data.expiresIn).toBeGreaterThan(0)
      expect(response.data.method).toBe('PUT')
      expect(response.data.headers['Content-Type']).toBe('application/msword')
    }
  })

  it('should return error when invalid document type is provided', async () => {
    const event: GenerateSignedUrlCommand = {
      fileName: 'test-image.jpg',
      mimeType: 'image/jpeg',
      fileSize: 500000,
      userId: 'test-user',
    }

    const response = await firstValueFrom(
      client.send<GenerateSignedUrlCommandHandlerResponse>(
        'documents.command.generate_signed_url',
        event
      )
    )

    expect(response.success).toBeFalsy()

    if (!response.success) {
      expect(response.error.code).toBe('INVALID_DOCUMENT_TYPE')
      expect(response.error.message).toContain('não é valido')
    }
  })

  it('should return error when invalid document type is provided for text file', async () => {
    const event: GenerateSignedUrlCommand = {
      fileName: 'test-file.txt',
      mimeType: 'text/plain',
      userId: 'test-user',
    }

    const response = await firstValueFrom(
      client.send<GenerateSignedUrlCommandHandlerResponse>(
        'documents.command.generate_signed_url',
        event
      )
    )

    expect(response.success).toBeFalsy()

    if (!response.success) {
      expect(response.error.code).toBe('INVALID_DOCUMENT_TYPE')
      expect(response.error.message).toContain('não é valido')
    }
  })

  it('should work correctly without optional fileSize parameter', async () => {
    const event: GenerateSignedUrlCommand = {
      fileName: 'test-document-no-size.pdf',
      mimeType: 'application/pdf',
      userId: 'test-user',
    }

    const response = await firstValueFrom(
      client.send<GenerateSignedUrlCommandHandlerResponse>(
        'documents.command.generate_signed_url',
        event
      )
    )

    expect(response.success).toBeTruthy()

    if (response.success) {
      expect(response.data.uploadUrl).toBeDefined()
      expect(response.data.fileId).toBeDefined()
      expect(response.data.expiresIn).toBeGreaterThan(0)
      expect(response.data.method).toBe('PUT')
      expect(response.data.headers['Content-Type']).toBe('application/pdf')
    }
  })
})
