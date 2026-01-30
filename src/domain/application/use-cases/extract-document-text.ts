import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'
import { Document } from '@/domain/enterprise/entities/document'

import { TextExtractor } from '../extraction/text-extractor'
import { DocumentsRepository } from '../repositories/documents-repository'
import { Uploader } from '../storage/uploader'
import { InvalidDocumentTypeError } from './errors/invalid-document-type'

interface ExtractDocumentTextRequest {
  filePath: string
}

type ExtractDocumentTextResponse = Either<
  InvalidDocumentTypeError,
  {
    document: Document
  }
>

@Injectable()
export class ExtractDocumentText {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    private readonly uploader: Uploader,
    private readonly textExtractor: TextExtractor
  ) {}

  async execute({
    filePath,
  }: ExtractDocumentTextRequest): Promise<ExtractDocumentTextResponse> {
    const pathParts = filePath.split('/')
    const fileName = pathParts[pathParts.length - 1]

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
    const match = fileName.match(uuidPattern)

    if (!match) {
      return left(new InvalidDocumentTypeError(filePath))
    }

    const fileId = match[0]
    const originalName = fileName.substring(fileId.length + 1)

    const mimeType = originalName.endsWith('.pdf')
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

    if (
      !/^(application\/pdf)$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(
        mimeType
      )
    ) {
      return left(new InvalidDocumentTypeError(mimeType))
    }

    const publicUrl = await this.uploader.getPublicUrl(filePath)

    const extractedText = await this.textExtractor.extractFromUrl(
      publicUrl,
      mimeType
    )

    const document = Document.create({
      originalName,
      url: filePath,
      extractedText,
    })

    await this.documentsRepository.create(document)

    return right({
      document,
    })
  }
}
