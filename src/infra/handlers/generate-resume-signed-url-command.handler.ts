import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'

import { InvalidDocumentTypeError } from '@/domain/application/use-cases/errors/invalid-document-type'
import { GenerateResumePresignedUrl } from '@/domain/application/use-cases/generate-resume-presigned-url'

interface GenerateResumeSignedUrlCommand {
  fileName: string
  mimeType: string
  userId: string
}

type GenerateResumeSignedUrlResponse = {
  success: true
  data: {
    fileId: string
    uploadUrl: string
    expiresIn: number
    method: 'PUT'
    headers: {
      'Content-Type': string
    }
  }
}

type GenerateResumeSignedUrlErrorResponse = {
  success: false
  error: {
    code: 'INVALID_DOCUMENT_TYPE' | 'UNEXPECTED_ERROR'
    message: string
  }
}

export type GenerateResumeSignedUrlCommandHandlerResponse =
  | GenerateResumeSignedUrlResponse
  | GenerateResumeSignedUrlErrorResponse

@Controller()
export class GenerateResumeSignedUrlCommandHandler {
  constructor(
    private readonly generateResumePresignedUrl: GenerateResumePresignedUrl
  ) {}

  @MessagePattern('documents.command.generate_signed_url')
  async handle(
    @Payload() command: GenerateResumeSignedUrlCommand
  ): Promise<GenerateResumeSignedUrlCommandHandlerResponse> {
    const { fileName, mimeType, userId } = command

    const result = await this.generateResumePresignedUrl.execute({
      fileName,
      mimeType,
      userId,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: GenerateResumeSignedUrlErrorResponse['error']['code']

      switch (domainError.constructor) {
        case InvalidDocumentTypeError:
          code = 'INVALID_DOCUMENT_TYPE'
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
      data: result.value,
    }
  }
}
