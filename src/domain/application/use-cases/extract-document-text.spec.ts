import { FakeTextExtractor } from '@test/extraction/fake-text-extractor'
import { InMemoryDocumentsRepository } from '@test/repositories/in-memory-documents-repository'
import { FakeUploader } from '@test/storage/fake-uploader'

import { DomainEvents } from '@/core/events/domain-events'

import { InvalidDocumentTypeError } from './errors/invalid-document-type'
import { ExtractDocumentText } from './extract-document-text'

let inMemoryDocumentsRepository: InMemoryDocumentsRepository
let fakeUploader: FakeUploader
let fakeTextExtractor: FakeTextExtractor
let sut: ExtractDocumentText

describe('Extract Document Text Use-case', () => {
  beforeAll(() => {
    DomainEvents.shouldRun = false
  })

  beforeEach(() => {
    inMemoryDocumentsRepository = new InMemoryDocumentsRepository()
    fakeUploader = new FakeUploader()
    fakeTextExtractor = new FakeTextExtractor()

    sut = new ExtractDocumentText(
      inMemoryDocumentsRepository,
      fakeUploader,
      fakeTextExtractor
    )
  })

  it('should be able to extract text from document', async () => {
    await fakeUploader.generatePresignedUrl({
      fileName: 'document-1.pdf',
      fileType: 'application/pdf',
      userId: 'user-123',
    })

    const response = await sut.execute({
      fileId: fakeUploader.presignedUploads[0]!.fileId,
      originalName: 'document-1.pdf',
      mimeType: 'application/pdf',
    })

    expect(response.isRight()).toBeTruthy()

    if (response.isRight()) {
      const { document } = response.value

      expect(document.originalName).toEqual('document-1.pdf')
      expect(document.url).toEqual(expect.any(String))
      expect(document.extractedText).toEqual('extracted-text-from-url')

      expect(inMemoryDocumentsRepository.items).toHaveLength(1)
      expect(inMemoryDocumentsRepository.items[0]).toMatchObject({
        props: {
          originalName: 'document-1.pdf',
          url: expect.any(String),
          extractedText: 'extracted-text-from-url',
        },
      })
    }
  })

  it('should not be able to extract text from document with invalid file type', async () => {
    const response = await sut.execute({
      fileId: 'file-123',
      originalName: 'document.png',
      mimeType: 'image/png',
    })

    expect(response.isLeft()).toBeTruthy()
    expect(response.value).toBeInstanceOf(InvalidDocumentTypeError)

    expect(inMemoryDocumentsRepository.items).toHaveLength(0)
  })
})
