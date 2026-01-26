import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'
import { Document } from '@/domain/enterprise/entities/document'

import { TextExtractor } from '../extraction/text-extractor'
import { DocumentsRepository } from '../repositories/documents-repository'
import { Uploader } from '../storage/uploader'
import { InvalidDocumentTypeError } from './errors/invalid-document-type'

interface ProcessDocumentRequest {
  fileName: string
  fileType: string
  body: Buffer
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
    fileName,
    fileType,
    body,
  }: ProcessDocumentRequest): Promise<ProcessDocumentResponse> {
    if (
      !/^(application\/pdf)$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(
        fileType
      )
    ) {
      return left(new InvalidDocumentTypeError(fileType))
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

    return right({ document })
  }
}
