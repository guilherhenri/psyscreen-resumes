import { Module } from '@nestjs/common'

import { ConfirmResumeUpload } from '@/domain/application/use-cases/confirm-resume-upload'
import { ExtractResumeText } from '@/domain/application/use-cases/extract-resume-text'
import { GenerateResumePresignedUrl } from '@/domain/application/use-cases/generate-resume-presigned-url'

import { DatabaseModule } from '../database/database.module'
import { ExtractionModule } from '../extraction/extraction.module'
import { ServicesModule } from '../services/services.module'
import { StorageModule } from '../storage/storage.module'
import { ConfirmResumeUploadCommandHandler } from './confirm-resume-upload-command.handler'
import { GenerateResumeSignedUrlCommandHandler } from './generate-resume-signed-url-command.handler'
import { ResumeUploadedEventHandler } from './resume-uploaded-event.handler'

@Module({
  imports: [ExtractionModule, StorageModule, DatabaseModule, ServicesModule],
  controllers: [
    ResumeUploadedEventHandler,
    GenerateResumeSignedUrlCommandHandler,
    ConfirmResumeUploadCommandHandler,
  ],
  providers: [
    ExtractResumeText,
    GenerateResumePresignedUrl,
    ConfirmResumeUpload,
  ],
})
export class HandlersModule {}
