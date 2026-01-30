# Documents Service Feature Specification

## 🎯 **Feature Overview**

### **Objetivo**

Implementar um microsserviço de processamento de documentos que permite upload direto para storage (Supabase) via presigned URLs, extração automática de texto e armazenamento estruturado dos metadados.

### **Problema Resolvido**

- **Escalabilidade**: Upload direto sem passar pelo backend
- **Performance**: Redução de carga no cluster durante uploads
- **Segurança**: Controle de acesso via URLs temporárias
- **Processamento Assíncrono**: Extração de texto sem bloqueio

## 🏗️ **Arquitetura da Solução**

### **Componentes Principais**

#### **1. Gateway (Externo)**

- **Responsabilidade**: Validação de metadados e geração de presigned URLs
- **Não faz**: Processamento de negócio ou extração de texto

#### **2. Documents Service (Este Microsserviço)**

- **Responsabilidade**: Geração de URLs, verificação de uploads, extração de texto
- **Focus**: Core business logic e processamento de documentos

#### **3. Storage (Supabase)**

- **Responsabilidade**: Armazenamento de arquivos e fornecimento de URLs
- **Configuração**: Bucket privado com acesso controlado

## 🔄 **Fluxo Completo de Dados**

### **Phase 1: Geração de Presigned URL**

```
Cliente → Gateway → Documents Service → Supabase
```

**Request:**

```json
{
  "fileName": "document.pdf",
  "mimeType": "application/pdf",
  "fileSize": 1048576,
  "userId": "user-123"
}
```

**Response:**

```json
{
  "fileId": "uuid-v4",
  "uploadUrl": "https://supabase-storage/signed-url",
  "expiresIn": 900,
  "method": "PUT",
  "headers": {
    "Content-Type": "application/pdf"
  }
}
```

**Processo Interno:**

1. **Validação**: Tipo de arquivo (PDF, Word)
2. **Geração**: UUID único + path structure
3. **Storage**: Criação de presigned URL (15 min)
4. **Response**: Metadados para upload direto

### **Phase 2: Upload Direto**

```
Cliente → Supabase Storage (PUT com arquivo binário)
```

**Características:**

- **Zero carga** no backend durante upload
- **Upload direto** para storage
- **URL temporária** com expiração automática
- **Headers validados** automaticamente

### **Phase 3: Confirmação de Upload**

```
Cliente → Gateway → Documents Service → Supabase
```

**Request:**

```json
{
  "fileId": "uuid-v4"
}
```

**Processo:**

1. **Verificação**: Arquivo existe no storage
2. **Validação**: Upload completado com sucesso
3. **Response**: Confirmação para cliente

### **Phase 4: Publicação de Evento**

```
Gateway → Kafka: DocumentUploaded (Integration Event)
```

**Event Payload:**

```json
{
  "fileId": "uuid-v4",
  "originalName": "document.pdf",
  "mimeType": "application/pdf"
}
```

**Tipo**: Integration Event (entre serviços)

### **Phase 5: Processamento Assíncrono**

```
Documents Service → ExtractDocumentText → Storage → Database
```

**Trigger:** Consumo do evento `DocumentUploaded`

**Processo:**

1. **Geração**: URL pública do arquivo
2. **Extração**: Texto via URL pública
3. **Criação**: Entidade Document com metadados
4. **Publicação**: `DocumentTextExtractedEvent` (Domain Event)

## 🛠️ **Stack Tecnológico**

### **Backend Framework**

- **NestJS**: Framework principal com suporte a microservices
- **TypeScript**: Type safety e melhor DX

### **Banco de Dados**

- **PostgreSQL**: Armazenamento de metadados e entidades
- **TypeORM**: ORM para mapeamento objeto-relacional
- **Migrations**: Controle de versão do schema

### **Storage**

- **Supabase**: Storage como serviço com PostgreSQL backend
- **Presigned URLs**: Acesso temporário e seguro
- **Bucket Privado**: Controle de acesso total

### **Message Broker**

- **Apache Kafka**: Event-driven communication
- **Redpanda**: Kafka-compatible para testes (TestContainers)
- **Consumer Groups**: Escalabilidade e fault tolerance

### **Text Extraction**

- **office-text-extractor**: Extração de texto de PDF/Word
- **URL-based**: Processamento via URLs públicas
- **Async processing**: Non-blocking text extraction

## 📋 **Especificações Técnicas**

### **Configurações de Storage**

#### **Bucket Configuration**

- **Tipo**: Privado
- **Nome**: `documents` (produção) / `documents-test` (testes)
- **Tamanho máximo**: 5MB por arquivo
- **Retenção**: Configurável via políticas

#### **MIME Types Permitidos**

```typescript
const ALLOWED_MIME_TYPES = [
  'application/pdf', // PDF
  'application/msword', // Word 97-2003
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // Word 2007+
]
```

#### **Presigned URL Settings**

- **Expiry**: 15 minutos (900 segundos)
- **Method**: PUT exclusivo
- **Headers**: Content-Type validado
- **Path Structure**: `{userId}/{fileId}-{originalName}`

### **Validações de Negócio**

#### **Tipos de Arquivo**

- **PDF**: Suporte completo
- **Word**: Legacy (.doc) e Modern (.docx)
- **Rejeição**: Outros formatos com erro específico

#### **Tamanho de Arquivo**

- **Máximo**: 5MB
- **Validação**: Em gateway e backend
- **Erro**: `FileSizeExceededError`

#### **Segurança**

- **URLs temporárias**: 15 min expiry
- **Path isolado**: Por usuário
- **Access control**: Bucket privado

## 🏛️ **Domain Design**

