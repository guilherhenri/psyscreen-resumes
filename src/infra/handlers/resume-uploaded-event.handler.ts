import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import { ResumeTopics, ResumeUploadedEvent } from '@psyscreen/contracts'

import { InvalidResumeTypeError } from '@/domain/application/use-cases/errors/invalid-resume-type'
import { ExtractResumeText } from '@/domain/application/use-cases/extract-resume-text'

@Controller()
export class ResumeUploadedEventHandler {
  constructor(private readonly extractResumeText: ExtractResumeText) {}

  @MessagePattern(ResumeTopics.RESUME_UPLOADED)
  async handle(@Payload() event: ResumeUploadedEvent): Promise<void> {
    const { filePath } = event

    const result = await this.extractResumeText.execute({
      filePath,
    })

    if (result.isLeft()) {
      const domainError = result.value
      const errorName =
        domainError instanceof InvalidResumeTypeError
          ? 'InvalidResumeTypeError'
          : 'UnexpectedError'

      console.warn(
        `ResumeUploadedEventHandler failed (${errorName}): ${domainError.message}`
      )
    }
  }
}
