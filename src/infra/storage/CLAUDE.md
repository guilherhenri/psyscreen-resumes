# Regras - Storage Infrastructure

> Herda de: ../../CLAUDE.md  
> Última atualização: 2026-01-31 | Modo: full-scan

## Visão Geral

Camada de infraestrutura de storage contendo implementações concretas para upload, download e geração de presigned URLs usando Supabase Storage. Esta camada **implementa a interface Uploader** definida na application layer.

## Estrutura Interna

```
src/infra/storage/
├── storage.module.ts           # Módulo NestJS com inversão de dependência
├── supabase-storage.service.ts # Implementação concreta do Uploader
└── supabase-storage.service.integration-spec.ts # Testes de integração
```

## Padrões Específicos

### Organização de Arquivos
- **storage.module.ts**: Configuração do módulo com inversão de dependência
- **supabase-storage.service.ts**: Implementação concreta extends Uploader
- **integration-spec.ts**: Testes de integração com Supabase real

### Naming Conventions
- **Serviço**: SupabaseStorageService
- **Módulo**: StorageModule
- **Arquivos**: kebab-case.ts (supabase-storage.service.ts)

### Imports/Exports
- **Importar interface Uploader** de domain/application
- **Importar EnvService** para configuração
- **Exportar apenas interface Uploader** do módulo

## Padrões Fundamentais

### 1. Module Pattern com Inversão de Dependência

```typescript
@Module({
  imports: [EnvModule],
  providers: [
    {
      provide: Uploader,
      useClass: SupabaseStorageService,
    },
  ],
  exports: [Uploader],
})
export class StorageModule {}
```

### 2. Service Implementation Pattern

```typescript
@Injectable()
export class SupabaseStorageService extends Uploader {
  private readonly client: SupabaseClient

  constructor(
    private readonly envService: EnvService,
    private readonly logger: AppLoggerService,
    private readonly retryService: RetryService
  ) {
    super()
    this.client = createClient(
      this.envService.get('SUPABASE_URL'),
      this.envService.get('SUPABASE_SERVICE_ROLE_KEY')
    )
  }
}
```

### 3. Upload Pattern com Retry

```typescript
async upload(file: Buffer, fileName: string): Promise<{ fileId: string }> {
  const traceId = this.logger.generateTraceId()

  this.logger.info('Upload started', {
    operation: 'upload',
    fileName,
    fileSize: file.length,
    traceId,
  })

  try {
    const result = await this.retryService.execute(
      async () => {
        const { data, error } = await this.client.storage
          .from(this.envService.get('SUPABASE_BUCKET_NAME'))
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false,
          })

        if (error) {
          throw new Error(`Upload failed: ${error.message}`)
        }

        return data
      },
      {
        maxAttempts: 3,
        backoffMultiplier: 2,
        jitter: true,
      }
    )

    this.logger.info('Upload completed', {
      operation: 'upload',
      fileName,
      fileId: result.path,
      traceId,
      success: true,
    })

    return { fileId: result.path }
  } catch (error) {
    this.logger.error('Upload failed', {
      operation: 'upload',
      fileName,
      traceId,
      error: error.message,
    })

    throw new UploadFailedError(fileName, error.message)
  }
}
```

### 4. Presigned URL Pattern

```typescript
async generatePresignedUrl(params: GeneratePresignedUrlParams): Promise<PresignedUrlResponse> {
  const traceId = this.logger.generateTraceId()

  this.logger.info('Generating presigned URL', {
    operation: 'generate-presigned-url',
    fileName: params.fileName,
    fileType: params.fileType,
    expiresIn: params.expiresIn,
    traceId,
  })

  try {
    const { data, error } = await this.client.storage
      .from(this.envService.get('SUPABASE_BUCKET_NAME'))
      .createSignedUrl(params.fileName, params.expiresIn)

    if (error) {
      throw new Error(`Presigned URL generation failed: ${error.message}`)
    }

    this.logger.info('Presigned URL generated', {
      operation: 'generate-presigned-url',
      fileName: params.fileName,
      traceId,
      success: true,
    })

    return {
      presignedUrl: data.signedUrl,
      expiresIn: params.expiresIn,
    }
  } catch (error) {
    this.logger.error('Presigned URL generation failed', {
      operation: 'generate-presigned-url',
      fileName: params.fileName,
      traceId,
      error: error.message,
    })

    throw new PresignedUrlGenerationFailedError(params.fileName, error.message)
  }
}
```

