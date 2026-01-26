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

export interface ConfirmUploadParams {
  fileId: string
  originalName: string
  mimeType: string
  size: number
  userId: string
}

export abstract class Uploader {
  abstract upload(params: UploadParams): Promise<{ url: string }>
  abstract generatePresignedUrl(
    params: PresignedUrlParams
  ): Promise<PresignedUrlResponse>
  abstract confirmUpload(params: ConfirmUploadParams): Promise<void>
}
