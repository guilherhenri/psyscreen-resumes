import { Module } from '@nestjs/common'

import { ConfirmResumeUpload } from '@/domain/application/use-cases/confirm-resume-upload'
import { ConfirmUpload } from '@/domain/application/use-cases/confirm-upload'
import { ExtractDocumentText } from '@/domain/application/use-cases/extract-document-text'
import { ExtractResumeText } from '@/domain/application/use-cases/extract-resume-text'
import { GeneratePresignedUrl } from '@/domain/application/use-cases/generate-presigned-url'
import { GenerateResumePresignedUrl } from '@/domain/application/use-cases/generate-resume-presigned-url'

import { DatabaseModule } from '../database/database.module'
import { ExtractionModule } from '../extraction/extraction.module'
import { StorageModule } from '../storage/storage.module'
import { ConfirmResumeUploadCommandHandler } from './confirm-resume-upload-command.handler'
import { ConfirmUploadCommandHandler } from './confirm-upload-command.handler'
import { DocumentUploadedEventHandler } from './document-uploaded-event.handler'
import { GenerateResumeSignedUrlCommandHandler } from './generate-resume-signed-url-command.handler'
import { GenerateSignedUrlCommandHandler } from './generate-signed-url-command.handler'
import { ResumeUploadedEventHandler } from './resume-uploaded-event.handler'

@Module({
  imports: [ExtractionModule, StorageModule, DatabaseModule],
  controllers: [
    // Original handlers for backward compatibility
    DocumentUploadedEventHandler,
    GenerateSignedUrlCommandHandler,
    ConfirmUploadCommandHandler,
    // New resume handlers
    ResumeUploadedEventHandler,
    GenerateResumeSignedUrlCommandHandler,
    ConfirmResumeUploadCommandHandler,
  ],
  providers: [
    // Original use cases
    ExtractDocumentText,
    GeneratePresignedUrl,
    ConfirmUpload,
    // New resume use cases
    ExtractResumeText,
    GenerateResumePresignedUrl,
    ConfirmResumeUpload,
  ],
})
export class HandlersModule {}
