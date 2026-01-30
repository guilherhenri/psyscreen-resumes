# Plano de Implementação - Documents Processing Service

## 1. Entendimento do Requisito

- **Resumo**: Implementar um microsserviço de processamento de documentos com upload direto para storage via presigned URLs, extração automática de texto e armazenamento estruturado de metadados usando arquitetura event-driven com Kafka.
- **Objetivos técnicos**: Escalabilidade via upload direto, processamento assíncrono, segurança via URLs temporárias, DDD com eventos de domínio.
- **Objetivos de negócio**: Reduzir carga no backend durante uploads, processar documentos automaticamente, manter auditoria completa.
- **Requisitos não-funcionais**:
  - Performance: Upload direto sem bottleneck, processamento < 30s
  - Segurança: URLs temporárias de 15min, bucket privado
  - Escalabilidade: Horizontal via Kafka consumers, storage auto-scaling
  - Retenção: Tempo indeterminado (sem política de expiração)
  - Formatos: Apenas PDF e Word (currículos)
  - Processamento: Um arquivo por vez (sem batch)

## 2. Análise do Codebase Atual

- **Arquivos afetados**:
  - `src/domain/enterprise/entities/document.ts`
  - `src/domain/application/use-cases/generate-presigned-url.ts`
  - `src/domain/application/use-cases/confirm-upload.ts`
  - `src/domain/application/use-cases/extract-document-text.ts`
  - `src/infra/storage/supabase-storage.service.ts`
  - `src/infra/handlers/document-uploaded-event.handler.ts`
  - `src/infra/database/repositories/typeorm-documents-repository.ts`
  - `src/infra/database/entities/document.entity.ts`

- **Padrões de arquitetura usados**:
  - DDD com entidades de domínio e eventos
  - Use Cases com Either pattern para error handling
  - Repository pattern com TypeORM
  - Event-driven architecture com Kafka
  - Dependency Injection via NestJS
  - Clean Architecture separação de responsabilidades

- **Dependências identificadas**:
  - NestJS framework completo
  - Supabase para storage
  - TypeORM + PostgreSQL
  - KafkaJS para messaging
  - office-text-extractor para processamento
  - Zod para validação

- **Pontos de risco/acoplamento**:
  - Acoplamento com Supabase (mitigado via interface Uploader)
  - Dependência do office-text-extractor (mitigado via interface TextExtractor)
  - Configuração Kafka hardcoded no main.ts

## 3. Design Proposto

- **Arquitetura da solução**:
  Microsserviço event-driven puro (apenas Kafka). O serviço processa documentos assincronamente sem expor endpoints HTTP. API Gateway é responsável pela comunicação com clientes.

- **Decisões de design e trade-offs**:
  - Use Either pattern em vez de exceptions para error handling
  - Interfaces abstratas para storage e extraction permitem swap de implementações
  - Eventos de domínio para desacoplamento
  - Presigned URLs de 15 minutos para segurança vs usabilidade

- **Diagrama textual**:

  ```
  Gateway → Documents Service → Supabase Storage
    ↓              ↓                    ↓
  Kafka ← Event Handler ← Use Cases → Repositories
                    ↓
              PostgreSQL Database
  ```

- **Padrões a serem aplicados**:
  - Repository pattern (já aplicado)
  - Factory pattern para entidades (já aplicado)
  - Observer pattern via eventos (já aplicado)
  - Strategy pattern para extractors (já aplicado)

## 4. Implementação - Fases Incrementais

### Fase 1: Core Implementation 🔄 QUASE COMPLETA

- [x] Entidades de domínio (Document, DocumentTextExtractedEvent)
- [x] Use Cases (GeneratePresignedUrl, ConfirmUpload, ExtractDocumentText)
- [x] Interfaces de infra (Uploader, TextExtractor, DocumentsRepository)
- [x] Implementações Supabase e TypeORM
- [x] Kafka handler para DocumentUploaded
- [x] Módulos NestJS (Storage, Extraction, Database, Handlers)
- [x] Error handling básico (InvalidDocumentType, UploadNotFound)
- [ ] **Health checks** para produção

**Nota**: File size validation é responsabilidade do Gateway/Frontend

### Fase 2: Testing & Quality

- [ ] Completar testes de integração
- [ ] Adicionar testes E2E com Supabase real
- [ ] Performance testing para uploads concorrentes
- [ ] Load testing do processamento de texto

### Fase 3: Production Readiness

- [ ] Health checks para Database, Kafka, Storage
- [ ] Structured logging com tracing
- [ ] Error handling e retry policies
- [ ] Database otimizações (indexes, pooling)

## 5. Plano de Testes

- **Testes unitários**:
  ✅ Use Cases já testados com mocks
  ✅ Entidades de domínio testadas
  ✅ Validações de negócio cobertas

- **Testes de integração**:
  🔄 Kafka handler com TestContainers (parcialmente implementado)
  🔄 Database com PostgreSQL real (schema dedicado)
  ⏳ Storage com Supabase bucket de teste
  ⏳ Fluxo completo upload → processamento → persistência

- **Testes E2E**:
  ⏳ Upload direto via presigned URL
  ⏳ Processamento assíncrono completo
  ⏳ Error handling e recovery
  ⏳ Performance sob carga

