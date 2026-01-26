import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'

import { Uploader } from '../storage/uploader'
import { InvalidDocumentTypeError } from './errors/invalid-document-type'

interface GeneratePresignedUrlRequest {
  fileName: string
  mimeType: string
  fileSize?: number
  userId: string
}

type GeneratePresignedUrlResponse = Either<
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
export class GeneratePresignedUrl {
  constructor(private readonly uploader: Uploader) {}

  async execute({
    fileName,
    mimeType,
    fileSize,
    userId,
  }: GeneratePresignedUrlRequest): Promise<GeneratePresignedUrlResponse> {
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
      fileSize,
      userId,
    })

    return right({
      fileId: result.fileId,
      uploadUrl: result.uploadUrl,
      expiresIn: result.expiresIn,
      method: result.method,
      headers: result.headers,
    })
  }
}
