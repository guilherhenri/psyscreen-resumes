import { Module } from '@nestjs/common'

import { TextExtractor } from '@/domain/application/extraction/text-extractor'

import { OfficeTextExtractor } from './office-text-extractor'

@Module({
  providers: [{ provide: TextExtractor, useClass: OfficeTextExtractor }],
  exports: [TextExtractor],
})
export class ExtractionModule {}
