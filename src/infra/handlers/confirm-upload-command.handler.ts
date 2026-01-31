import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'

import { ConfirmUpload } from '@/domain/application/use-cases/confirm-upload'
import { UploadNotFoundError } from '@/domain/application/use-cases/errors/upload-not-found'

interface ConfirmUploadCommand {
  filePath: string
}

type ConfirmUploadResponse = {
  success: true
  data: null
}

type ConfirmUploadErrorResponse = {
  success: false
  error: {
    code: 'UPLOAD_NOT_FOUND' | 'UNEXPECTED_ERROR'
    message: string
  }
}

export type ConfirmUploadCommandHandlerResponse =
  | ConfirmUploadResponse
  | ConfirmUploadErrorResponse

@Controller()
export class ConfirmUploadCommandHandler {
  constructor(private readonly confirmUpload: ConfirmUpload) {}

  @MessagePattern('documents.command.confirm_upload')
  async handle(
    @Payload() command: ConfirmUploadCommand
  ): Promise<ConfirmUploadCommandHandlerResponse> {
    const { filePath } = command

    const result = await this.confirmUpload.execute({
      filePath,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: ConfirmUploadErrorResponse['error']['code']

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
