import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'

import { InvalidDocumentTypeError } from '@/domain/application/use-cases/errors/invalid-document-type'
import { GeneratePresignedUrl } from '@/domain/application/use-cases/generate-presigned-url'

interface GenerateSignedUrlCommand {
  fileName: string
  mimeType: string
  fileSize?: number
  userId: string
}

type GenerateSignedUrlResponse = {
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

type GenerateSignedUrlErrorResponse = {
  success: false
  error: {
    code: 'INVALID_DOCUMENT_TYPE' | 'UNEXPECTED_ERROR'
    message: string
  }
}

export type GenerateSignedUrlCommandHandlerResponse =
  | GenerateSignedUrlResponse
  | GenerateSignedUrlErrorResponse

@Controller()
export class GenerateSignedUrlCommandHandler {
  constructor(private readonly generatePresignedUrl: GeneratePresignedUrl) {}

  @MessagePattern('documents.command.generate_signed_url')
  async handle(
    @Payload() command: GenerateSignedUrlCommand
  ): Promise<GenerateSignedUrlCommandHandlerResponse> {
    const { fileName, mimeType, fileSize, userId } = command

    const result = await this.generatePresignedUrl.execute({
      fileName,
      mimeType,
      fileSize,
      userId,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: GenerateSignedUrlErrorResponse['error']['code']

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