## Regras Estritas

### ✅ SEMPRE nesta camada:
- **Estender Uploader** interface da application layer
- **Usar @Injectable()** no serviço
- **Injetar EnvService** para configuração
- **Implementar retry policies** para operações externas
- **Usar structured logging** com tracing context
- **Tratar erros específicos** do Supabase
- **Implementar health checks** para o storage

### ❌ NUNCA nesta camada:
- **Exportar classe concreta** (apenas interface Uploader)
- **Usar ConfigService** diretamente
- **Esquecer retry policies** para chamadas externas
- **Ignorar logging** em operações críticas
- **Expor credenciais** ou dados sensíveis
- **Criar métodos públicos** além da interface Uploader

## Exemplos Representativos

### Serviço Completo

```typescript
// src/infra/storage/supabase-storage.service.ts
import { Injectable } from '@nestjs/common'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

import { AppLoggerService } from '@/infra/logging/app-logger.service'
import { RetryService } from '@/infra/retry/retry.service'
import { EnvService } from '@/infra/env/env.service'
import { Uploader } from '@/domain/application/storage/uploader'

@Injectable()
export class SupabaseStorageService extends Uploader {
  private readonly client: SupabaseClient

  constructor(
    private readonly envService: EnvService,
    private readonly logger: AppLoggerService,
    private readonly retryService: RetryService
  ) {
    super()
    this.client = createClient(
      this.envService.get('SUPABASE_URL'),
      this.envService.get('SUPABASE_SERVICE_ROLE_KEY')
    )
  }

  async upload(file: Buffer, fileName: string): Promise<{ fileId: string }> {
    const traceId = this.logger.generateTraceId()

    this.logger.info('Upload started', {
      operation: 'upload',
      fileName,
      fileSize: file.length,
      traceId,
    })

    try {
      const result = await this.retryService.execute(
        async () => {
          const { data, error } = await this.client.storage
            .from(this.envService.get('SUPABASE_BUCKET_NAME'))
            .upload(fileName, file, {
              cacheControl: '3600',
              upsert: false,
            })

          if (error) {
            throw new Error(`Upload failed: ${error.message}`)
          }

          return data
        },
        {
          maxAttempts: 3,
          backoffMultiplier: 2,
          jitter: true,
        }
      )

      this.logger.info('Upload completed', {
        operation: 'upload',
        fileName,
        fileId: result.path,
        traceId,
        success: true,
      })

      return { fileId: result.path }
    } catch (error) {
      this.logger.error('Upload failed', {
        operation: 'upload',
        fileName,
        traceId,
        error: error.message,
      })

      throw new UploadFailedError(fileName, error.message)
    }
  }

  async getPublicUrl(fileId: string): Promise<string> {
    const traceId = this.logger.generateTraceId()

    this.logger.info('Getting public URL', {
      operation: 'get-public-url',
      fileId,
      traceId,
    })

    try {
      const { data } = this.client.storage
        .from(this.envService.get('SUPABASE_BUCKET_NAME'))
        .getPublicUrl(fileId)

      this.logger.info('Public URL retrieved', {
        operation: 'get-public-url',
        fileId,
        traceId,
        success: true,
      })

      return data.publicUrl
    } catch (error) {
      this.logger.error('Failed to get public URL', {
        operation: 'get-public-url',
        fileId,
        traceId,
        error: error.message,
      })

      throw new PublicUrlGenerationFailedError(fileId, error.message)
    }
  }

  async generatePresignedUrl(
    params: GeneratePresignedUrlParams
  ): Promise<PresignedUrlResponse> {
    const traceId = this.logger.generateTraceId()

    this.logger.info('Generating presigned URL', {
      operation: 'generate-presigned-url',
      fileName: params.fileName,
      fileType: params.fileType,
      expiresIn: params.expiresIn,
      traceId,
    })

    try {
      const { data, error } = await this.client.storage
        .from(this.envService.get('SUPABASE_BUCKET_NAME'))
        .createSignedUrl(params.fileName, params.expiresIn)

      if (error) {
        throw new Error(`Presigned URL generation failed: ${error.message}`)
      }

      this.logger.info('Presigned URL generated', {
        operation: 'generate-presigned-url',
        fileName: params.fileName,
        traceId,
        success: true,
      })

      return {
        presignedUrl: data.signedUrl,
        expiresIn: params.expiresIn,
      }
    } catch (error) {
      this.logger.error('Presigned URL generation failed', {
        operation: 'generate-presigned-url',
        fileName: params.fileName,
        traceId,
        error: error.message,
      })

      throw new PresignedUrlGenerationFailedError(params.fileName, error.message)
    }
  }
}
```

