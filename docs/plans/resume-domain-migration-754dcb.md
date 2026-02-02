# Plano de Implementação - Resume Domain Migration

## 1. Entendimento do Requisito

**Resumo**: Migrar o microsserviço @psyscreen/documents para @psyscreen/resumes, alinhando a linguagem do código com o domínio de negócio específico de recrutamento e análise de currículos.

**Objetivos técnicos**:
- Renomear todos os conceitos genéricos de "document" para "resume"
- Manter compatibilidade da API externa durante transição
- Preservar todos os testes existentes (25/25 passando)
- Atualizar tópicos Kafka para refletir novo domínio

**Objetivos de negócio**:
- Clareza no código alinhada com linguagem do negócio
- Facilitar entendimento para novos desenvolvedores
- Preparar para evoluções específicas de currículo (skills, experience, etc.)

**Requisitos não-funcionais**:
- Performance: Sem degradação de performance
- Segurança: Manter validações atuais de tipos de arquivo
- Escalabilidade: Preservar arquitetura event-driven existente

## 2. Análise do Codebase Atual

**Arquivos afetados**:
- `package.json` - Nome do pacote e descrição
- `src/domain/enterprise/entities/document.ts` - Entidade principal
- `src/domain/enterprise/events/document-text-extracted.ts` - Domain event
- `src/infra/database/entities/document.entity.ts` - TypeORM entity
- `src/infra/handlers/document-uploaded-event.handler.ts` - Kafka handler
- `src/infra/handlers/generate-signed-url-command.handler.ts` - Kafka command handler
- `src/infra/handlers/confirm-upload-command.handler.ts` - Kafka command handler
- `src/infra/database/migrations/` - Migrações de banco
- Todos os arquivos de teste (unitários e integração)
- README.md e documentação

**Padrões de arquitetura usados**:
- Clean Architecture + DDD
- Event-driven com Kafka
- Either pattern para error handling
- Repository pattern com TypeORM
- Domain events

**Dependências identificadas**:
- @psyscreen/config (configuração compartilhada)
- Supabase Storage (upload de arquivos)
- Kafka (eventos)
- PostgreSQL (persistência)
- Office Text Extractor (extração de texto)

**Pontos de risco/acoplamento**:
- Tópicos Kafka usados por outros serviços
- Nome do pacote em dependências externas
- Migrações de banco existentes

## 3. Design Proposto

**Arquitetura da solução**:
- Migração completa mantendo estrutura DDD
- Renomear entidade `Document` → `Resume`
- Renomear eventos `DocumentUploadedEvent` → `ResumeUploadedEvent`
- Manter mapper entre Domain `Resume` e Infrastructure `Document` (transição)

**Decisões de design e trade-offs**:
- **Decisão**: Migração completa vs híbrida
- **Trade-off**: Mais trabalho inicial vs clareza máxima
- **Decisão**: Manter compatibilidade de API por 1 versão
- **Trade-off**: Complexidade adicional vs migração segura

**Diagrama textual**:
```
Antes:
Kafka Topic: documents.command.upload → DocumentHandler → Document Entity → PostgreSQL

Depois:
Kafka Topic: resumes.command.upload → ResumeHandler → Resume Entity → PostgreSQL
                                                    ↓
                                            Document (TypeORM)
```

**Padrões a serem aplicados**:
- Strangler Pattern para migração gradual
- Backward Compatibility na API externa
- Domain-Driven Design com linguagem ubíqua

## 4. Implementação - Fases Incrementais

### Fase 1: Preparação (Low Risk)
- Criar nova entidade `Resume` na camada de domain
- Criar novos handlers específicos para resume
- Manter código existente funcionando em paralelo
- Tempo estimado: 2-3 horas

### Fase 2: Migração Domain Layer (Medium Risk)
- Migrar entity `Document` → `Resume`
- Migrar domain events
- Atualizar use cases para usar `Resume`
- Atualizar testes unitários
- Tempo estimado: 4-5 horas

### Fase 3: Migração Infrastructure (Medium-High Risk)
- Criar mapper `Resume ↔ Document`
- Atualizar handlers para usar novos conceitos
- Manter compatibilidade Kafka com aliases
- Atualizar testes integração
- Tempo estimado: 6-8 horas