- **Edge cases identificados**:
  - Uploads com MIME types inválidos
  - Arquivos corrompidos ou protegidos
  - Timeout na extração de texto
  - Falha no storage durante upload
  - Kafka downtime durante processamento

- **Como executar**:

  ```bash
  # Unit tests
  pnpm test

  # Integration tests
  pnpm test:integration

  # Coverage
  pnpm test:cov
  ```

## 6. Riscos e Mitigações

### Risco 1: Supabase Service Limits

- **Impacto**: Rate limiting em uploads
- **Mitigação**: Implementar retry com exponential backoff
- **Monitoramento**: Metrics de upload success rate

### Risco 2: Text Extraction Failures

- **Impacto**: Documentos não processados
- **Mitigação**: Dead letter queue para falhas, retry automático
- **Monitoramento**: Alertas para alta taxa de falhas

### Risco 3: Kafka Consumer Lag

- **Impacto**: Processamento atrasado
- **Mitigação**: Horizontal scaling, consumer monitoring
- **Monitoramento**: Consumer lag metrics

### Risco 4: Database Connection Exhaustion

- **Impacto**: Sistema indisponível
- **Mitigação**: Connection pooling, circuit breaker
- **Monitoramento**: Connection pool metrics

### Risco 5: Security Breaches

- **Impacto**: Acesso não autorizado
- **Mitigação**: Presigned URLs curtas, bucket privado, audit logs
- **Monitoramento**: Security event alerts

## 7. Rollback e Contingência

- **Como reverter mudanças**:
  - Database migrations via TypeORM revert
  - Kafka consumer group reset para reprocessar
  - Supabase file cleanup via scripts
  - Docker compose down para rollback completo

- **Checkpoints de git sugeridos**:

  ```bash
  git checkout -b feature/documents-processing
  git add .
  git commit -m 'feat: Implement documents processing core'
  git tag -a v1.0.0 -m 'Documents processing v1.0.0'
  ```

- **Plano B**:
  - Fallback para upload via backend (menos escalável)
  - Processamento síncrono temporário
  - Storage local se Supabase falhar
  - Mock extractor se office-text-extractor falhar

## 8. Perguntas Pendentes para o Desenvolvedor

**Respondidas:**

1. **HTTP Endpoints**: Apenas Kafka (sem endpoints REST)
2. **File Size Limit**: 5MB suficiente para currículos
3. **Batch Processing**: Não necessário (processa um arquivo por vez)
4. **Document Formats**: Apenas PDF e Word
5. **Retention Policy**: Tempo indeterminado (sem expiração)
6. **Multi-tenancy**: Não aplicável
7. **Monitoring**: Não implementado inicialmente
8. **CI/CD**: Implementar após serviço pronto

**Restantes:** 9. **Error Recovery**: Qual política para documentos com falha na extração? 10. **Storage Cleanup**: Precisamos de cleanup para arquivos órfãos?

**Nota**: File size validation é responsabilidade do Gateway/Frontend

## 9. Checklist de Implementação

### Core Features 🔄

- [x] Document entity com domain events
- [x] GeneratePresignedUrl use case
- [x] ConfirmUpload use case
- [x] ExtractDocumentText use case
- [x] Supabase storage implementation
- [x] TypeORM repository
- [x] Kafka event handler (DocumentUploaded)
- [x] Error handling básico (Either pattern)
- [x] Módulos NestJS configurados
- [ ] **Health checks** para produção

**Nota**: Foco apenas em processamento (outros handlers são responsabilidade do Gateway)

### Infrastructure

- [x] Database schema e migrations
- [x] Environment configuration
- [ ] Health checks endpoints
- [ ] Structured logging
- [ ] Error tracking

### Testing

- [x] Unit tests para use cases
- [x] Domain entities tests
- [ ] Integration tests completos
- [ ] E2E tests
- [ ] Performance tests
- [ ] Load testing

### Production

- [ ] Production environment setup
- [ ] CI/CD pipeline (após serviço pronto)
- [ ] Documentation completa
- [ ] Runbook para operações

### Security

- [ ] Security audit
- [ ] Penetration testing
- [ ] Access control review
- [ ] Data encryption verification
- [ ] Compliance checks

### Nota: Monitoring foi removido do escopo inicial

---

## Status Atual

**🎯 Status Atual: 90% Completo**

O microsserviço de processamento de documentos está **quase funcional** com foco exclusivo no processamento assíncrono via Kafka, seguindo as melhores práticas de DDD, Clean Architecture e Event-Driven Design.

**✅ Implementado:**

- Core domain entities e eventos
- Use cases principais (GeneratePresignedUrl, ConfirmUpload, ExtractDocumentText)
- Infraestrutura completa (Supabase, TypeORM, Kafka)
- Módulos NestJS configurados
- Error handling básico com Either pattern
- Testes unitários principais
- Kafka handler para processamento

**⏳ Faltam:**

- Health checks para produção
- Testes de integração completos
- Logging estruturado
- Configuração de produção

**Próximos Passos Críticos:**

1. **Implementar health checks** básicos
2. **Completar testes de integração** com TestContainers
3. **Adicionar structured logging**
4. **Configurar ambiente de produção**
5. **Documentação final**

**Comando para rodar o serviço:**

```bash
pnpm install
pnpm start:dev
```

O serviço estará consumindo eventos `document.uploaded` do Kafka e processando documentos automaticamente.
