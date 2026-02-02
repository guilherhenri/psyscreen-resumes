import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import {
  GenerateResumeSignedUrlCodes,
  GlobalErrorCodes,
  ResumeTopics,
  ResumeUploadedEvent,
} from '@psyscreen/contracts'

import { InvalidResumeTypeError } from '@/domain/application/use-cases/errors/invalid-resume-type'
import { ExtractResumeText } from '@/domain/application/use-cases/extract-resume-text'

@Controller()
export class ResumeUploadedEventHandler {
  constructor(private readonly extractResumeText: ExtractResumeText) {}

  @MessagePattern(ResumeTopics.RESUME_UPLOADED)
  async handle(@Payload() event: ResumeUploadedEvent): Promise<
    | { success: true }
    | {
        success: false
        error: {
          code: GenerateResumeSignedUrlCodes | GlobalErrorCodes.UNEXPECTED_ERROR
          message: string
        }
      }
  > {
    const { filePath } = event

    const result = await this.extractResumeText.execute({
      filePath,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: GenerateResumeSignedUrlCodes | GlobalErrorCodes.UNEXPECTED_ERROR
      const message = domainError.message

      switch (domainError.constructor) {
        case InvalidResumeTypeError:
          code = GenerateResumeSignedUrlCodes.INVALID_RESUME_TYPE
          break
        default:
          code = GlobalErrorCodes.UNEXPECTED_ERROR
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
