import { ConfigModule } from '@nestjs/config'
import { Test } from '@nestjs/testing'

import { Uploader } from '@/domain/application/storage/uploader'
import { envSchema } from '@/infra/env/env'
import { StorageModule } from '@/infra/storage/storage.module'

import { EXPIRES_IN_TWO_HOURS } from './supabase-storage.service'

describe('SupabaseStorageService (Integration)', () => {
  let uploader: Uploader

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          validate: (env) => envSchema.parse(env),
          isGlobal: true,
        }),
        StorageModule,
      ],
    }).compile()

    uploader = moduleRef.get<Uploader>(Uploader)
  })

  describe('generatePresignedUrl', () => {
    it('should generate presigned URL for valid file type', async () => {
      const result = await uploader.generatePresignedUrl({
        fileName: 'test-document.pdf',
        fileType: 'application/pdf',
        userId: 'test-user',
      })

      expect(result).toBeDefined()
      expect(result.fileId).toBeTruthy()
      expect(result.uploadUrl).toBeTruthy()
      expect(result.uploadUrl).toContain('https://')
      expect(result.method).toBe('PUT')
      expect(result.expiresIn).toBe(EXPIRES_IN_TWO_HOURS)
      expect(result.headers).toEqual({
        'Content-Type': 'application/pdf',
      })
    })

    it('should generate presigned URL for Word document', async () => {
      const result = await uploader.generatePresignedUrl({
        fileName: 'test-document.docx',
        fileType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        userId: 'test-user',
      })

      expect(result).toBeDefined()
      expect(result.fileId).toBeTruthy()
      expect(result.uploadUrl).toBeTruthy()
      expect(result.method).toBe('PUT')
      expect(result.headers).toEqual({
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
    })

    it('should generate unique file IDs for different requests', async () => {
      const result1 = await uploader.generatePresignedUrl({
        fileName: 'test1.pdf',
        fileType: 'application/pdf',
        userId: 'test-user',
      })

      const result2 = await uploader.generatePresignedUrl({
        fileName: 'test2.pdf',
        fileType: 'application/pdf',
        userId: 'test-user',
      })

      expect(result1.fileId).not.toBe(result2.fileId)
      expect(result1.uploadUrl).not.toBe(result2.uploadUrl)
    })
  })

  describe('confirmUpload', () => {
    it('should throw error when confirming non-existent file', async () => {
      const nonExistentFilePath = 'test-user/non-existent-file-id-document.pdf'

      await expect(uploader.confirmUpload(nonExistentFilePath)).rejects.toThrow(
        'File not found in storage'
      )
    })
  })

  describe('getPublicUrl', () => {
    it('should return public URL for any file path', async () => {
      const filePath = 'test-user/some-file-id-document.pdf'

      const publicUrl = await uploader.getPublicUrl(filePath)

      expect(publicUrl).toBeTruthy()
      expect(publicUrl).toContain('https://')
      expect(publicUrl).toContain(filePath)
    })
  })

  describe('error handling', () => {
    it('should handle invalid file types gracefully', async () => {
      await expect(
        uploader.generatePresignedUrl({
          fileName: 'test-image.jpg',
          fileType: 'image/jpeg',
          userId: 'test-user',
        })
      ).resolves.toBeDefined()
    })

    it('should handle empty file name', async () => {
      const result = await uploader.generatePresignedUrl({
        fileName: '',
        fileType: 'application/pdf',
        userId: 'test-user',
      })

      expect(result).toBeDefined()
      expect(result.fileId).toBeTruthy()
    })

    it('should handle empty user ID', async () => {
      const result = await uploader.generatePresignedUrl({
        fileName: 'test.pdf',
        fileType: 'application/pdf',
        userId: '',
      })

      expect(result).toBeDefined()
      expect(result.fileId).toBeTruthy()
    })
  })
})
