import { Module } from '@nestjs/common'

import { ConfirmUpload } from '@/domain/application/use-cases/confirm-upload'
import { ExtractDocumentText } from '@/domain/application/use-cases/extract-document-text'
import { GeneratePresignedUrl } from '@/domain/application/use-cases/generate-presigned-url'

import { DatabaseModule } from '../database/database.module'
import { ExtractionModule } from '../extraction/extraction.module'
import { StorageModule } from '../storage/storage.module'
import { ConfirmUploadCommandHandler } from './confirm-upload-command.handler'
import { DocumentUploadedEventHandler } from './document-uploaded-event.handler'
import { GenerateSignedUrlCommandHandler } from './generate-signed-url-command.handler'

@Module({
  imports: [ExtractionModule, StorageModule, DatabaseModule],
  controllers: [
    DocumentUploadedEventHandler,
    GenerateSignedUrlCommandHandler,
    ConfirmUploadCommandHandler,
  ],
  providers: [ExtractDocumentText, GeneratePresignedUrl, ConfirmUpload],
})
export class HandlersModule {}
