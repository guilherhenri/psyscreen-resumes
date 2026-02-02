import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'

import { Uploader } from '../storage/uploader'
import { InvalidDocumentTypeError } from './errors/invalid-document-type'

interface GenerateResumePresignedUrlRequest {
  fileName: string
  mimeType: string
  userId: string
}

type GenerateResumePresignedUrlResponse = Either<
  InvalidDocumentTypeError,
  {
    fileId: string
    uploadUrl: string
    expiresIn: number
    method: 'PUT'
    headers: {
      'Content-Type': string
    }
  }
>

@Injectable()
export class GenerateResumePresignedUrl {
  constructor(private readonly uploader: Uploader) {}

  async execute({
    fileName,
    mimeType,
    userId,
  }: GenerateResumePresignedUrlRequest): Promise<GenerateResumePresignedUrlResponse> {
    if (
      !/^(application\/pdf)$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(
        mimeType
      )
    ) {
      return left(new InvalidDocumentTypeError(mimeType))
    }

    const result = await this.uploader.generatePresignedUrl({
      fileName,
      fileType: mimeType,
      userId,
    })

    return right({
      fileId: result.fileId,
      uploadUrl: result.uploadUrl,
      expiresIn: result.expiresIn,
      method: result.method as 'PUT',
      headers: result.headers as { 'Content-Type': string },
    })
  }
}
