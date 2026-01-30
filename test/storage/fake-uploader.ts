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

  async confirmUpload(filePath: string): Promise<void> {
    const pathParts = filePath.split('/')
    const fileName = pathParts[pathParts.length - 1]
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
    const match = fileName.match(uuidPattern)

    if (!match) {
      throw new Error('Invalid file path format')
    }

    const fileId = match[0]
    const presignedUpload = this.presignedUploads.find(
      (upload) => upload.fileId === fileId
    )

    if (!presignedUpload) {
      throw new Error('Upload not found')
    }

    presignedUpload.confirmed = true
  }

  async getPublicUrl(filePath: string): Promise<string> {
    const pathParts = filePath.split('/')
    const fileName = pathParts[pathParts.length - 1]
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
    const match = fileName.match(uuidPattern)

    if (!match) {
      throw new Error('Invalid file path format')
    }

    const fileId = match[0]
    const presignedUpload = this.presignedUploads.find(
      (upload) => upload.fileId === fileId
    )

    if (!presignedUpload) {
      throw new Error('Upload not found')
    }

    return `https://fake-storage.example.com/public/${filePath}`
  }
}
