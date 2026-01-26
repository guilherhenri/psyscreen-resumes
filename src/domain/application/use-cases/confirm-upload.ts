import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'

import { Uploader } from '../storage/uploader'
import { UploadNotFoundError } from './errors/upload-not-found'

interface ConfirmUploadRequest {
  fileId: string
}

type ConfirmUploadResponse = Either<UploadNotFoundError, null>

@Injectable()
export class ConfirmUpload {
  constructor(private readonly uploader: Uploader) {}

  async execute({
    fileId,
  }: ConfirmUploadRequest): Promise<ConfirmUploadResponse> {
    try {
      await this.uploader.confirmUpload(fileId)

      return right(null)
    } catch (error) {
      if (error instanceof Error && error.message === 'Upload not found') {
        return left(new UploadNotFoundError(fileId))
      }

      throw error
    }
  }
}
