export abstract class TextExtractor {
  abstract extract(buffer: Buffer): Promise<string>
  abstract extractFromUrl(url: string): Promise<string>
}
