export interface UploadParams {
  fileName: string
  fileType: string
  body: Buffer
}

export interface PresignedUrlParams {
  fileName: string
  fileType: string
  fileSize?: number
  userId: string
}

export interface PresignedUrlResponse {
  fileId: string
  uploadUrl: string
  expiresIn: number
  method: 'PUT'
  headers: {
    'Content-Type': string
  }
}

export abstract class Uploader {
  abstract upload(params: UploadParams): Promise<{ url: string }>
  abstract generatePresignedUrl(
    params: PresignedUrlParams
  ): Promise<PresignedUrlResponse>
  abstract confirmUpload(filePath: string): Promise<void>
  abstract getPublicUrl(filePath: string): Promise<string>
}
