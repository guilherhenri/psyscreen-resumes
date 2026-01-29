# Windsurf Cascade Workflows

Este diretório contém os workflows de automação do Windsurf Cascade para o projeto @psyscreen/documents.

## Workflows Disponíveis

### create-feature-plan

Workflow abrangente para planejamento de features que analisa o codebase e gera planos de implementação detalhados.

#### Como Usar

```bash
# Executar com input interativo
windsurf run create-feature-plan

# Executar com arquivo de especificação
windsurf run create-feature-plan --input path/to/feature-spec.md

# Executar com atalho (se configurado)
windsurf run plan
```

### execute-feature-plan

Workflow completo para implementação de features seguindo planos aprovados com máximo controle humano e qualidade de código.

#### Como Usar

```bash
# Executar com arquivo de plano
windsurf run execute-feature-plan plans/auth-system-plan.md

# Executar com nome da feature (busca automática)
windsurf run execute-feature-plan auth-system

# Retomar execução pausada
windsurf run execute-feature-plan --resume

# Ver status da execução
windsurf run execute-feature-plan --status
```

#### Comandos de Controle

Durante a execução, use estes comandos:

- `apply` - Aplicar diff mostrado
- `edit` - Editar manualmente antes de aplicar
- `skip` - Pular micro-step atual
- `rollback` - Voltar ao último commit
- `pause` - Pausar execução (salva estado)
- `resume` - Retomar de onde parou
- `status` - Mostrar progresso atual
- `next-phase` - Pular para próxima fase
- `cancel` - Abortar e fazer rollback completo

#### O que o Workflow Faz

1. **Preparação**: Valida plano, cria branch, commit inicial
2. **Implementação Iterativa**: Divide fases em micro-steps atômicos
3. **Controle Humano**: Pausa para aprovação a cada micro-step
4. **Qualidade Automática**: Lint, type-check, testes após cada apply
5. **Auto-correção**: Tenta corrigir falhas com fixes cirúrgicos
6. **Persistência**: Salva estado para permitir retomada
7. **Resumo Final**: Gera relatório completo da implementação

#### Estrutura do Plano Gerado

O workflow cria arquivos em `plans/[nome-da-feature]-plan.md` com:

- ✅ Análise detalhada do requisito
- ✅ Análise do codebase atual
- ✅ Design proposto com diagramas
- ✅ Fases de implementação incrementais
- ✅ Plano de testes abrangente
- ✅ Análise de riscos e mitigações
- ✅ Plano de rollback e contingência
- ✅ Perguntas pendentes
- ✅ Checklist de implementação

#### Template de Especificação

Use o template `.windsurf/templates/feature-spec-template.md` como base para criar especificações de features detalhadas.

#### Regras do Workflow

- ❌ **NUNCA escreve código** - apenas planejamento
- ✅ **Análise profunda** antes de propor mudanças
- ✅ **Testes para CADA fase** obrigatórios
- ✅ **Perguntas se algo não estiver claro**
- ✅ **Sub-planos** para features grandes (>5 fases)
- ✅ **Nomenclatura consistente** com o projeto

### manage-ai-rules

Workflow para gerenciar arquivos CLAUDE.md (regras para agentes de IA) com 3 modos de operação:

#### Modos de Operação

```bash
# Full-scan: análise completa do projeto
windsurf run manage-ai-rules --mode full-scan

# Feature-driven: atualização baseada em feature específica
windsurf run manage-ai-rules --mode feature-driven --plan plans/auth-system-plan.md

# Folder-focused: análise de pasta específica
windsurf run manage-ai-rules --mode folder-focused --folder src/domain
```

#### O que o Workflow Faz

- Detecta stack tecnológico e padrões do projeto
- Cria/atualiza CLAUDE.md principal e de subdiretórios
- Gera templates baseados no código real
- Identifica pontos de acoplamento e dependências

### review-and-test

Workflow abrangente para refatoração, testes e validação de código.

#### Como Usar

```bash
# Executar com plano da feature
windsurf run review-and-test --feature-plan-path plans/auth-system-plan.md
```

#### O que o Workflow Faz

