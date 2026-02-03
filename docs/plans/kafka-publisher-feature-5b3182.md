# Plano de Implementação - Kafka Publisher Infrastructure

## 1. Entendimento do Requisito

- **Resumo**: Implementar um Kafka Publisher para publicar eventos de domínio gerados pelos repositórios, integrando com a infraestrutura Kafka existente
- **Objetivos técnicos**: Criar publisher que implementa EventPublisher, configurar módulo de messaging global, mapear eventos para tópicos Kafka
- **Objetivos de negócio**: Habilitar comunicação assíncrona entre microsserviços através de eventos de domínio
- **Requisitos não-funcionais**:
  - Performance: Publicação assíncrona com baixa latência
  - Segurança: Configuração segura de conexão Kafka
  - Escalabilidade: Suporte a batch de eventos e reconexão automática

## 2. Análise de Exemplos de Código

- **Exemplos de código fornecidos**:
  - `KafkaEventPublisher` com implementação completa usando kafkajs
  - `MessagingModule` global com injeção do EventPublisher
  - Configuração de lifecycle hooks (OnModuleInit, OnModuleDestroy)
  - Serialização de eventos e mapeamento de tópicos

- **Padrões identificados nos exemplos**:
  - Uso de kafkajs direto (diferente do ClientKafka existente)
  - Mapeamento de tópicos baseado em nome do evento
  - Serialização customizada de eventos
  - Publicação em batch com Promise.all
  - Headers personalizados para metadados

- **Estruturas de dados sugeridas**:
  - Mapeamento estático de eventos para tópicos (enum/objeto)
  - Estrutura de mensagem com eventType, occurredAt, aggregateId, payload
  - Headers para eventType e aggregateId

- **Interfaces/Contratos de API sugeridos**:
  - EventPublisher interface já existente
  - Implementação com publish() e publishBatch()
  - Lifecycle hooks para gerenciamento de conexão

- **Configurações e exemplos de ambiente**:
  - Variáveis de ambiente KAFKA_BROKER, KAFKA_CLIENT_ID
  - Configuração de producer com idempotência

## 3. Análise do Codebase Atual

- **Arquivos afetados**:
  - `src/core/ports/event-publisher.ts` (interface existente)
  - `src/core/events/domain-events.ts` (sistema de eventos pronto)
  - `src/domain/enterprise/events/resume-text-extracted.ts` (único evento atual)
  - `src/infra/services/kafka.service.ts` (serviço existente com ClientKafka)
  - `src/infra/services/services.module.ts` (módulo Kafka existente)
  - `src/infra/app.module.ts` (módulo principal)

- **Padrões de arquitetura usados**:
  - DDD com separação clara de camadas
  - Event-driven architecture com DomainEvents
  - NestJS com injeção de dependências
  - TypeORM para persistência
  - Testes de integração com Testcontainers

- **Dependências identificadas**:
  - kafkajs já instalado
  - @nestjs/microservices para ClientKafka
  - @psyscreen/contracts para eventos compartilhados
  - Testcontainers para testes de integração

- **Pontos de risco/acoplamento**:
  - Diferença entre kafkajs (exemplo) e ClientKafka (existente)
  - Mapeamento de nomes de eventos para tópicos não padronizado
  - Evento ResumeTextExtracted não existe nos contratos ainda

## 4. Design Proposto

- **Arquitetura da solução**:
  1. Criar `KafkaEventPublisher` implementando `EventPublisher`
  2. Criar `MessagingModule` global para configurar o publisher
  3. Criar mapeamento estático de eventos para tópicos
  4. Implementar teste de integração completo
  5. Integrar com sistema de DomainEvents existente

- **Decisões de design e trade-offs**:
  - **Usar kafkajs direto**: Mais controle, alinhado com exemplo
  - **Mapeamento estático**: Mais seguro que conversão dinâmica
  - **Módulo Global**: Garante configuração única do DomainEvents
  - **Hard-coding inicial**: Aceitável para protótipo, substituir depois

- **Diagrama textual**:
  ```
  Domain Events → DomainEvents → EventPublisher → KafkaEventPublisher → Kafka
                                   ↑
                           MessagingModule (Global)
  ```

- **Padrões a serem aplicados**:
  - Singleton pattern para EventPublisher
  - Observer pattern para DomainEvents
  - Strategy pattern para serialização
  - Template method para lifecycle

