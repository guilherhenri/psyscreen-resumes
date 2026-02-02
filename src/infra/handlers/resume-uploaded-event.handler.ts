import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'

import { InvalidDocumentTypeError } from '@/domain/application/use-cases/errors/invalid-document-type'
import { ExtractResumeText } from '@/domain/application/use-cases/extract-resume-text'

interface ResumeUploadedEvent {
  filePath: string
}

type ExtractResumeTextResponse = {
  success: true
}

type ExtractResumeTextErrorResponse = {
  success: false
  error: {
    code: 'INVALID_DOCUMENT_TYPE' | 'UNEXPECTED_ERROR'
    message: string
  }
}

export type ResumeUploadedEventHandlerResponse =
  | ExtractResumeTextResponse
  | ExtractResumeTextErrorResponse

@Controller()
export class ResumeUploadedEventHandler {
  constructor(private readonly extractResumeText: ExtractResumeText) {}

  @MessagePattern('document.uploaded')
  async handle(
    @Payload() event: ResumeUploadedEvent
  ): Promise<ResumeUploadedEventHandlerResponse> {
    const { filePath } = event

    const result = await this.extractResumeText.execute({
      filePath,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: ExtractResumeTextErrorResponse['error']['code']
      const message = domainError.message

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
          message,
        },
      }
    }

    return {
      success: true,
    }
  }
}
