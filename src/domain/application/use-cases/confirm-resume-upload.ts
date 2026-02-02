import { Injectable } from '@nestjs/common'

import { type Either, left, right } from '@/core/either'

import { Uploader } from '../storage/uploader'
import { UploadNotFoundError } from './errors/upload-not-found'

interface ConfirmResumeUploadRequest {
  filePath: string
}

type ConfirmResumeUploadResponse = Either<UploadNotFoundError, null>

@Injectable()
export class ConfirmResumeUpload {
  constructor(private readonly uploader: Uploader) {}

  async execute({
    filePath,
  }: ConfirmResumeUploadRequest): Promise<ConfirmResumeUploadResponse> {
    try {
      await this.uploader.confirmUpload(filePath)
      return right(null)
    } catch (error) {
      return left(new UploadNotFoundError((error as Error).message))
    }
  }
}
