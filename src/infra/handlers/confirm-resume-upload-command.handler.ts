import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import {
  ConfirmResumeUploadCodes,
  ConfirmResumeUploadCommand,
  ConfirmResumeUploadResult,
  GlobalErrorCodes,
  ResumeTopics,
} from '@psyscreen/contracts'

import { ConfirmResumeUpload } from '@/domain/application/use-cases/confirm-resume-upload'
import { UploadNotFoundError } from '@/domain/application/use-cases/errors/upload-not-found'

@Controller()
export class ConfirmResumeUploadCommandHandler {
  constructor(private readonly confirmResumeUpload: ConfirmResumeUpload) {}

  @MessagePattern(ResumeTopics.CONFIRM_UPLOAD)
  async handle(
    @Payload() command: ConfirmResumeUploadCommand
  ): Promise<ConfirmResumeUploadResult> {
    const { filePath } = command

    const result = await this.confirmResumeUpload.execute({
      filePath,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: ConfirmResumeUploadCodes | GlobalErrorCodes.UNEXPECTED_ERROR

      switch (domainError.constructor) {
        case UploadNotFoundError:
          code = ConfirmResumeUploadCodes.UPLOAD_NOT_FOUND
          break
        default:
          code = GlobalErrorCodes.UNEXPECTED_ERROR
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
