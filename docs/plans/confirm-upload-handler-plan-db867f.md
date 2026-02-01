# Plano de Implementação - Confirm Upload Handler

## 1. Entendimento do Requisito

- **Resumo**: Criar um handler Kafka para consumir o evento `documents.command.confirm_upload` e executar o use case `confirm-upload.ts` existente
- **Objetivos técnicos**: Implementar consumo de evento Kafka, integração com use case existente, retorno padronizado de sucesso/erro
- **Objetivos de negócio**: Permitir confirmação de uploads de arquivos no storage via eventos assíncronos
- **Requisitos não-funcionais**:
  - Performance: Resposta em menos de 500ms para eventos típicos
  - Segurança: Validação básica do payload recebido
  - Escalabilidade: Handler stateless para escalada horizontal

## 2. Análise do Codebase Atual

- **Arquivos afetados**:
  - `src/infra/handlers/handlers.module.ts` - Adicionar novo handler
  - `src/infra/handlers/confirm-upload-command.handler.ts` - Novo arquivo (criar)
  - `src/infra/handlers/confirm-upload-command.handler.integration-spec.ts` - Novo arquivo (criar)

- **Padrões de arquitetura usados**:
  - NestJS Controllers com @MessagePattern para Kafka
  - Either pattern para tratamento de erros
  - Resposta padronizada com success/error
  - Injeção de dependências via constructor
  - Testes de integração com TestContainers e Redpanda

- **Dependências identificadas**:
  - ConfirmUpload use case (já existe)
  - StorageModule (para uploader)
  - ClientKafka configuration (já existe)
  - TestContainers para testes de integração

- **Pontos de risco/acoplamento**:
  - Baixo acoplamento - handler apenas chama use case existente
  - Dependência do módulo Storage para uploader
  - Formato do payload Kafka precisa ser definido

## 3. Design Proposto

- **Arquitetura da solução**:
  Handler Kafka → ConfirmUpload Use Case → Uploader Interface → Storage Implementation

- **Decisões de design e trade-offs**:
  - Usar mesmo padrão de response dos handlers existentes (success/error)
  - Manter simplicidade sem adicionar observabilidade conforme requisito
  - Seguir convenção de nomenclatura existente

- **Diagrama textual**:
  ```
  Kafka Event (documents.command.confirm_upload)
          ↓
  ConfirmUploadCommandHandler (@MessagePattern)
          ↓
  ConfirmUpload Use Case (existente)
          ↓
  Uploader.confirmUpload(filePath)
          ↓
  Storage Provider (Supabase)
  ```

- **Padrões a serem aplicados**:
  - Controller pattern com @MessagePattern
  - Either pattern para error handling
  - Integration testing com TestContainers
  - Response pattern padronizado

## 4. Implementação - Fases Incrementais

### Fase 1: Handler Implementation
- Criar `confirm-upload-command.handler.ts`
- Implementar interface do comando com filePath
- Implementar handler com @MessagePattern
- Adicionar tratamento de erros padrão
- Registrar no HandlersModule

### Fase 2: Integration Testing
- Criar `confirm-upload-command.handler.integration-spec.ts`
- Setup do TestContainers e Kafka
- Testar caso de sucesso
- Testar caso de erro (upload não encontrado)
- Validar response format

### Fase 3: Module Integration
- Atualizar `handlers.module.ts`
- Adicionar ConfirmUpload provider
- Adicionar novo controller
- Validar imports existentes

## 5. Plano de Testes

- **Testes unitários**:
  - Não necessários - handler é integration layer
  - Lógica já testada no use case existente

- **Testes de integração**:
  - Teste de sucesso: confirmar upload existente
  - Teste de erro: tentar confirmar upload inexistente
  - Teste de formatação: validar response structure
  - Teste de Kafka: validar consumo da mensagem

- **Testes E2E**:
  - Não aplicáveis - feature isolada

- **Edge cases identificados**:
  - Payload inválido (sem filePath)
  - filePath nulo ou undefined
  - Erro no storage provider
  - Timeout no processamento

- **Como executar**:
  ```bash
  # Testes de integração
  pnpm test:integration -- confirm-upload-command.handler.integration-spec.ts
  
  # Todos os testes
  pnpm test
  ```

## 6. Riscos e Mitigações

- **Risco**: Formato do payload Kafka não definido
  **Mitigação**: Definir interface clara no handler com validação

- **Risco**: Erro no use case não tratado corretamente
  **Mitigação**: Usar pattern existente de error mapping

- **Risco**: Testes de integração instáveis
  **Mitigação**: Usar setup existente validado de TestContainers

- **Risco**: Conflito de dependências no HandlersModule
  **Mitigação**: Verificar imports existentes antes de adicionar

## 7. Rollback e Contingência

- **Como reverter mudanças**:
  ```bash
  # Remover arquivos criados
  rm src/infra/handlers/confirm-upload-command.handler.ts
  rm src/infra/handlers/confirm-upload-command.handler.integration-spec.ts
  
  # Reverter handlers.module.ts
  git checkout HEAD -- src/infra/handlers/handlers.module.ts
  ```

- **Checkpoints de git sugeridos**:
  - git commit -m "feat: add confirm upload command handler"
  - git commit -m "test: add integration tests for confirm upload handler"
  - git commit -m "refactor: update handlers module with new handler"

- **Plano B**:
  - Implementar handler minimalista sem validação extra
  - Reusar test patterns existentes sem customização
  - Focar apenas no happy path inicialmente

## 8. Perguntas Pendentes para o Desenvolvedor

- Qual o formato exato do payload do evento `documents.command.confirm_upload`?
- O campo `filePath` é suficiente ou há outros campos necessários?
- Há algum tratamento específico para diferentes tipos de erro?

## 9. Checklist de Implementação

- [ ] Criar handler com @MessagePattern('documents.command.confirm_upload')
- [ ] Definir interface ConfirmUploadCommand com filePath
- [ ] Implementar lógica chamando ConfirmUpload use case
- [ ] Adicionar tratamento de erros padrão
- [ ] Definir response types (success/error)
- [ ] Adicionar handler ao HandlersModule
- [ ] Criar teste de integração com sucesso
- [ ] Criar teste de integração com erro
- [ ] Validar formatação de response
- [ ] Executar testes unitários existentes
- [ ] Executar testes de integração
- [ ] Validar build e lint
- [ ] Testar manualmente se necessário
