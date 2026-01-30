import { FakeUploader } from '@test/storage/fake-uploader'

import { DomainEvents } from '@/core/events/domain-events'

import { ConfirmUpload } from './confirm-upload'
import { UploadNotFoundError } from './errors/upload-not-found'

let fakeUploader: FakeUploader
let sut: ConfirmUpload

describe('Confirm Upload Use-case', () => {
  beforeAll(() => {
    DomainEvents.shouldRun = false
  })

  beforeEach(() => {
    fakeUploader = new FakeUploader()

    sut = new ConfirmUpload(fakeUploader)
  })

  it('should be able to confirm upload', async () => {
    await fakeUploader.generatePresignedUrl({
      fileName: 'document.pdf',
      fileType: 'application/pdf',
      userId: 'user-123',
    })

    const response = await sut.execute({
      filePath: `user-123/${fakeUploader.presignedUploads[0]!.fileId}-document.pdf`,
    })

    expect(response.isRight()).toBeTruthy()
    expect(fakeUploader.presignedUploads[0]!.confirmed).toBe(true)
  })

  it('should not be able to confirm upload that does not exist', async () => {
    const response = await sut.execute({
      filePath: 'user-123/non-existent-file-id-document.pdf',
    })

    expect(response.isLeft()).toBeTruthy()
    expect(response.value).toBeInstanceOf(UploadNotFoundError)
  })

  it('should be able to confirm multiple uploads', async () => {
    await fakeUploader.generatePresignedUrl({
      fileName: 'document1.pdf',
      fileType: 'application/pdf',
      userId: 'user-123',
    })

    await fakeUploader.generatePresignedUrl({
      fileName: 'document2.docx',
      fileType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      userId: 'user-123',
    })

    const response1 = await sut.execute({
      filePath: `user-123/${fakeUploader.presignedUploads[0]!.fileId}-document1.pdf`,
    })

    const response2 = await sut.execute({
      filePath: `user-123/${fakeUploader.presignedUploads[1]!.fileId}-document2.docx`,
    })

    expect(response1.isRight()).toBeTruthy()
    expect(response2.isRight()).toBeTruthy()
    expect(fakeUploader.presignedUploads[0]!.confirmed).toBe(true)
    expect(fakeUploader.presignedUploads[1]!.confirmed).toBe(true)
  })
})
