import { FakeUploader } from '@test/storage/fake-uploader'

import { DomainEvents } from '@/core/events/domain-events'

import { ConfirmResumeUpload } from './confirm-resume-upload'
import { UploadNotFoundError } from './errors/upload-not-found'

let fakeUploader: FakeUploader
let sut: ConfirmResumeUpload

describe('Confirm Resume Upload Use-case', () => {
  beforeAll(() => {
    DomainEvents.shouldRun = false
  })

  beforeEach(() => {
    fakeUploader = new FakeUploader()

    sut = new ConfirmResumeUpload(fakeUploader)
  })

  it('should be able to confirm resume upload', async () => {
    await fakeUploader.generatePresignedUrl({
      fileName: 'resume.pdf',
      fileType: 'application/pdf',
      userId: 'user-123',
    })

    const response = await sut.execute({
      filePath: `user-123/${fakeUploader.presignedUploads[0]!.fileId}-resume.pdf`,
    })

    expect(response.isRight()).toBeTruthy()
    expect(fakeUploader.presignedUploads[0]!.confirmed).toBe(true)
  })

  it('should not be able to confirm resume upload that does not exist', async () => {
    const response = await sut.execute({
      filePath: 'user-123/non-existent-file-id-resume.pdf',
    })

    expect(response.isLeft()).toBeTruthy()
    expect(response.value).toBeInstanceOf(UploadNotFoundError)
  })

  it('should be able to confirm multiple resume uploads', async () => {
    await fakeUploader.generatePresignedUrl({
      fileName: 'resume1.pdf',
      fileType: 'application/pdf',
      userId: 'user-123',
    })

    await fakeUploader.generatePresignedUrl({
      fileName: 'resume2.docx',
      fileType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      userId: 'user-123',
    })

    const response1 = await sut.execute({
      filePath: `user-123/${fakeUploader.presignedUploads[0]!.fileId}-resume1.pdf`,
    })

    const response2 = await sut.execute({
      filePath: `user-123/${fakeUploader.presignedUploads[1]!.fileId}-resume2.docx`,
    })

    expect(response1.isRight()).toBeTruthy()
    expect(response2.isRight()).toBeTruthy()
    expect(fakeUploader.presignedUploads[0]!.confirmed).toBe(true)
    expect(fakeUploader.presignedUploads[1]!.confirmed).toBe(true)
  })
})