- **Integração com exemplos fornecidos**:
  - Adaptar exemplo para usar estrutura existente
  - Manter compatibilidade com ClientKafka do NestJS
  - Reutilizar configuração de ambiente existente

## 5. Implementação - Fases Incrementais

### Fase 1: Estrutura Base do Publisher
- Criar diretório `src/infra/messaging/`
- Implementar `KafkaEventPublisher` baseado no exemplo
- Adaptar para usar configuração existente do ServicesModule
- Criar mapeamento estático de eventos

### Fase 2: Módulo de Messaging
- Implementar `MessagingModule` global
- Configurar injeção do EventPublisher
- Integrar com DomainEvents.setEventPublisher()
- Adicionar ao AppModule

### Fase 3: Testes de Integração
- Criar `kafka-event-publisher.integration-spec.ts`
- Configurar Testcontainers para Kafka
- Testar publicação de eventos individuais e em batch
- Validar serialização e headers

### Fase 4: Validação e Integração
- Executar testes existentes para garantir compatibilidade
- Validar type check, lint e build
- Testar integração com DomainEvents
- Documentar uso e configuração

## 6. Plano de Testes

- **Testes unitários**:
  - Testar serialização de eventos
  - Testar mapeamento de eventos para tópicos
  - Testar tratamento de erros

- **Testes de integração**:
  - `kafka-event-publisher.integration-spec.ts`
  - Testar conexão com Kafka real
  - Testar publicação e consumo
  - Testar reconexão e erros

- **Testes E2E**:
  - Testar fluxo completo: Repository → DomainEvent → Publisher → Kafka
  - Validar integração com handlers existentes

- **Testes baseados nos exemplos fornecidos**:
  - Seguir padrão de `kafka.service.integration-spec.ts`
  - Usar mesma configuração de Testcontainers
  - Reutilizar helpers de setup

- **Edge cases identificados**:
  - Falha de conexão com Kafka
  - Eventos malformados
  - Publicação em batch muito grande
  - Tipos de eventos não mapeados

- **Como executar**:
  ```bash
  pnpm test                    # unitários
  pnpm test:integration        # integração
  pnpm check                   # type check
  pnpm lint                    # lint
  pnpm build                   # build
  ```

## 7. Riscos e Mitigações

- **Risco**: Incompatibilidade entre kafkajs e ClientKafka
  - **Mitigação**: Implementar adapter ou usar apenas uma abordagem
  
- **Risco**: Mapeamento de tópicos inconsistente
  - **Mitigação**: Mapeamento estático centralizado e documentado
  
- **Risco**: Performance na serialização
  - **Mitigação**: Implementar cache e otimizar serialização
  
- **Risco**: Falha silenciosa na publicação
  - **Mitigação**: Implementar retry e logging adequado

## 8. Rollback e Contingência

- **Como reverter mudanças**:
  - Remover MessagingModule do AppModule
  - Deletar arquivos criados em `src/infra/messaging/`
  - Restaurar versão anterior dos arquivos modificados

- **Checkpoints de git sugeridos**:
  - `git commit -m "feat: add kafka publisher base structure"`
  - `git commit -m "feat: add messaging module"`
  - `git commit -m "test: add integration tests"`
  - `git commit -m "feat: integrate kafka publisher with domain events"`

- **Plano B**:
  - Implementar publisher usando ClientKafka existente
  - Criar wrapper em torno do KafkaService
  - Manter compatibilidade com handlers existentes

## 9. Perguntas Pendentes para o Desenvolvedor

- Qual abordagem preferida: kafkajs direto ou ClientKafka?
- Como lidar com eventos não existentes nos contratos?
- Estratégia de retry para falhas de publicação?
- Necessidade de DLQ (Dead Letter Queue)?

## 10. Checklist de Implementação

- [ ] Criar estrutura de diretórios `src/infra/messaging/`
- [ ] Implementar `KafkaEventPublisher` com mapeamento estático
- [ ] Implementar `MessagingModule` global
- [ ] Integrar com `AppModule`
- [ ] Criar testes de integração completos
- [ ] Validar todos os testes existentes
- [ ] Executar type check, lint e build
- [ ] Documentar configuração e uso
- [ ] Testar integração com DomainEvents
- [ ] Validar publicação do evento `ResumeTextExtracted`
