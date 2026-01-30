import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'

import { InvalidDocumentTypeError } from '@/domain/application/use-cases/errors/invalid-document-type'
import { ExtractDocumentText } from '@/domain/application/use-cases/extract-document-text'

interface DocumentUploadedEvent {
  fileId: string
  originalName: string
  mimeType: string
}

type ExtractDocumentTextResponse = {
  success: true
}

type ExtractDocumentTextErrorResponse = {
  success: false
  error: {
    code: 'INVALID_DOCUMENT_TYPE' | 'UNEXPECTED_ERROR'
    message: string
  }
}

type DocumentUploadedEventHandlerResponse =
  | ExtractDocumentTextResponse
  | ExtractDocumentTextErrorResponse

@Controller()
export class DocumentUploadedEventHandler {
  constructor(private readonly extractDocumentText: ExtractDocumentText) {}

  @MessagePattern('document.uploaded')
  async handle(
    @Payload() event: DocumentUploadedEvent
  ): Promise<DocumentUploadedEventHandlerResponse> {
    const { fileId, originalName, mimeType } = event

    const result = await this.extractDocumentText.execute({
      fileId,
      originalName,
      mimeType,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: ExtractDocumentTextErrorResponse['error']['code']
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