### Fase 4: Finalização (High Risk)
- Remover código legado "Document"
- Renomear pacote para @psyscreen/resumes
- Atualizar documentação
- Migração final de banco (se necessário)
- Tempo estimado: 3-4 horas

## 5. Plano de Testes

**Testes unitários**:
- Validar entidade `Resume` com mesmos testes de `Document`
- Testar mapper `Resume ↔ Document`
- Testar novos handlers com payloads de resume
- Cobertura: Manter 100% dos testes atuais passando

**Testes de integração**:
- Testar fluxo completo com novos handlers Kafka
- Testar persistência com mapper
- Testar extração de texto com resume
- Cobertura: Manter 15/15 testes integração passando

**Testes E2E**:
- Testar compatibilidade com clientes existentes
- Testar novos tópicos Kafka
- Testar migração de dados (se aplicável)

**Edge cases identificados**:
- Clientes antigos enviando para tópicos antigos
- Migração de banco com dados existentes
- Formatos de arquivo específicos de currículo

**Como executar**:
```bash
pnpm test                    # Unitários
pnpm test:integration       # Integração
pnpm test:cov              # Cobertura
```

## 6. Riscos e Mitigações

**Risco 1**: Quebra de compatibilidade com outros serviços
- **Mitigação**: Manter handlers antigos por 1 versão
- **Plano B**: Implementar compatibility layer

**Risco 2**: Perda de dados durante migração
- **Mitigação**: Backup completo antes de mudanças
- **Plano B**: Rollback automatizado com scripts

**Risco 3**: Testes quebrados
- **Mitigação**: Executar suite completa após cada fase
- **Plano B**: Fix incremental com prioridade nos críticos

**Risco 4**: Complexidade do mapper
- **Mitigação**: Testes específicos para mapper
- **Plano B**: Manter entities separadas por mais tempo

## 7. Rollback e Contingência

**Como reverter mudanças**:
- Git branch por fase para rollback granular
- Scripts de rollback para banco de dados
- Docker tags para voltar para versão anterior

**Checkpoints de git sugeridos**:
- `phase-1-domain-layer-complete`
- `phase-2-infrastructure-migrated`
- `phase-3-compatibility-tested`
- `phase-4-finalization-done`

**Plano B**:
- Manter arquitetura híbrida permanentemente se risco alto
- Implementar API Gateway para tradução de conceitos
- Adotar estratégia de canary deployment

## 8. Perguntas Pendentes para o Desenvolvedor

1. **Timeline**: Qual o prazo aceitável para esta migração?
2. **Risco**: Existe algum outro serviço consumindo os tópicos Kafka atuais?
3. **Dados**: Existem currículos já armazenados que precisam de migração?
4. **Equipe**: Outros desenvolvedores precisam ser comunicados sobre mudanças?
5. **Deploy**: Como será o processo de deploy para produção?

## 9. Checklist de Implementação

### Pré-migração
- [ ] Backup completo do banco de dados
- [ ] Branch `feature/resume-domain-migration` criado
- [ ] Comunicação com equipe sobre mudanças
- [ ] Documentação de compatibilidade preparada

### Fase 1: Domain Layer
- [ ] Entidade `Resume` criada
- [ ] Domain events renomeados
- [ ] Use cases atualizados
- [ ] Testes unitários migrados
- [ ] Todos testes unitários passando

### Fase 2: Infrastructure Layer
- [ ] Mapper `Resume ↔ Document` implementado
- [ ] Handlers atualizados
- [ ] Testes integração migrados
- [ ] Compatibilidade Kafka mantida
- [ ] Todos testes integração passando

### Fase 3: Finalização
- [ ] Código legado removido
- [ ] Pacote renomeado para @psyscreen/resumes
- [ ] Documentação atualizada
- [ ] README.md atualizado
- [ ] Build e deploy testados

### Pós-migração
- [ ] Monitoramento em produção
- [ ] Feedback da equipe coletado
- [ ] Documentação final atualizada
- [ ] Branch merged e limpo
