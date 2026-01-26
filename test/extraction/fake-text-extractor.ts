import type { TextExtractor } from '@/domain/application/extraction/text-extractor'

export class FakeTextExtractor implements TextExtractor {
  extract(): Promise<string> {
    return new Promise((resolve) => resolve('extracted-text'))
  }

  extractFromUrl(): Promise<string> {
    return new Promise((resolve) => resolve('extracted-text-from-url'))
  }
}
