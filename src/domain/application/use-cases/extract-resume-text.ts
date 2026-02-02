import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'
import { Resume } from '@/domain/enterprise/entities/resume'

import { TextExtractor } from '../extraction/text-extractor'
import { ResumesRepository } from '../repositories/resumes-repository'
import { Uploader } from '../storage/uploader'
import { InvalidDocumentTypeError } from './errors/invalid-document-type'

interface ExtractResumeTextRequest {
  filePath: string
}

type ExtractResumeTextResponse = Either<
  InvalidDocumentTypeError,
  {
    resume: Resume
  }
>

@Injectable()
export class ExtractResumeText {
  constructor(
    private readonly resumesRepository: ResumesRepository,
    private readonly uploader: Uploader,
    private readonly textExtractor: TextExtractor
  ) {}

  async execute({
    filePath,
  }: ExtractResumeTextRequest): Promise<ExtractResumeTextResponse> {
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

    const extractedText = await this.textExtractor.extractFromUrl(publicUrl)

    const resume = Resume.create({
      originalName,
      url: filePath,
      extractedText,
    })

    await this.resumesRepository.create(resume)

    return right({
      resume,
    })
  }
}
