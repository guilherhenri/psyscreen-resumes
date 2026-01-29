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

## Estrutura de Diretórios

```
.windsurf/
├── workflows/
│   ├── create-feature-plan.yml     # Workflow principal de planejamento
│   └── execute-feature-plan.yml     # Workflow de implementação
├── templates/
│   └── feature-spec-template.md     # Template para especificações
├── execution-state.json             # Estado persistente de execução
└── README.md                        # Este arquivo

plans/                              # Diretório de saída dos planos
├── [feature-1]-plan.md
├── [feature-2]-plan.md
└── ...
```

## Configuração

Os workflows são configurados via arquivos YAML no diretório `workflows/`. Cada workflow define:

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

# Usar script helper para execute-feature-plan
./.windsurf/execute-feature-plan.sh --help

# Exemplos de uso:
./.windsurf/execute-feature-plan.sh plans/auth-system-plan.md
./.windsurf/execute-feature-plan.sh auth-system
./.windsurf/execute-feature-plan.sh --status
./.windsurf/execute-feature-plan.sh --resume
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

# Ou usando o script helper
./.windsurf/execute-feature-plan.sh my-feature
```

### 3. Controlar a execução

Durante a execução, o workflow irá pausar e mostrar opções:

- `apply` - Aplicar o diff gerado
- `edit` - Editar manualmente antes de aplicar
- `skip` - Pular micro-step atual
- `rollback` - Voltar ao último commit
- `pause` - Pausar execução
- `cancel` - Cancelar tudo

### 4. Retomar execução

```bash
# Se pausado, pode retomar depois
./.windsurf/execute-feature-plan.sh --resume

# Ver status atual
./.windsurf/execute-feature-plan.sh --status
```

## Contribuindo

Ao adicionar novos workflows:

1. Siga a estrutura de diretórios existente
2. Documente o propósito e uso
3. Inclua validações apropriadas
4. Teste antes de commitar
5. Atualize este README

## Suporte

Para dúvidas ou problemas com os workflows:

1. Verifique a documentação do Windsurf Cascade
2. Revise os logs de execução
3. Consulte os templates disponíveis
4. Abra issue no repositório do projeto
