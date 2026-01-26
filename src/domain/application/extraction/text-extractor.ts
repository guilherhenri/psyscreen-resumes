export abstract class TextExtractor {
  abstract extract(buffer: Buffer, fileType: string): Promise<string>
  abstract extractFromUrl(url: string, fileType: string): Promise<string>
}
