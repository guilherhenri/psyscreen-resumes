# Plano de Implementação - Generate Presigned URL Kafka Handler

## 1. Entendimento do Requisito

- **Resumo**: Implementar um handler Kafka para consumir o evento `documents.command.generate_signed_url` e utilizar o use case existente `generate-presigned-url.ts` para gerar URLs assinadas temporárias para upload de arquivos.
- **Objetivos técnicos**: Criar um novo event handler que siga os padrões existentes da codebase, integrando-se com o Kafka e o use case já implementado.
- **Objetivos de negócio**: Permitir que outros serviços da arquitetura possam solicitar URLs assinadas para upload através de eventos Kafka.
- **Requisitos não-funcionais**:
  - Performance: Processamento assíncrono de eventos Kafka
  - Segurança: Validação de tipos de arquivo já existente no use case
  - Escalabilidade: Handler stateless seguindo padrão existing

## 2. Análise do Codebase Atual

- **Arquivos afetados**:
  - `src/infra/handlers/handlers.module.ts` - Adicionar novo handler e provider
  - `src/infra/handlers/generate-signed-url-event.handler.ts` - NOVO arquivo
  - `src/infra/handlers/generate-signed-url-event.handler.integration-spec.ts` - NOVO arquivo
  - `src/domain/application/use-cases/generate-presigned-url.ts` - Usar existente

- **Padrões de arquitetura usados**:
  - Event-driven architecture com Kafka
  - NestJS Controllers com @MessagePattern
  - Either pattern para error handling
  - DDD分层架构 (Domain/Application/Infrastructure)
  - Integration tests com TestContainers

- **Dependências identificadas**:
  - GeneratePresignedUrl use case (já existente)
  - StorageModule (para Uploader interface)
  - Kafka client configuration
  - TestContainers para integração tests

- **Pontos de risco/acoplamento**:
  - Interface do evento Kafka precisa ser definida corretamente
  - Error handling consistente com padrões existentes
  - Response format deve seguir padrão de outros handlers

## 3. Design Proposto

- **Arquitetura da solução**:
  Novo handler seguindo exatamente o padrão do `DocumentUploadedEventHandler`:
  - Controller com @MessagePattern para `documents.command.generate_signed_url`
  - Injeção do use case GeneratePresignedUrl
  - Response padronizado com success/error
  - Integration test completo

- **Decisões de design e trade-offs**:
  - Reutilizar use case existente sem modificação
  - Seguir padrão de response existente (success boolean + error object)
  - Manter consistência com naming conventions
  - Não adicionar observabilidade conforme especificado

- **Diagrama textual**:

  ```
  Kafka Event → GenerateSignedUrlEventHandler → GeneratePresignedUrl UseCase → Uploader (Supabase)
                      ↓
                 Response (success/error)
  ```

- **Padrões a serem aplicados**:
  - @Controller com @MessagePattern
  - Either pattern para error handling
  - Response types padronizadas
  - Integration tests com TestContainers
  - FakeUploader para unit tests

## 4. Implementação - Fases Incrementais

### Fase 1: Criar o Handler

- Criar `generate-signed-url-event.handler.ts`
- Implementar interface do evento (fileName, mimeType, fileSize?, userId)
- Implementar handler com injeção do GeneratePresignedUrl
- Adicionar error handling padronizado

### Fase 2: Configurar Module

- Atualizar `handlers.module.ts`
- Adicionar novo controller
- Adicionar GeneratePresignedUrl como provider
- Importar StorageModule

### Fase 3: Implementar Testes

- Criar integration test completo
- Testar sucesso com PDF e Word
- Testar erro com tipos inválidos
- Testar edge cases (parâmetros opcionais)

### Fase 4: Validação Final

- Executar testes unitários e integração
- Validar type safety e lint
- Verificar consistência com padrões existentes

## 5. Plano de Testes

- **Testes unitários**:
  - Não necessários (handler é integration concern)
  - Use case já possui cobertura unitária completa

- **Testes de integração**:
  - Test completo com Kafka container
  - Testar fluxo de sucesso (PDF, Word)
  - Testar fluxo de erro (tipos inválidos)
  - Testar parâmetros opcionais (fileSize)
  - Validar response format

- **Testes E2E**:
  - Não aplicáveis (escopo limitado ao handler)

- **Edge cases identificados**:
  - fileSize opcional ausente
  - mimeType inválido
  - userId ausente ou inválido
  - fileName vazio ou nulo

- **Como executar**:
  ```bash
  npm run test:integration -- generate-signed-url-event.handler.integration-spec.ts
  npm run test
  npm run lint
  npm run check
  ```

## 6. Riscos e Mitigações

- **Risco 1**: Interface do evento Kafka pode não corresponder ao esperado
  - **Mitigação**: Definir interface clara no handler e validar com testes

- **Risco 2**: Error handling inconsistente com outros handlers
  - **Mitigação**: Seguir exatamente o padrão do DocumentUploadedEventHandler

- **Risco 3**: Response format pode não atender ao consumidor
  - **Mitigação**: Manter consistência com padrão existente (success + error)

- **Risco 4**: Dependencies não injetadas corretamente
  - **Mitigação**: Verificar configuração do module seguindo padrão existente

## 7. Rollback e Contingência

- **Como reverter mudanças**:

  ```bash
  git checkout HEAD~1 -- src/infra/handlers/
  git reset HEAD~1
  ```

- **Checkpoints de git sugeridos**:

  ```bash
  git add -A && git commit -m "feat: Add generate signed url handler - phase 1"
  git add -A && git commit -m "feat: Configure handlers module - phase 2"
  git add -A && git commit -m "feat: Add integration tests - phase 3"
  git add -A && git commit -m "feat: Complete generate signed url handler implementation"
  ```

- **Plano B**: Se problemas com Kafka pattern, criar endpoint HTTP temporário

## 8. Perguntas Pendentes para o Desenvolvedor

- O evento `documents.command.generate_signed_url` já está definido em outro serviço ou preciso definir a interface aqui?
- Existe algum formato específico para o response que o consumidor espera?
- O userId deve ser validado contra algum sistema de autenticação?

## 9. Checklist de Implementação

- [x] Criar `generate-signed-url-command.handler.ts` com interface do comando
- [x] Implementar handler com @MessagePattern('documents.command.generate_signed_url')
- [x] Adicionar injeção do GeneratePresignedUrl use case
- [x] Implementar error handling padronizado com Either pattern
- [x] Definir response types (success/error)
- [x] Atualizar `handlers.module.ts` com novo controller
- [x] Adicionar GeneratePresignedUrl como provider no module
- [x] Importar StorageModule no handlers module
- [x] Criar integration test completo com TestContainers
- [x] Testar fluxo de sucesso (PDF e Word)
- [x] Testar fluxo de erro (tipos inválidos)
- [x] Testar edge cases (fileSize opcional)
- [x] Executar todos os testes e garantir 100% pass
- [x] Validar type safety com TypeScript
- [x] Executar lint e garantir sem warnings
- [x] Verificar consistência com padrões da codebase
