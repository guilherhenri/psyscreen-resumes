import { FakeUploader } from '@test/storage/fake-uploader'

import { DomainEvents } from '@/core/events/domain-events'

import { InvalidDocumentTypeError } from './errors/invalid-document-type'
import { GenerateResumePresignedUrl } from './generate-resume-presigned-url'

let fakeUploader: FakeUploader
let sut: GenerateResumePresignedUrl

describe('Generate Resume Presigned URL Use-case', () => {
  beforeAll(() => {
    DomainEvents.shouldRun = false
  })

  beforeEach(() => {
    fakeUploader = new FakeUploader()

    sut = new GenerateResumePresignedUrl(fakeUploader)
  })

  it('should be able to generate presigned URL for PDF resume', async () => {
    const response = await sut.execute({
      fileName: 'resume.pdf',
      mimeType: 'application/pdf',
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
        fileName: 'resume.pdf',
        userId: 'user-123',
        confirmed: false,
      })
    }
  })

  it('should be able to generate presigned URL for Word resume', async () => {
    const response = await sut.execute({
      fileName: 'resume.docx',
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
        fileName: 'resume.docx',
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
      fileName: 'resume.pdf',
      mimeType: 'application/pdf',
      userId: 'user-123',
    })

    expect(response.isRight()).toBeTruthy()
    expect(fakeUploader.presignedUploads).toHaveLength(1)
  })
})
