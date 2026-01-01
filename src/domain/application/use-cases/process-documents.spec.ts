import { FakeTextExtractor } from '@test/extraction/fake-text-extractor'
import { InMemoryDocumentsRepository } from '@test/repositories/in-memory-documents-repository'
import { FakeUploader } from '@test/storage/fake-uploader'

import { DomainEvents } from '@/core/events/domain-events'

import { ProcessDocuments } from './process-documents'

let inMemoryDocumentsRepository: InMemoryDocumentsRepository
let fakeUploader: FakeUploader
let fakeTextExtractor: FakeTextExtractor
let sut: ProcessDocuments

describe('Upload and Extract Text Use-case', () => {
  beforeAll(() => {
    DomainEvents.shouldRun = false
  })

  beforeEach(() => {
    inMemoryDocumentsRepository = new InMemoryDocumentsRepository()
    fakeUploader = new FakeUploader()
    fakeTextExtractor = new FakeTextExtractor()

    sut = new ProcessDocuments(
      inMemoryDocumentsRepository,
      fakeUploader,
      fakeTextExtractor
    )
  })

  it('should be able to process documents', async () => {
    const response = await sut.execute({
      documents: [
        {
          fileName: 'document-1.pdf',
          fileType: 'application/pdf',
          body: Buffer.from(''),
        },
        {
          fileName: 'document-2.pdf',
          fileType: 'application/pdf',
          body: Buffer.from(''),
        },
      ],
    })

    expect(response.isRight()).toBeTruthy()

    if (response.isRight()) {
      const { uploadedCount, failedCount } = response.value

      expect(uploadedCount).toEqual(2)
      expect(failedCount).toEqual(0)

      expect(inMemoryDocumentsRepository.items).toHaveLength(2)
      expect(inMemoryDocumentsRepository.items).toMatchObject([
        {
          props: {
            originalName: 'document-1.pdf',
            url: expect.any(String),
            extractedText: 'extracted-text',
          },
        },
        {
          props: {
            originalName: 'document-2.pdf',
            url: expect.any(String),
            extractedText: 'extracted-text',
          },
        },
      ])
    }
  })

  it('should not be able to process a document with invalid file type', async () => {
    const response = await sut.execute({
      documents: [
        {
          fileName: 'document.png',
          fileType: 'image/png',
          body: Buffer.from(''),
        },
      ],
    })

    expect(response.isRight()).toBeTruthy()

    if (response.isRight()) {
      const { uploadedCount, failedCount } = response.value

      expect(uploadedCount).toEqual(0)
      expect(failedCount).toEqual(1)

      expect(inMemoryDocumentsRepository.items).toHaveLength(0)
    }
  })
})
