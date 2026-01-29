# Manage AI Rules (CLAUDE.md) Workflow

**Name**: Manage AI Rules (CLAUDE.md)  
**Description**: Gerencia arquivos CLAUDE.md (regras para agentes de IA) no projeto com 3 modos: full-scan, feature-driven, folder-focused  
**Version**: 1.0.0

## Parameters

### Mode (Required)
- **Type**: string
- **Enum**: [full-scan, feature-driven, folder-focused]
- **Description**: Modo de operação do workflow

### Plan (Optional)
- **Type**: string
- **Description**: Path do plano da feature (modo feature-driven)

### Folder (Optional)
- **Type**: string
- **Description**: Path da pasta para análise (modo folder-focused)

## Workflow Steps

### 1. Validate Parameters
**Description**: Valida parâmetros de entrada

**Logic**:
```bash
if [ "{{mode}}" = "feature-driven" ] && [ -z "{{plan}}" ]; then
  echo "❌ Modo feature-driven requer --plan"
  exit 1
fi

if [ "{{mode}}" = "folder-focused" ] && [ -z "{{folder}}" ]; then
  echo "❌ Modo folder-focused requer --folder"
  exit 1
fi

echo "✅ Parâmetros validados"
```

---

## Mode 1: Full-Scan

### 2. Full Scan Analysis
**Description**: Análise completa do projeto  
**Condition**: `{{mode}} = 'full-scan'`

**Actions**:
1. **Analisar Stack Tecnológico**
   - Detectar package.json
   - Identificar TypeScript (tsconfig.json)
   - Mapear estrutura do projeto
   - Detectar padrões de código

2. **Estatísticas do Projeto**
   - Total de arquivos
   - Arquivos TS/TSX
   - Estrutura de diretórios

### 3. Create Root CLAUDE.md
**Description**: Criar CLAUDE.md principal (raiz)  
**Condition**: `{{mode}} = 'full-scan'`

**Template Gerado**:
```markdown
# Regras do Projeto - {{PROJECT_NAME}}

> Última atualização: {{DATE}} | Modo: full-scan

## 1. Stack e Tecnologias

- Framework: {{FRAMEWORK}}
- Linguagem: {{LANGUAGE}}
- Database: [Detectar de package.json ou configurações]
- Testes: [Detectar de package.json]
- [outras libs principais]

## 2. Arquitetura do Projeto

- Estrutura de pastas: [Mapear estrutura principal]
- Padrão arquitetural: [Clean Architecture / DDD / MVC / Feature-based]
- Camadas identificadas: [presentation, domain, infrastructure, etc]

## 3. Princípios de Código (Top Priority - AI lê primeiro)

- [3-5 princípios fundamentais detectados no código]
- NUNCA: [anti-patterns encontrados que devem ser evitados]
- SEMPRE: [patterns que devem ser seguidos]

## 4. Convenções de Nomenclatura

- Variáveis/Funções: [camelCase / snake_case]
- Componentes/Classes: [PascalCase]
- Arquivos: [kebab-case.tsx / PascalCase.tsx]
- Constantes: [SCREAMING_SNAKE_CASE]

## 5. Imports e Estrutura de Arquivos

- Ordem de imports: [padrão detectado]
- Uso de alias: [sim/não, quais]
- Barrel exports: [sim/não]

## 6. Gerenciamento de Estado

- [Context API / Redux / Zustand / etc]
- Patterns identificados: [descrever]

## 7. Tratamento de Erros

- Pattern usado: [try-catch / Result type / Error boundaries]

## 8. Testes

- Estratégia: [AAA / Given-When-Then]
- Coverage mínimo: [detectar de config ou sugerir 80%]
- Naming: [padrão detectado em arquivos de teste]

## 9. Performance e Otimização

- [React.memo / useMemo patterns / lazy loading / etc]

## 10. Segurança

- [validação de inputs, sanitização, autenticação, etc]

## 11. Subdiretórios com Regras Específicas

[listar pastas que terão CLAUDE.md próprio]

## 12. Quando Pedir Ajuda

- Se requisito ambíguo → listar perguntas e pausar
- Para refatorações grandes → criar plano primeiro
- Se detectar conflito com regras → alertar
```

### 4. Identify Subdirectories
**Description**: Identificar subdiretórios relevantes para CLAUDE.md  
**Condition**: `{{mode}} = 'full-scan'`

**Logic**:
```bash
# Encontrar pastas com > 5 arquivos de código
find . -type d \( -name "src" -o -name "components" -o -name "services" -o -name "domain" -o -name "features" -o -name "lib" -o -name "utils" -o -name "tests" -o -name "__tests__" \) | while read dir; do
  if [ "$dir" != "." ] && [ "$(find "$dir" -maxdepth 1 -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" 2>/dev/null | wc -l)" -gt 5 ]; then
    echo "📂 $dir ($(find "$dir" -maxdepth 1 -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" 2>/dev/null | wc -l) arquivos)"
  fi
done
```

---

## Mode 2: Feature-Driven

### 5. Feature Analysis
**Description**: Análise da feature implementada  
**Condition**: `{{mode}} = 'feature-driven'`

**Actions**:
1. **Ler o Plano**
   - Verificar existência do arquivo
   - Exibir primeiras 20 linhas

