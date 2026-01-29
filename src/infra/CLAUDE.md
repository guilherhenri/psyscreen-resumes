# Infraestrutura - Padrões e Convenções

## 📁 Estrutura de Módulos

### 🏗️ Padrão de Inversão de Dependência

Todos os módulos de infraestrutura seguem o padrão de **Inversão de Dependência**:

```typescript
@Module({
  imports: [DependênciasExternas],
  providers: [
    {
      provide: InterfaceAbstrata, // Ex: Uploader
      useClass: ImplementaçãoConcreta, // Ex: SupabaseStorageService
    },
  ],
  exports: [InterfaceAbstrata],
})
export class StorageModule {}
```

#### ✅ **Regras Obrigatórias**

1. **Sempre injetar interfaces abstratas**, nunca classes concretas
2. **Exportar apenas interfaces**, não implementações
3. **Usar `provide: Interface, useClass: Implementação`**
4. **Importar módulos de dependência** (ex: `EnvModule`)

### 🌍 EnvService - Padrão Centralizado

O `EnvService` é o **único ponto de acesso** às variáveis de ambiente:

```typescript
// ✅ CORRETO - Uso direto do EnvService
constructor(private readonly envService: EnvService) {
  const url = this.envService.get('SUPABASE_URL')
  const key = this.envService.get('SUPABASE_SERVICE_ROLE_KEY')
}

// ❌ ERRADO - ConfigService direto
constructor(private readonly configService: ConfigService<Env>) {
  const url = this.configService.get('SUPABASE_URL')
}
```

#### 🔄 **Fluxo de Adição de Variáveis**

1. **Adicionar ao schema** em `src/infra/env/env.ts`
2. **Adicionar ao `.env.example`** (documentação)
3. **Usar via `envService.get('VAR_NAME')`**
4. **Tipagem automática** via `Env` type

### 📦 Estrutura de Pastas

```
src/infra/
├── database/          # TypeORM e configurações de DB
├── env/              # Variáveis de ambiente e validação
├── extraction/       # Implementações concretas de extração
├── handlers/         # Kafka handlers e consumers
├── storage/          # Implementações de storage
└── http/             # Controllers HTTP (se necessário)
```

### 🎯 Padrões por Tipo de Componente

#### **Storage Modules**

- Interface: `Uploader` (domain layer)
- Implementação: `SupabaseStorageService`
- Módulo: `StorageModule`
- Dependência: `EnvModule`

#### **Extraction Modules**

- Interface: `TextExtractor` (domain layer)
- Implementação: `OfficeTextExtractorService`
- Módulo: `ExtractionModule`
- Dependência: Nenhuma (puro)

#### **Database Modules**

- Interface: `DocumentsRepository` (domain layer)
- Implementação: `TypeOrmDocumentsRepository`
- Módulo: `DatabaseModule`
- Dependência: `EnvModule`

### 🔧 Configuração de Serviços

#### **Padrão Constructor**

```typescript
@Injectable()
export class SupabaseStorageService extends Uploader {
  constructor(private readonly envService: EnvService) {
    super()
    // Configuração inicial
    this.client = createClient(
      this.envService.get('SUPABASE_URL'),
      this.envService.get('SUPABASE_SERVICE_ROLE_KEY')
    )
  }
}
```

#### **Validação de Ambiente**

- Schema Zod em `env.ts` garante tipos
- Erros em startup se variáveis faltam
- Defaults para valores opcionais

### 📋 Checklist de Novos Módulos

- [ ] Interface abstrata no domain layer
- [ ] Implementação concreta extends/implements interface
- [ ] Module com inversão de dependência
- [ ] Export apenas da interface
- [ ] Import de dependências necessárias
- [ ] Uso do `EnvService` para variáveis de ambiente
- [ ] Testes com implementações fake

### 🚫 **NÃO FAZER**

- ❌ Injetar classes concretas em outros módulos
- ❌ Exportar implementações concretas
- ❌ Usar `ConfigService` diretamente
- ❌ Esquecer de adicionar variáveis ao `.env.example`
- ❌ Criar módulos sem interface abstrata

### ✅ **FAZER SEMPRE**

- ✅ Seguir padrão de inversão de dependência
- ✅ Usar `EnvService` para ambiente
- ✅ Documentar novas variáveis no `.env.example`
- ✅ Exportar apenas interfaces
- ✅ Manter implementações desacopladas

## 🚀 **Bootstrap e AppModule**

### **AppModule - Módulo Raiz**

- **Importar apenas `HandlersModule`**
- **ConfigModule global** com validação
- **Delegar dependências** para módulos especializados

### **Main.ts - Bootstrap**

- **KafkaOptions tipado** e configurável
- **Variáveis de ambiente** com defaults `??`
- **Sem console logs** no bootstrap

_Ver `BOOTSTRAP.md` para detalhes completos de configuração._

---

## 🔄 Exemplo Prático Completo

### 1. Domain Layer (Interface)

```typescript
// src/domain/application/storage/uploader.ts
export abstract class Uploader {
  abstract upload(params: UploadParams): Promise<{ url: string }>
  abstract generatePresignedUrl(
    params: PresignedUrlParams
  ): Promise<PresignedUrlResponse>
}
```

### 2. Infra Layer (Implementação)

```typescript
// src/infra/storage/supabase-storage.service.ts
@Injectable()
export class SupabaseStorageService extends Uploader {
  constructor(private readonly envService: EnvService) {
    super()
  }

  async upload(params: UploadParams): Promise<{ url: string }> {
    // Implementação usando envService
  }
}
```

### 3. Module (Inversão)

```typescript
// src/infra/storage/storage.module.ts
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

### 4. AppModule (Bootstrap)

```typescript
// src/infra/app.module.ts
@Module({
  imports: [
    ConfigModule.forRoot({
      validate: (env) => envSchema.parse(env),
      isGlobal: true,
    }),
    HandlersModule, // Apenas handlers module!
  ],
})
export class AppModule {}
```

### 5. Uso em Use Cases

```typescript
// src/domain/application/use-cases/generate-presigned-url.ts
@Injectable()
export class GeneratePresignedUrl {
  constructor(
    private readonly uploader: Uploader // Interface abstrata
  ) {}
}
```
