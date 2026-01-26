import { randomUUID } from 'node:crypto'

import type {
  PresignedUrlParams,
  PresignedUrlResponse,
  Uploader,
  UploadParams,
} from '@/domain/application/storage/uploader'

interface Upload {
  fileName: string
  url: string
}

interface PresignedUpload {
  fileId: string
  fileName: string
  userId: string
  uploadUrl: string
  confirmed: boolean
}

export class FakeUploader implements Uploader {
  public uploads: Array<Upload> = []
  public presignedUploads: Array<PresignedUpload> = []

  async upload({ fileName }: UploadParams): Promise<{ url: string }> {
    const url = randomUUID()

    this.uploads.push({
      fileName,
      url,
    })

    return { url }
  }

  async generatePresignedUrl({
    fileName,
    fileType,
    userId,
  }: PresignedUrlParams): Promise<PresignedUrlResponse> {
    const fileId = randomUUID()
    const uploadUrl = `https://fake-storage.example.com/upload/${fileId}`

    this.presignedUploads.push({
      fileId,
      fileName,
      userId,
      uploadUrl,
      confirmed: false,
    })

    return {
      fileId,
      uploadUrl,
      expiresIn: 900,
      method: 'PUT',
      headers: {
        'Content-Type': fileType,
      },
    }
  }

  async confirmUpload(fileId: string): Promise<void> {
    const presignedUpload = this.presignedUploads.find(
      (upload) => upload.fileId === fileId
    )

    if (!presignedUpload) {
      throw new Error('Upload not found')
    }

    presignedUpload.confirmed = true
  }

  async getPublicUrl(fileId: string): Promise<string> {
    const presignedUpload = this.presignedUploads.find(
      (upload) => upload.fileId === fileId
    )

    if (!presignedUpload) {
      throw new Error('Upload not found')
    }

    return `https://fake-storage.example.com/public/${fileId}`
  }
}
