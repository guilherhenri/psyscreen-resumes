# Plano de Implementação - Usar pacote de contratos

## 1. Entendimento do Requisito

- **Resumo**: Migrar todos os contratos e tópicos Kafka definidos localmente para usar a última versão do @psyscreen/contracts (1.1.0)
- **Objetivos técnicos**: Padronizar comunicação entre microserviços usando contratos compartilhados, eliminar duplicação de código, garantir type safety
- **Objetivos de negócio**: Melhorar manutenibilidade, reduzir erros de integração, facilitar evolução da arquitetura
- **Requisitos não-funcionais**:
  - Performance: Sem impacto de performance
  - Segurança: Manter validações existentes
  - Escalabilidade: Facilitar adição de novos handlers

## 2. Análise do Codebase Atual

- **Arquivos afetados**:
  - `src/infra/handlers/confirm-resume-upload-command.handler.ts`
  - `src/infra/handlers/resume-uploaded-event.handler.ts`
  - `src/infra/handlers/generate-resume-signed-url-command.handler.ts`
  - `src/infra/handlers/confirm-upload-command.handler.integration-spec.ts`
  - `src/infra/handlers/generate-signed-url-command.handler.integration-spec.ts`
  - `src/infra/handlers/resume-uploaded-event.handler.integration-spec.ts`

- **Padrões de arquitetura usados**:
  - NestJS microservices com Kafka
  - MessagePattern decorators
  - Interfaces TypeScript para contratos
  - Either pattern para error handling

- **Dependências identificadas**:
  - @psyscreen/contracts@1.1.0 (não instalado)
  - @nestjs/microservices
  - TypeORM para persistência

- **Pontos de risco/acoplamento**:
  - Tópicos Kafka hardcoded nos decorators
  - Interfaces duplicadas nos testes
  - Acoplamento direto com nomes de mensagens

## 3. Design Proposto

- **Arquitetura da solução**: Importar contratos do @psyscreen/contracts e remover definições locais
- **Decisões de design e trade-offs**: Manter estrutura existente, apenas substituir contratos; não quebrar compatibilidade
- **Diagrama textual**:
  ```
  Handlers (atual)
  ├── Interfaces locais → @psyscreen/contracts
  ├── MessagePattern hardcoded → @psyscreen/contracts.TOPICS
  └── Tipos de resposta → @psyscreen/contracts.RESPONSES
  
  Testes (atual)
  ├── Interfaces duplicadas → @psyscreen/contracts
  └── Tópicos hardcoded → @psyscreen/contracts.TOPICS
  ```

- **Padrões a serem aplicados**: Import centralizado, type safety, manutenção de compatibilidade

## 4. Implementação - Fases Incrementais

### Fase 1: Setup e Instalação
- Adicionar @psyscreen/contracts@1.1.0 às dependências
- Verificar estrutura do pacote de contratos
- Mapear contratos existentes para novos contratos

### Fase 2: Migrar Handlers
- Substituir interfaces locais por contratos do pacote
- Atualizar MessagePattern para usar tópicos do pacote
- Manter lógica de negócio inalterada
- Validar type safety

### Fase 3: Migrar Testes
- Remover interfaces duplicadas nos testes
- Usar contratos do pacote nos testes de integração
- Garantir compatibilidade com testes existentes

### Fase 4: Validação
- Executar suite completa de testes
- Verificar lint e type checking
- Testar integração com Kafka

## 5. Plano de Testes

- **Testes unitários**: Manter existentes, apenas atualizar imports
- **Testes de integração**: Validar que comunicação Kafka continua funcionando
- **Testes E2E**: Não aplicável (microserviço isolado)
- **Edge cases identificados**:
  - Compatibilidade de tipos entre contratos
  - Mudança de nomes de tópicos
  - Mudança de estrutura de mensagens

- **Como executar**:
  ```bash
  pnpm test              # Unitários
  pnpm test:integration  # Integração
  pnpm lint             # Lint
  pnpm check            # Type checking
  ```

## 6. Riscos e Mitigações

- **Risco**: Contratos do pacote não corresponderem aos locais
  - **Mitigação**: Análise detalhada antes da migração, testes incrementais

- **Risco**: Quebra de compatibilidade com outros serviços
  - **Mitigação**: Verificar versão do pacote usada por outros serviços

- **Risco**: Mudança de nomes de tópicos
  - **Mitigação**: Mapeamento explícito, testes de integração

## 7. Rollback e Contingência

- **Como reverter mudanças**: 
  - Remover @psyscreen/contracts do package.json
  - Restaurar interfaces locais dos backups
  - Reverter MessagePatterns para strings hardcoded

- **Checkpoints de git sugeridos**:
  - `feat: add contracts package dependency`
  - `feat: migrate handlers to use contracts package`
  - `feat: migrate tests to use contracts package`
  - `chore: cleanup local contracts`

- **Plano B**: Manter contratos locais como fallback se pacote não for compatível

## 8. Perguntas Pendentes para o Desenvolvedor

- Existe algum outro microserviço usando este pacote que precise ser considerado?
- Os contratos atuais estão 100% compatíveis com o pacote ou haverá necessidade de adaptação?
- Precisamos manter compatibilidade backward durante a transição?

## 9. Checklist de Implementação

- [ ] Instalar @psyscreen/contracts@1.1.0
- [ ] Analisar estrutura do pacote de contratos
- [ ] Mapear interfaces locais para contratos do pacote
- [ ] Migrar ConfirmResumeUploadCommandHandler
- [ ] Migrar ResumeUploadedEventHandler  
- [ ] Migrar GenerateResumeSignedUrlCommandHandler
- [ ] Migrar testes de integração
- [ ] Remover interfaces locais duplicadas
- [ ] Executar suite de testes completa
- [ ] Verificar lint e type checking
- [ ] Validar comunicação Kafka
- [ ] Documentar mudanças se necessário
