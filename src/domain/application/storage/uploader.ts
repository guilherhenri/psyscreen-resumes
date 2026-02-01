export interface PresignedUrlParams {
  fileName: string
  fileType: string
  userId: string
}

export interface PresignedUrlResponse {
  fileId: string
  uploadUrl: string
  expiresIn: number
  method: string
  headers: Record<string, string>
}

export abstract class Uploader {
  abstract generatePresignedUrl(
    params: PresignedUrlParams
  ): Promise<PresignedUrlResponse>
  abstract confirmUpload(filePath: string): Promise<void>
  abstract getPublicUrl(filePath: string): Promise<string>
}
