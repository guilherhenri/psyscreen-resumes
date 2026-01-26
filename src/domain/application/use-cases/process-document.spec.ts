import { FakeTextExtractor } from '@test/extraction/fake-text-extractor'
import { InMemoryDocumentsRepository } from '@test/repositories/in-memory-documents-repository'
import { FakeUploader } from '@test/storage/fake-uploader'

import { DomainEvents } from '@/core/events/domain-events'

import { InvalidDocumentTypeError } from './errors/invalid-document-type'
import { ProcessDocument } from './process-document'

let inMemoryDocumentsRepository: InMemoryDocumentsRepository
let fakeUploader: FakeUploader
let fakeTextExtractor: FakeTextExtractor
let sut: ProcessDocument

describe('Upload and Extract Text Use-case', () => {
  beforeAll(() => {
    DomainEvents.shouldRun = false
  })

  beforeEach(() => {
    inMemoryDocumentsRepository = new InMemoryDocumentsRepository()
    fakeUploader = new FakeUploader()
    fakeTextExtractor = new FakeTextExtractor()

    sut = new ProcessDocument(
      inMemoryDocumentsRepository,
      fakeUploader,
      fakeTextExtractor
    )
  })

  it('should be able to process a document', async () => {
    const response = await sut.execute({
      fileName: 'document-1.pdf',
      fileType: 'application/pdf',
      body: Buffer.from(''),
    })

    expect(response.isRight()).toBeTruthy()

    if (response.isRight()) {
      const { document } = response.value

      expect(document.originalName).toEqual('document-1.pdf')
      expect(document.url).toEqual(expect.any(String))
      expect(document.extractedText).toEqual('extracted-text')

      expect(inMemoryDocumentsRepository.items).toHaveLength(1)
      expect(inMemoryDocumentsRepository.items[0]).toMatchObject({
        props: {
          originalName: 'document-1.pdf',
          url: expect.any(String),
          extractedText: 'extracted-text',
        },
      })
    }
  })

  it('should not be able to process a document with invalid file type', async () => {
    const response = await sut.execute({
      fileName: 'document.png',
      fileType: 'image/png',
      body: Buffer.from(''),
    })

    expect(response.isLeft()).toBeTruthy()
    expect(response.value).toBeInstanceOf(InvalidDocumentTypeError)

    expect(inMemoryDocumentsRepository.items).toHaveLength(0)
  })
})
