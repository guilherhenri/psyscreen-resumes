import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'
import { Document } from '@/domain/enterprise/entities/document'

import { TextExtractor } from '../extraction/text-extractor'
import { DocumentsRepository } from '../repositories/documents-repository'
import { Uploader } from '../storage/uploader'
import { InvalidDocumentTypeError } from './errors/invalid-document-type'

interface ExtractDocumentTextRequest {
  fileId: string
  originalName: string
  mimeType: string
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
    fileId,
    originalName,
    mimeType,
  }: ExtractDocumentTextRequest): Promise<ExtractDocumentTextResponse> {
    if (
      !/^(application\/pdf)$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(
        mimeType
      )
    ) {
      return left(new InvalidDocumentTypeError(mimeType))
    }

    const publicUrl = await this.uploader.getPublicUrl(fileId)

    const extractedText = await this.textExtractor.extractFromUrl(
      publicUrl,
      mimeType
    )

    const document = Document.create({
      originalName,
      url: publicUrl,
      extractedText,
    })

    await this.documentsRepository.create(document)

    return right({ document })
  }
}
