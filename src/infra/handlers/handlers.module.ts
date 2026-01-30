import { Module } from '@nestjs/common'

import { ExtractDocumentText } from '@/domain/application/use-cases/extract-document-text'

import { DatabaseModule } from '../database/database.module'
import { ExtractionModule } from '../extraction/extraction.module'
import { StorageModule } from '../storage/storage.module'
import { DocumentUploadedEventHandler } from './document-uploaded-event.handler'

@Module({
  imports: [ExtractionModule, StorageModule, DatabaseModule],
  controllers: [DocumentUploadedEventHandler],
  providers: [ExtractDocumentText],
})
export class HandlersModule {}
