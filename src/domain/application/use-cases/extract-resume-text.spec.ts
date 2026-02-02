import { FakeTextExtractor } from '@test/extraction/fake-text-extractor'
import { InMemoryResumesRepository } from '@test/repositories/in-memory-resumes-repository'
import { FakeUploader } from '@test/storage/fake-uploader'

import { DomainEvents } from '@/core/events/domain-events'

import { InvalidDocumentTypeError } from './errors/invalid-document-type'
import { ExtractResumeText } from './extract-resume-text'

let inMemoryResumesRepository: InMemoryResumesRepository
let fakeUploader: FakeUploader
let fakeTextExtractor: FakeTextExtractor
let sut: ExtractResumeText

describe('Extract Resume Text Use-case', () => {
  beforeAll(() => {
    DomainEvents.shouldRun = false
  })

  beforeEach(() => {
    inMemoryResumesRepository = new InMemoryResumesRepository()
    fakeUploader = new FakeUploader()
    fakeTextExtractor = new FakeTextExtractor()

    sut = new ExtractResumeText(
      inMemoryResumesRepository,
      fakeUploader,
      fakeTextExtractor
    )
  })

  it('should be able to extract text from resume', async () => {
    await fakeUploader.generatePresignedUrl({
      fileName: 'resume-1.pdf',
      fileType: 'application/pdf',
      userId: 'user-123',
    })

    const response = await sut.execute({
      filePath: `user-123/${fakeUploader.presignedUploads[0]!.fileId}-resume-1.pdf`,
    })

    expect(response.isRight()).toBeTruthy()

    if (response.isRight()) {
      const { resume } = response.value

      expect(resume.originalName).toEqual('resume-1.pdf')
      expect(resume.url).toEqual(expect.any(String))
      expect(resume.extractedText).toEqual('extracted-text-from-url')

      expect(inMemoryResumesRepository.items).toHaveLength(1)
      expect(inMemoryResumesRepository.items[0]).toMatchObject({
        props: {
          originalName: 'resume-1.pdf',
          url: expect.any(String),
          extractedText: 'extracted-text-from-url',
        },
      })
    }
  })

  it('should not be able to extract text from resume with invalid file type', async () => {
    const response = await sut.execute({
      filePath: 'user-123/file-123-resume-2.pdf',
    })

    expect(response.isLeft()).toBeTruthy()
    expect(response.value).toBeInstanceOf(InvalidDocumentTypeError)

    expect(inMemoryResumesRepository.items).toHaveLength(0)
  })
})
