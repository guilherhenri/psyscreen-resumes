import { FakeUploader } from '@test/storage/fake-uploader'

import { DomainEvents } from '@/core/events/domain-events'

import { InvalidDocumentTypeError } from './errors/invalid-document-type'
import { GeneratePresignedUrl } from './generate-presigned-url'

let fakeUploader: FakeUploader
let sut: GeneratePresignedUrl

describe('Generate Presigned URL Use-case', () => {
  beforeAll(() => {
    DomainEvents.shouldRun = false
  })

  beforeEach(() => {
    fakeUploader = new FakeUploader()

    sut = new GeneratePresignedUrl(fakeUploader)
  })

  it('should be able to generate presigned URL for PDF', async () => {
    const response = await sut.execute({
      fileName: 'document.pdf',
      mimeType: 'application/pdf',
      fileSize: 1024000,
      userId: 'user-123',
    })

    expect(response.isRight()).toBeTruthy()

    if (response.isRight()) {
      const { fileId, uploadUrl, expiresIn, method, headers } = response.value

      expect(fileId).toEqual(expect.any(String))
      expect(uploadUrl).toEqual(expect.any(String))
      expect(expiresIn).toEqual(900)
      expect(method).toEqual('PUT')
      expect(headers).toEqual({
        'Content-Type': 'application/pdf',
      })

      expect(fakeUploader.presignedUploads).toHaveLength(1)
      expect(fakeUploader.presignedUploads[0]).toMatchObject({
        fileId,
        fileName: 'document.pdf',
        userId: 'user-123',
        confirmed: false,
      })
    }
  })

  it('should be able to generate presigned URL for Word document', async () => {
    const response = await sut.execute({
      fileName: 'document.docx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      userId: 'user-123',
    })

    expect(response.isRight()).toBeTruthy()

    if (response.isRight()) {
      const { headers } = response.value

      expect(headers).toEqual({
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })

      expect(fakeUploader.presignedUploads).toHaveLength(1)
      expect(fakeUploader.presignedUploads[0]).toMatchObject({
        fileName: 'document.docx',
        userId: 'user-123',
        confirmed: false,
      })
    }
  })

  it('should not be able to generate presigned URL for invalid file type', async () => {
    const response = await sut.execute({
      fileName: 'image.jpg',
      mimeType: 'image/jpeg',
      userId: 'user-123',
    })

    expect(response.isLeft()).toBeTruthy()
    expect(response.value).toBeInstanceOf(InvalidDocumentTypeError)

    expect(fakeUploader.presignedUploads).toHaveLength(0)
  })

  it('should work without optional fileSize parameter', async () => {
    const response = await sut.execute({
      fileName: 'document.pdf',
      mimeType: 'application/pdf',
      userId: 'user-123',
    })

    expect(response.isRight()).toBeTruthy()
    expect(fakeUploader.presignedUploads).toHaveLength(1)
  })
})