2. **Listar Arquivos Modificados**
   - Detectar mudanças via git
   - Identificar arquivos afetados

### 6. Identify Affected CLAUDE.mds
**Description**: Identificar CLAUDE.md afetados pela feature  
**Condition**: `{{mode}} = 'feature-driven'`

**Logic**:
```bash
# Para cada arquivo modificado, determinar CLAUDE.md relevantes
git diff --name-only origin/main...HEAD 2>/dev/null | while read file; do
  if [[ "$file" == *.ts ]] || [[ "$file" == *.tsx ]] || [[ "$file" == *.js ]] || [[ "$file" == *.jsx ]]; then
    dir=$(dirname "$file")
    echo "📄 $file → 📂 $dir"
    
    # Verificar CLAUDE.md no diretório
    if [ -f "$dir/CLAUDE.md" ]; then
      echo "  ✅ $dir/CLAUDE.md (existente)"
    else
      echo "  ➕ $dir/CLAUDE.md (a criar)"
    fi
    
    # Verificar CLAUDE.md pai
    parent_dir=$(dirname "$dir")
    if [ "$parent_dir" != "." ] && [ -f "$parent_dir/CLAUDE.md" ]; then
      echo "  ⬆️ $parent_dir/CLAUDE.md (pai)"
    fi
  fi
done
```

---

## Mode 3: Folder-Focused

### 7. Folder Analysis
**Description**: Análise profunda da pasta específica  
**Condition**: `{{mode}} = 'folder-focused'`

**Actions**:
1. **Verificar Existência da Pasta**
2. **Estatísticas da Pasta**:
   - Total de arquivos
   - Arquivos TS/TSX
   - Arquivos JS/JSX
   - Arquivos de teste
3. **Estrutura da Pasta**

### 8. Create Folder CLAUDE.md
**Description**: Criar/atualizar CLAUDE.md da pasta  
**Condition**: `{{mode}} = 'folder-focused'`

**Template Gerado**:
```markdown
# Regras - $FOLDER_NAME

> Herda de: $PARENT_CLAUDE
> Última atualização: $DATE | Modo: folder-focused

## Visão Geral

[Propósito e responsabilidades desta pasta]

## Estrutura Interna

```
$FOLDER_NAME/
├── [mapear estrutura real]
└── [outros subdiretórios]
```

## Padrões Específicos

### Organização de Arquivos
[convenções de onde colocar o quê]

### Naming Conventions
[específico desta pasta, se diferir do geral]

### Imports/Exports
[como importar daqui, como exportar daqui]

### Exemplos Representativos
```[linguagem]
// Exemplo 1: [tipo de arquivo comum]
[extrair código real da pasta]

// Exemplo 2: [outro tipo]
[extrair código real da pasta]
```

### Testes

[padrão de teste específico, se houver]

### Dependências
- Internas: [lista pastas/módulos que esta pasta usa]
- Externas: [libs específicas usadas aqui]

### NUNCA nesta pasta

[anti-patterns específicos]
```

---

## Validation and Preview

### 9. Show Preview
**Description**: Mostrar preview das mudanças

**Actions**:
1. **Listar Arquivos Principais**
2. **Mostrar Primeiras Linhas**
3. **Listar CLAUDE.md de Subdiretórios**

### 10. Await Approval
**Description**: Aguardar aprovação do usuário

**Message**:
```
📋 Workflow manage-ai-rules concluído!

Modo: {{mode}}
Arquivos CLAUDE.md identificados/criados:

[Listar arquivos aqui]

Deseja aplicar as mudanças?

Opções:
- [apply] - Aplicar todas as mudanças
- [edit] - Editar antes de aplicar
- [skip] - Pular esta etapa
- [cancel] - Cancelar workflow
```

---

## Final Report

### 11. Generate Report
**Description**: Gerar relatório final

**Report Structure**:
```
📊 Relatório Final - manage-ai-rules
==================================

Modo: {{mode}}
Data: $(date)

[Conteúdo específico por modo]

⚠ Ações sugeridas:
- Revisar seções críticas
- Testar com agentes de IA
- Manter atualizado com novas features
```

### 12. Suggest Commit
**Description**: Sugerir mensagem de commit

**Commands por Modo**:
- **full-scan**: `git add . && git commit -m "docs(ai): create CLAUDE.md rules for AI agents (full-scan)"`
- **feature-driven**: `git add . && git commit -m "docs(ai): update CLAUDE.md for feature: $FEATURE_NAME"`
- **folder-focused**: `git add . && git commit -m "docs(ai): create/update CLAUDE.md for $FOLDER_NAME module"`

## Usage Examples

### Full Scan
```bash
windsurf workflow run manage-ai-rules --mode full-scan
```

### Feature Driven
```bash
windsurf workflow run manage-ai-rules --mode feature-driven --plan plans/auth-system-plan.md
```

### Folder Focused
```bash
windsurf workflow run manage-ai-rules --mode folder-focused --folder src/domain
```

## Output Files

- `CLAUDE.md` (raiz, modo full-scan)
- `{folder}/CLAUDE.md` (subdiretórios relevantes)
- Relatório de execução

## Notes

- O workflow **NÃO** executa commits automaticamente
- Sempre pede aprovação antes de aplicar mudanças
- Gera templates baseados no código real do projeto
- Detecta automaticamente framework e linguagem
