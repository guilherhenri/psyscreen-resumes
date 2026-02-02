import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'

import { ConfirmResumeUpload } from '@/domain/application/use-cases/confirm-resume-upload'
import { UploadNotFoundError } from '@/domain/application/use-cases/errors/upload-not-found'

interface ConfirmResumeUploadCommand {
  filePath: string
}

type ConfirmResumeUploadResponse = {
  success: true
  data: null
}

type ConfirmResumeUploadErrorResponse = {
  success: false
  error: {
    code: 'UPLOAD_NOT_FOUND' | 'UNEXPECTED_ERROR'
    message: string
  }
}

export type ConfirmResumeUploadCommandHandlerResponse =
  | ConfirmResumeUploadResponse
  | ConfirmResumeUploadErrorResponse

@Controller()
export class ConfirmResumeUploadCommandHandler {
  private readonly confirmResumeUpload: ConfirmResumeUpload

  constructor(confirmResumeUpload: ConfirmResumeUpload) {
    this.confirmResumeUpload = confirmResumeUpload
  }

  @MessagePattern('documents.command.confirm_upload')
  async handle(
    @Payload() command: ConfirmResumeUploadCommand
  ): Promise<ConfirmResumeUploadCommandHandlerResponse> {
    const { filePath } = command

    const result = await this.confirmResumeUpload.execute({
      filePath,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: ConfirmResumeUploadErrorResponse['error']['code']

      switch (domainError.constructor) {
        case UploadNotFoundError:
          code = 'UPLOAD_NOT_FOUND'
          break
        default:
          code = 'UNEXPECTED_ERROR'
      }

      return {
        success: false,
        error: {
          code,
          message: domainError.message,
        },
      }
    }

    return {
      success: true,
      data: null,
    }
  }
}
