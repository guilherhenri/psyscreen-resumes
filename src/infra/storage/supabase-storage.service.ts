import { Injectable } from '@nestjs/common'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

import {
  type PresignedUrlParams,
  type PresignedUrlResponse,
  Uploader,
  type UploadParams,
} from '@/domain/application/storage/uploader'

import { EnvService } from '../env/env.service'

export const EXPIRES_IN_TWO_HOURS = 2 * 60 * 60

@Injectable()
export class SupabaseStorageService extends Uploader {
  private readonly supabase: SupabaseClient
  private readonly bucketName: string

  constructor(private readonly envService: EnvService) {
    super()

    const supabaseUrl = this.envService.get('SUPABASE_URL')
    const supabaseServiceRoleKey = this.envService.get(
      'SUPABASE_SERVICE_ROLE_KEY'
    )
    this.bucketName = this.envService.get('SUPABASE_BUCKET_NAME')

    this.supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  }

  async upload(params: UploadParams): Promise<{ url: string }> {
    const { fileName, fileType, body } = params

    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .upload(fileName, body, {
        contentType: fileType,
        upsert: false,
      })

    if (error) {
      throw new Error(`Failed to upload file: ${error.message}`)
    }

    const { data: publicUrlData } = this.supabase.storage
      .from(this.bucketName)
      .getPublicUrl(data.path)

    return { url: publicUrlData.publicUrl }
  }

  async generatePresignedUrl(
    params: PresignedUrlParams
  ): Promise<PresignedUrlResponse> {
    const { fileName, fileType, userId } = params

    const fileId = crypto.randomUUID()
    const filePath = `${userId}/${fileId}-${fileName}`

    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .createSignedUploadUrl(filePath)

    if (error) {
      throw new Error(`Failed to generate presigned URL: ${error.message}`)
    }

    return {
      fileId,
      uploadUrl: data.signedUrl,
      expiresIn: EXPIRES_IN_TWO_HOURS,
      method: 'PUT',
      headers: {
        'Content-Type': fileType,
      },
    }
  }

  async confirmUpload(filePath: string): Promise<void> {
    const { data, error } = await this.supabase.storage
      .from(this.bucketName)
      .exists(filePath)

    if (error || !data) {
      throw new Error('File not found in storage')
    }
  }

  async getPublicUrl(filePath: string): Promise<string> {
    const { data } = this.supabase.storage
      .from(this.bucketName)
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  async deleteFiles(filePaths: string[]): Promise<void> {
    const { error } = await this.supabase.storage
      .from(this.bucketName)
      .remove(filePaths)

    if (error) {
      throw new Error(`Failed to delete files: ${error.message}`)
    }
  }
}
