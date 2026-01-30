import type { INestApplication } from '@nestjs/common'
import { ClientKafka } from '@nestjs/microservices'
import { Test } from '@nestjs/testing'
import { getMicroserviceConfig } from '@test/config/microservice.config'
import { kafkaSetup } from '@test/helpers/kafka-setup'
import { type StartedRedpandaContainer } from '@testcontainers/redpanda'
import { firstValueFrom } from 'rxjs'

import { TextExtractor } from '@/domain/application/extraction/text-extractor'
import { Uploader } from '@/domain/application/storage/uploader'

import { AppModule } from '../../infra/app.module'
import { DatabaseModule } from '../../infra/database/database.module'

describe('DocumentUploadedEventHandler (Integration)', () => {
  let app: INestApplication
  let client: ClientKafka
  let uploader: Uploader
  let textExtractor: TextExtractor
  let kafkaContainer: StartedRedpandaContainer

  beforeAll(async () => {
    const { container, brokers } = await kafkaSetup()
    kafkaContainer = container

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
    }).compile()

    app = moduleRef.createNestApplication()

    app.connectMicroservice(getMicroserviceConfig(brokers))

    uploader = moduleRef.get(Uploader)
    textExtractor = moduleRef.get(TextExtractor)
    client = moduleRef.get(ClientKafka)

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

  it('should process document upload successfully', async () => {
    const fileId = 'test-file-123'
    const originalName = 'test-document.pdf'
    const mimeType = 'application/pdf'

    jest
      .spyOn(uploader, 'getPublicUrl')
      .mockResolvedValue('https://test-public-url.com')
    jest.spyOn(uploader, 'confirmUpload').mockResolvedValue(undefined)

    jest
      .spyOn(textExtractor, 'extractFromUrl')
      .mockResolvedValue('Extracted text content')

    const event = {
      fileId,
      originalName,
      mimeType,
    }

    const response = await firstValueFrom(
      client.send('document.uploaded', event)
    )

    expect(response.success).toBeTruthy()

    if (response.success) {
      expect(response.data).toBeDefined()
      expect(response.data).toMatchObject({
        documentId: expect.any(String),
      })
    }

    expect(uploader.getPublicUrl).toHaveBeenCalledWith(fileId)
    expect(uploader.confirmUpload).toHaveBeenCalledWith(fileId)
    expect(textExtractor.extractFromUrl).toHaveBeenCalledWith(
      'https://test-public-url.com',
      mimeType
    )
  })

  it('should return error when invalid document type is provided', async () => {
    const fileId = 'test-file-456'
    const originalName = 'test-image.jpg'
    const mimeType = 'image/jpeg'

    const event = {
      fileId,
      originalName,
      mimeType,
    }

    const response = await firstValueFrom(
      client.send('document.uploaded', event)
    )

    expect(response.success).toBeFalsy()

    if (!response.success) {
      expect(response.error).toBeDefined()
      expect(response.error.code).toBe('INVALID_DOCUMENT_TYPE')
      expect(response.error.message).toBe('Invalid document type: image/jpeg')
    }
  })

  it('should return unexpected error when storage fails', async () => {
    const fileId = 'test-file-789'
    const originalName = 'test-document.pdf'
    const mimeType = 'application/pdf'

    // Setup storage mock to throw error
    jest
      .spyOn(uploader, 'getPublicUrl')
      .mockRejectedValue(new Error('Storage service unavailable'))

    const event = {
      fileId,
      originalName,
      mimeType,
    }

    const response = await firstValueFrom(
      client.send('document.uploaded', event)
    )

    expect(response.success).toBeFalsy()

    if (!response.success) {
      expect(response.error).toBeDefined()
      expect(response.error.code).toBe('UNEXPECTED_ERROR')
      expect(response.error.message).toBe('Storage service unavailable')
    }
  })
})