1. **Análise de Refatoração**: Identifica TODOs, debug statements, oportunidades
2. **Testes Automáticos**: Executa suite de testes com retry
3. **Verificação Manual**: Inicia servidor para verificação manual
4. **Validação de Qualidade**: Type-check, lint, build
5. **Relatório Final**: Gera relatório completo com status

### smart-commit

Workflow inteligente para geração e execução de commits com aprovação.

#### Como Usar

```bash
# Executar (busca plano automaticamente)
windsurf run smart-commit

# Com plano específico
windsurf run smart-commit --feature-plan-path plans/auth-system-plan.md
```

#### O que o Workflow Faz

1. **Análise de Mudanças**: Identifica tipos de arquivos modificados
2. **Geração de Mensagem**: Cria commit message seguindo conventional commits
3. **Aprovação Humana**: Mostra preview e pede aprovação
4. **Execução**: Aplica commit se aprovado
5. **Sugestões**: Oferece dividir em múltiplos commits se necessário

## Estrutura de Diretórios

```
.windsurf/
├── workflows/
│   ├── create-feature-plan.md         # Workflow principal de planejamento
│   ├── execute-feature-plan.md        # Workflow de implementação
│   ├── manage-ai-rules.md              # Workflow para gerenciar CLAUDE.md
│   ├── review-and-test.md              # Workflow de revisão e testes
│   └── smart-commit.md                 # Workflow inteligente de commits
├── templates/
│   └── feature-spec-template.md        # Template para especificações
├── execution-state.json                # Estado persistente de execução
└── README.md                           # Este arquivo

plans/                                  # Diretório de saída dos planos
├── [feature-1]-plan.md
├── [feature-2]-plan.md
└── ...
```

## Configuração

Os workflows são configurados via arquivos Markdown no diretório `workflows/`. Cada workflow define:

- **Input**: Como receber dados do usuário
- **Steps**: Etapas de execução
- **Output**: Formato e local dos resultados
- **Validation**: Regras de validação
- **Human Interaction**: Pontos de intervenção humana

## Padrões do Projeto

Este projeto segue:

- **Domain-Driven Design (DDD)**
- **Clean Architecture**
- **Event-Driven Architecture**
- **TypeScript Strict Mode**
- **Either Pattern** para error handling
- **Test-Driven Development**

## Comandos Úteis

```bash
# Listar workflows disponíveis
windsurf list workflows

# Executar workflow específico
windsurf run [workflow-name]

# Validar configuração de workflows
windsurf validate workflows

# Ver status de execução
windsurf status

# Exemplos de uso dos workflows:
windsurf run create-feature-plan
windsurf run execute-feature-plan plans/auth-system-plan.md
windsurf run manage-ai-rules --mode full-scan
windsurf run review-and-test --feature-plan-path plans/auth-system-plan.md
windsurf run smart-commit
```

## Exemplo de Uso Completo

### 1. Criar um plano

```bash
# Usando o workflow de planejamento
windsurf run create-feature-plan

# Ou criar manualmente baseado no template
cp .windsurf/sample-feature-plan.md plans/my-feature-plan.md
```

### 2. Executar o plano

```bash
# Usando o workflow diretamente
windsurf run execute-feature-plan plans/my-feature-plan.md
```

### 3. Controlar a execução

Durante a execução, o workflow irá pausar e mostrar opções:

- `apply` - Aplicar o diff gerado
- `edit` - Editar manualmente antes de aplicar
- `skip` - Pular micro-step atual
- `rollback` - Voltar ao último commit
- `pause` - Pausar execução
- `cancel` - Cancelar tudo

### 4. Revisar e Testar

```bash
# Após implementação, revisar e testar
windsurf run review-and-test --feature-plan-path plans/my-feature-plan.md
```

### 5. Commit Inteligente

```bash
# Fazer commit das mudanças
windsurf run smart-commit
```

## Contribuindo

Ao adicionar novos workflows:

1. Siga a estrutura de diretórios existente
2. Use formato Markdown para os arquivos de workflow
3. Documente o propósito e uso
4. Inclua validações apropriadas
5. Teste antes de commitar
6. Atualize este README

## Suporte

Para dúvidas ou problemas com os workflows:

1. Verifique a documentação do Windsurf Cascade
2. Revise os logs de execução
3. Consulte os templates disponíveis
4. Abra issue no repositório do projeto
