# Contributing Guidelines

## 📝 Commit Message Standards

### 1. Conventional Commits Structure

```
<tipo>(<escopo>): <descrição curta>

<descrição detalhada, se necessário>

<footer: metadados, se necessário>
```

### 2. Tipos de Commit

- **feat**: Nova funcionalidade (ex: adicionar nova API)
- **fix**: Correção de bug
- **docs**: Atualizações na documentação
- **style**: Mudanças de formatação/estilo (sem alteração de lógica)
- **refactor**: Refatoração de código (sem funcionalidades ou correções)
- **test**: Adição ou modificação de testes
- **chore**: Tarefas de manutenção (ex: atualizar dependências)
- **build**: Alterações no sistema de build ou ferramentas
- **ci**: Mudanças no pipeline de CI/CD
- **perf**: Melhorias de desempenho

### 3. Regras Obrigatórias

#### Commits Atômicos

- Cada commit = uma única mudança lógica
- Evite múltiplas alterações não relacionadas no mesmo commit
- Ex: não misturar correção de bug com nova funcionalidade

#### Formato da Mensagem

- **Título**: Máximo 50 caracteres, modo imperativo
- **Descrição detalhada**: Quebrar linhas em 72 caracteres
- **Idioma**: Consistente (inglês preferencial para projetos internacionais)

#### Clareza Específica

- ✅ `feat(auth): adiciona login com OAuth 2.0`
- ❌ `fix bug` ou `update`
- Use modo imperativo: "Adiciona" não "Adicionando"

#### Referência a Issues

- Vincule sempre que possível: `Closes #123` ou `Related to #123`
- Inclua metadados relevantes: `Reviewed-by: @user`

### 4. Exemplo Completo

```
feat(auth): adiciona login com OAuth 2.0

- Implementa fluxo de autenticação com Google OAuth.
- Adiciona validação de tokens no backend.
- Inclui testes unitários para o endpoint /login.

Closes #45
Reviewed-by: @john.doe
```

### 5. Para Desenvolvedores IA

Ao gerar commits:

1. Analise as mudanças no diff
2. Identifique o tipo principal (feat/fix/refactor/etc)
3. Determine o escopo (auth/database/api/etc)
4. Escreva título imperativo e específico
5. Adicione descrição se a mudança for complexa
6. Referencie issues quando aplicável

**Exemplo para agentes:**

- Mudar validação de email → `feat(auth): melhora validação de email`
- Corrigir bug de upload → `fix(upload): corrige erro em arquivos grandes`
- Adicionar testes → `test(documents): cobre casos de uso de extração`
