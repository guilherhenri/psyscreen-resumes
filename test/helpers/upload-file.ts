import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { Injectable } from '@nestjs/common'

import type { PresignedUrlResponse } from '@/domain/application/storage/uploader'
import { SupabaseStorageService } from '@/infra/storage/supabase-storage.service'

interface UploadedFile {
  fileId: string
  fileName: string
  filePath: string
  userId: string
}

@Injectable()
export class UploadFile {
  private uploadedFiles: Array<UploadedFile> = []

  constructor(private readonly supabaseStorage: SupabaseStorageService) {}

  async uploadTestFile(params: {
    fileName?: string
    fileType?: string
    userId?: string
    localFilePath?: string
  }): Promise<PresignedUrlResponse> {
    const {
      fileName = 'test-document.pdf',
      fileType = 'application/pdf',
      userId = 'test-user',
      localFilePath = 'test/integration/cv.pdf',
    } = params

    const presignedResult = await this.supabaseStorage.generatePresignedUrl({
      fileName,
      fileType,
      userId,
    })

    const absolutePath = join(process.cwd(), localFilePath)
    const fileBuffer = await readFile(absolutePath)

    const response = await fetch(presignedResult.uploadUrl, {
      method: presignedResult.method,
      headers: presignedResult.headers,
      body: fileBuffer,
    })

    if (!response.ok) {
      throw new Error(`Failed to upload file: ${response.statusText}`)
    }

    const filePath = `${userId}/${presignedResult.fileId}-${fileName}`
    await this.supabaseStorage.confirmUpload(filePath)

    this.uploadedFiles.push({
      fileId: presignedResult.fileId,
      fileName,
      filePath,
      userId,
    })

    return presignedResult
  }

  async cleanup(): Promise<void> {
    if (this.uploadedFiles.length === 0) {
      return
    }

    const filePaths = this.uploadedFiles.map((file) => file.filePath)

    try {
      await this.supabaseStorage.deleteFiles(filePaths)
    } catch (error) {
      console.warn('Failed to cleanup test files from Supabase:', error)
    }

    this.uploadedFiles = []
  }

  getUploadedFiles(): Array<UploadedFile> {
    return [...this.uploadedFiles]
  }
}
