import { UseCaseError } from '@/core/errors/use-case-error'

export class UploadNotFoundError extends Error implements UseCaseError {
  constructor(fileId: string) {
    super(`Upload with ID ${fileId} not found`)
    this.name = 'UploadNotFoundError'
  }
}
