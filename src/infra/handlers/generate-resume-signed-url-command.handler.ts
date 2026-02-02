import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import {
  GenerateResumeSignedUrlCodes,
  GenerateResumeSignedUrlCommand,
  GenerateResumeSignedUrlResult,
  GlobalErrorCodes,
  ResumeTopics,
} from '@psyscreen/contracts'

import { InvalidResumeTypeError } from '@/domain/application/use-cases/errors/invalid-resume-type'
import { GenerateResumePresignedUrl } from '@/domain/application/use-cases/generate-resume-presigned-url'

@Controller()
export class GenerateResumeSignedUrlCommandHandler {
  constructor(
    private readonly generateResumePresignedUrl: GenerateResumePresignedUrl
  ) {}

  @MessagePattern(ResumeTopics.GENERATE_SIGNED_URL)
  async handle(
    @Payload() command: GenerateResumeSignedUrlCommand
  ): Promise<GenerateResumeSignedUrlResult> {
    const { fileName, mimeType, userId } = command

    const result = await this.generateResumePresignedUrl.execute({
      fileName,
      mimeType,
      userId,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: GenerateResumeSignedUrlCodes | GlobalErrorCodes.UNEXPECTED_ERROR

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
