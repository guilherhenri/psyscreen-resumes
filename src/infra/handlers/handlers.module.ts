import { Module } from '@nestjs/common'

import { ExtractDocumentText } from '@/domain/application/use-cases/extract-document-text'
import { GeneratePresignedUrl } from '@/domain/application/use-cases/generate-presigned-url'

import { DatabaseModule } from '../database/database.module'
import { ExtractionModule } from '../extraction/extraction.module'
import { StorageModule } from '../storage/storage.module'
import { DocumentUploadedEventHandler } from './document-uploaded-event.handler'
import { GenerateSignedUrlCommandHandler } from './generate-signed-url-command.handler'

@Module({
  imports: [ExtractionModule, StorageModule, DatabaseModule],
  controllers: [DocumentUploadedEventHandler, GenerateSignedUrlCommandHandler],
  providers: [ExtractDocumentText, GeneratePresignedUrl],
})
export class HandlersModule {}
