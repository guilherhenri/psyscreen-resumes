import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'

import { AuthenticateSessionUseCase } from '@/domain/application/use-cases/authenticate-session'
import { InvalidCredentialsError } from '@/domain/application/use-cases/errors/invalid-credentials'
import { ProcessDocuments } from '@/domain/application/use-cases/process-documents'

declare class LoginUserCommand {
  files: Express.Multer.File
}

@Controller()
export class LoginUserCommandHandler {
  constructor(private readonly processDocuments: ProcessDocuments) {}

  @MessagePattern(AuthTopics.LOGIN_USER)
  async handle(
    @Payload() command: LoginUserCommand
  ): Promise<AuthenticateUserResponse> {
    const result = await this.processDocuments.execute({
      documents: command.files.map((file) => ({
        fileName: file.name,
        body: file.arrayBuffer(),
        fileType: file.type,
      })),
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: AuthenticateSessionErrorCode
      const message = domainError.message

      switch (domainError.constructor) {
        case InvalidCredentialsError:
          code = AuthenticateSessionCodes.INVALID_CREDENTIALS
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

    const { accessToken, refreshToken } = result.value

    return {
      success: true,
      data: { accessToken, refreshToken },
    }
  }
}