### Módulo Completo

```typescript
// src/infra/storage/storage.module.ts
import { Module } from '@nestjs/common'

import { EnvModule } from '@/infra/env/env.module'
import { LoggingModule } from '@/infra/logging/logging.module'
import { RetryModule } from '@/infra/retry/retry.module'
import { Uploader } from '@/domain/application/storage/uploader'

import { SupabaseStorageService } from './supabase-storage.service'

@Module({
  imports: [EnvModule, LoggingModule, RetryModule],
  providers: [
    {
      provide: Uploader,
      useClass: SupabaseStorageService,
    },
  ],
  exports: [Uploader],
})
export class StorageModule {}
```

## Testes

### Integration Tests

```typescript
// src/infra/storage/supabase-storage.service.integration-spec.ts
import { Test, TestingModule } from '@nestjs/testing'
import { ConfigModule } from '@nestjs/config'

import { EnvModule } from '@/infra/env/env.module'
import { LoggingModule } from '@/infra/logging/logging.module'
import { RetryModule } from '@/infra/retry/retry.module'

import { SupabaseStorageService } from './supabase-storage.service'

describe('SupabaseStorageService', () => {
  let service: SupabaseStorageService
  let module: TestingModule

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [() => ({
            SUPABASE_URL: process.env.SUPABASE_URL,
            SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
            SUPABASE_BUCKET_NAME: process.env.SUPABASE_BUCKET_NAME || 'documents-test',
          })],
        }),
        EnvModule,
        LoggingModule,
        RetryModule,
      ],
      providers: [SupabaseStorageService],
    }).compile()

    service = module.get<SupabaseStorageService>(SupabaseStorageService)
  })

  it('should upload and generate presigned URL', async () => {
    const fileName = `test-${Date.now()}.txt`
    const fileContent = Buffer.from('Test content')

    // Upload
    const uploadResult = await service.upload(fileContent, fileName)
    expect(uploadResult.fileId).toBe(fileName)

    // Generate presigned URL
    const presignedResult = await service.generatePresignedUrl({
      fileName,
      fileType: 'text/plain',
      expiresIn: 300,
    })

    expect(presignedResult.presignedUrl).toContain(fileName)
    expect(presignedResult.expiresIn).toBe(300)
  })
})
```

## Dependências

- **Internas**: 
  - @/domain/application/storage/Uploader (interface)
  - @/infra/env/EnvService (configuração)
  - @/infra/logging/AppLoggerService (logging)
  - @/infra/retry/RetryService (retry policies)
- **Externas**: 
  - @supabase/supabase-js
  - @nestjs/common

## NUNCA nesta pasta

- **Exportar classe concreta** SupabaseStorageService
- **Usar ConfigService** diretamente
- **Esquecer retry policies** para operações externas
- **Ignorar structured logging** com tracing
- **Expor informações sensíveis** nos logs
- **Criar métodos públicos** além da interface Uploader
