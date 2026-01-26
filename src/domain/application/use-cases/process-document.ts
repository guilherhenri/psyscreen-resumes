import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'
import { Document } from '@/domain/enterprise/entities/document'

import { TextExtractor } from '../extraction/text-extractor'
import { DocumentsRepository } from '../repositories/documents-repository'
import { Uploader } from '../storage/uploader'
import { InvalidDocumentTypeError } from './errors/invalid-document-type'

interface ProcessDocumentRequest {
  fileId: string
  originalName: string
  mimeType: string
}

type ProcessDocumentResponse = Either<
  InvalidDocumentTypeError,
  {
    document: Document
  }
>

@Injectable()
export class ProcessDocument {
  constructor(
    private readonly documentsRepository: DocumentsRepository,
    private readonly uploader: Uploader,
    private readonly textExtractor: TextExtractor
  ) {}

  async execute({
    fileId,
    originalName,
    mimeType,
  }: ProcessDocumentRequest): Promise<ProcessDocumentResponse> {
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
