import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'

import { Uploader } from '../storage/uploader'
import { UploadNotFoundError } from './errors/upload-not-found'

interface ConfirmUploadRequest {
  filePath: string
}

type ConfirmUploadResponse = Either<UploadNotFoundError, null>

@Injectable()
export class ConfirmUpload {
  constructor(private readonly uploader: Uploader) {}

  async execute({
    filePath,
  }: ConfirmUploadRequest): Promise<ConfirmUploadResponse> {
    try {
      await this.uploader.confirmUpload(filePath)
      return right(null)
    } catch (error) {
      return left(new UploadNotFoundError((error as Error).message))
    }
  }
}
