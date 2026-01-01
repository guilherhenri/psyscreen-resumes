import { type Either, right } from '@/core/either'
import { Document } from '@/domain/enterprise/entities/document'

import { TextExtractor } from '../extraction/text-extractor'
import { DocumentsRepository } from '../repositories/documents-repository'
import { Uploader } from '../storage/uploader'
import { InvalidDocumentTypeError } from './errors/invalid-document-type'

interface ProcessDocumentsRequest {
  documents: {
    fileName: string
    fileType: string
    body: Buffer
  }[]
}

type ProcessDocumentsResponse = Either<
  Error,
  {
    uploadedCount: number
    failedCount: number
  }
>

export class ProcessDocuments {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    private readonly uploader: Uploader,
    private readonly textExtractor: TextExtractor
  ) {}

  async execute({
    documents,
  }: ProcessDocumentsRequest): Promise<ProcessDocumentsResponse> {
    const results = await Promise.all(
      documents.map(async ({ fileName, fileType, body }) => {
        try {
          if (
            !/^(application\/pdf)$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(
              fileType
            )
          ) {
            throw new InvalidDocumentTypeError(fileType)
          }

          const { url } = await this.uploader.upload({
            fileName,
            fileType,
            body,
          })

          const extractedText = await this.textExtractor.extract(body, fileType)

          const document = Document.create({
            originalName: fileName,
            url,
            extractedText,
          })

          await this.documentsRepository.create(document)

          return { success: true, document }
        } catch (error) {
          return { success: false, error }
        }
      })
    )

    const uploadedCount = results.filter((r) => r.success).length
    const failedCount = results.filter((r) => !r.success).length

    if (failedCount > 0) {
      return right({ uploadedCount, failedCount })
    }

    return right({ uploadedCount, failedCount: 0 })
  }
}
