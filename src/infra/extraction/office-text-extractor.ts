import { getTextExtractor } from 'office-text-extractor'

import type { TextExtractor } from '@/domain/application/extraction/text-extractor'

export class OfficeTextExtractor implements TextExtractor {
  async extract(buffer: Buffer, fileType: string): Promise<string> {
    const extractor = getTextExtractor()

    return extractor.extractText({
      input: buffer,
      type: 'buffer',
    })
  }

  async extractFromUrl(url: string, fileType: string): Promise<string> {
    const extractor = getTextExtractor()

    return extractor.extractText({
      input: url,
      type: 'url',
    })
  }
}
