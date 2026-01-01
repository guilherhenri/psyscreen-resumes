export abstract class TextExtractor {
  abstract extract(buffer: Buffer, fileType: string): Promise<string>
}