### **Entidades**

#### **Document**

```typescript
interface DocumentProps {
  originalName: string
  url: string
  extractedText: string
  createdAt: Date
}
```

#### **Domain Events**

- **DocumentTextExtractedEvent**: Após extração bem-sucedida
- **Aggregate ID**: Document ID

### **Use Cases**

#### **GeneratePresignedUrl**

- **Input**: `{ fileName, mimeType, fileSize?, userId }`
- **Output**: `{ fileId, uploadUrl, expiresIn, method, headers }`
- **Validação**: Tipo e tamanho de arquivo

#### **ConfirmUpload**

- **Input**: `{ fileId }`
- **Output**: Success/Error
- **Verificação**: Existência no storage

#### **ExtractDocumentText**

- **Input**: `{ fileId, originalName, mimeType }`
- **Output**: `{ document }`
- **Processo**: URL pública → extração → persistência

## 🔧 **Implementação Details**

### **Interface Contracts**

#### **Uploader Interface**

```typescript
abstract class Uploader {
  abstract upload(params: UploadParams): Promise<{ url: string }>
  abstract generatePresignedUrl(
    params: PresignedUrlParams
  ): Promise<PresignedUrlResponse>
  abstract confirmUpload(fileId: string): Promise<void>
  abstract getPublicUrl(fileId: string): Promise<string>
}
```

#### **TextExtractor Interface**

```typescript
abstract class TextExtractor {
  abstract extract(buffer: Buffer, mimeType: string): Promise<string>
  abstract extractFromUrl(url: string, mimeType: string): Promise<string>
}
```

### **Event Patterns**

#### **Integration Events (Gateway)**

- **DocumentUploaded**: Entre serviços
- **Payload mínimo**: fileId, originalName, mimeType

#### **Domain Events (Documents Service)**

- **DocumentTextExtracted**: Dentro do bounded context
- **Rich payload**: Entidade completa

### **Error Handling**

#### **Domain Errors**

- **InvalidDocumentTypeError**: Tipo não suportado
- **UploadNotFoundError**: Arquivo não encontrado
- **FileSizeExceededError**: Tamanho excedido

#### **Integration Errors**

- **StorageServiceError**: Falha no storage
- **TextExtractionError**: Falha na extração
- **DatabaseError**: Falha na persistência

## 🧪 **Testing Strategy**

### **Unit Tests**

- **Use Cases**: Com dependências fake
- **Entidades**: Lógica de domínio pura
- **Validações**: Regras de negócio

### **Integration Tests**

- **Handlers**: Com Kafka real (TestContainers)
- **Database**: PostgreSQL real com schema dedicado
- **Storage**: Supabase real com bucket de teste

### **Test Infrastructure**

- **TestContainers**: Kafka e PostgreSQL
- **Fake Implementations**: Storage e extraction
- **Factories**: Entidades para testes
- **Setup Global**: Schema e bucket dedicados

## 🚀 **Deployment Considerations**

### **Environment Variables**

```bash
# Database
DATABASE_HOST=localhost
DATABASE_USER=documents
DATABASE_PASSWORD=documents123
DATABASE_NAME=documents
DATABASE_PORT=5452

# Kafka
KAFKA_BROKER=localhost:9092

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_BUCKET_NAME=documents
```

### **Health Checks**

- **Database**: Conectividade e schema
- **Kafka**: Broker connectivity
- **Storage**: Supabase service health

### **Monitoring**

- **Metrics**: Upload count, processing time, error rates
- **Logging**: Structured logs com tracing
- **Alerts**: Storage failures, processing errors

## 📊 **Performance Considerations**

### **Upload Performance**

- **Direct to storage**: Sem bottleneck no backend
- **Concurrent uploads**: Limitado apenas pelo storage
- **Bandwidth**: Otimizado via CDN (Supabase)

### **Processing Performance**

- **Async extraction**: Non-blocking
- **Kafka consumer**: Parallel processing
- **Database indexing**: Otimizado para queries

### **Scalability**

- **Horizontal**: Multiple consumer instances
- **Storage**: Supabase auto-scaling
- **Database**: Connection pooling

## 🔒 **Security Considerations**

### **Access Control**

- **Presigned URLs**: Temporárias e específicas
- **Bucket private**: Sem acesso público direto
- **Path isolation**: Por usuário

### **Data Protection**

- **Encryption**: At rest e in transit (Supabase)
- **Audit trail**: Logs de acesso e processamento
- **Retention**: Configurable data lifecycle

## 📈 **Success Metrics**

### **Technical Metrics**

- **Upload success rate**: > 99%
- **Processing time**: < 30s para 50MB
- **System availability**: > 99.9%

### **Business Metrics**

- **Documents processed**: Volume e tendências
- **User adoption**: Taxa de utilização
- **Error reduction**: Comparação com sistema anterior

---

## 📋 **Implementation Status**

### ✅ **Completed**

- [x] Domain entities and events
- [x] Use cases implementation
- [x] Storage interface and Supabase implementation
- [x] Text extraction interface
- [x] Kafka handler for document processing
- [x] Infrastructure patterns and documentation
- [x] Test setup and fake implementations

### 🔄 **In Progress**

- [ ] HTTP endpoints (if needed)
- [ ] Integration test completion
- [ ] Production deployment setup

### ⏳ **Pending**

- [ ] Performance optimization
- [ ] Monitoring and alerting
- [ ] Documentation finalization
- [ ] Production rollout

---

**Esta feature representa uma evolução significativa** na arquitetura de processamento de documentos, proporcionando escalabilidade, performance e segurança mantendo a simplicidade para os usuários finais.
