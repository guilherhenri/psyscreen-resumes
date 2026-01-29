# Create Feature Plan Workflow

**Name**: create-feature-plan  
**Description**: Comprehensive feature planning workflow that analyzes the codebase and creates detailed implementation plans. This workflow follows DDD principles and creates structured plans with phases, testing strategies, and risk assessments.  
**Version**: 1.0

## Input Configuration

- **Type**: interactive
- **Description**: Detailed feature description or path to .feature-spec.md file
- **Required**: true
- **Validation**: 
  - Minimum length: 50 characters
  - Message: "Feature description must be at least 50 characters long"

## Workflow Execution Context

### Analyze Directories
- `src/`
- `test/`
- `package.json`
- `tsconfig.json`
- `jest.config.ts`
- `jest.integration.config.ts`

### Include Patterns
- `**/*.ts`
- `**/*.json`
- `**/*.md`
- `**/*.yml`
- `**/*.yaml`

### Exclude Patterns
- `node_modules/**`
- `dist/**`
- `.git/**`
- `**/*.spec.ts`
- `**/*.d.ts`

## Workflow Steps

### 1. Analyze Codebase
**Description**: Deep analysis of existing codebase structure and patterns  
**Action**: analyze  
**Config**:
- Analysis type: comprehensive
- Focus areas:
  - architecture_patterns
  - naming_conventions
  - dependency_structure
  - testing_patterns
  - error_handling
  - event_driven_patterns

### 2. Extract Architecture Info
**Description**: Extract architectural decisions and patterns  
**Action**: extract  
**Targets**:
- domain_structure
- infrastructure_patterns
- communication_protocols
- data_flow
- module_organization

### 3. Identify Affected Files
**Description**: Identify files that will be affected by the feature  
**Action**: scan  
**Config**:
- Scan type: impact_analysis
- Base patterns:
  - `domain/**/*`
  - `application/**/*`
  - `infra/**/*`
  - `test/**/*`

### 4. Generate Feature Plan
**Description**: Generate comprehensive implementation plan  
**Action**: generate  
**Config**:
- Template: feature-plan-template
- Output file: `plans/{{feature_name}}-plan.md`
- Sections:
  - requirement_analysis
  - codebase_analysis
  - design_proposal
  - implementation_phases
  - testing_strategy
  - risk_mitigation
  - rollback_plan
  - pending_questions
  - implementation_checklist

## Output Configuration

- **Directory**: `plans`
- **Filename pattern**: `{{feature_name}}-plan.md`
- **Format**: markdown

## Validation Rules

### Required Sections
- Entendimento do Requisito
- Análise do Codebase Atual
- Design Proposto
- Implementação - Fases Incrementais
- Plano de Testes
- Riscos e Mitigações
- Rollback e Contingência
- Perguntas Pendentes
- Checklist de Implementação

### Content Rules
- no_code_implementation
- detailed_file_paths
- comprehensive_testing
- risk_assessment
- phase_separation

## Human Interaction Points

### Generate Feature Plan Step
- **Type**: approval
- **Message**: Feature plan generated. Please review and approve before proceeding with implementation.
- **Options**:
  - approve_and_proceed
  - request_changes
  - split_into_subplans

### Identify Affected Files Step
- **Type**: clarification
- **Message**: Found potential edge cases and integration points. Need clarification on requirements.

## Error Handling

### On Analysis Failure
- **Action**: retry_with_deeper_scan
- **Max retries**: 3

### On Template Generation Failure
- **Action**: fallback_to_basic_template
- **Message**: Using basic template due to generation issues

### On File Creation Failure
- **Action**: create_in_alternative_location
- **Fallback dir**: `tmp/plans`

## Post-Generation Actions

### Display Summary
- Show file location: true
- Show next steps: true
- Show approval required: true

### Create Git Branch Suggestion
- **Branch pattern**: `feature/{{feature_name}}`

### Suggest Commands
- `git checkout -b feature/{{feature_name}}`
- `git add plans/{{feature_name}}-plan.md`
- `git commit -m 'feat: Add implementation plan for {{feature_name}}'`

## Template Configuration

### Feature Plan Template

```markdown
# Plano de Implementação - {{feature_name}}

## 1. Entendimento do Requisito

- **Resumo**: {{requirement_summary}}
- **Objetivos técnicos**: {{technical_objectives}}
- **Objetivos de negócio**: {{business_objectives}}
- **Requisitos não-funcionais**: 
  - Performance: {{performance_requirements}}
  - Segurança: {{security_requirements}}
  - Escalabilidade: {{scalability_requirements}}

## 2. Análise do Codebase Atual

- **Arquivos afetados**: 
  {{affected_files_list}}

- **Padrões de arquitetura usados**: 
  {{architecture_patterns}}

- **Dependências identificadas**: 
  {{dependencies_list}}

- **Pontos de risco/acoplamento**: 
  {{coupling_points}}

## 3. Design Proposto

- **Arquitetura da solução**: 
  {{solution_architecture}}

- **Decisões de design e trade-offs**: 
  {{design_decisions}}

- **Diagrama textual**: 
  {{architecture_diagram}}

- **Padrões a serem aplicados**: 
  {{patterns_to_apply}}

## 4. Implementação - Fases Incrementais

{{implementation_phases}}

## 5. Plano de Testes

- **Testes unitários**: 
  {{unit_tests_plan}}

- **Testes de integração**: 
  {{integration_tests_plan}}

- **Testes E2E**: 
  {{e2e_tests_plan}}

- **Edge cases identificados**: 
  {{edge_cases_list}}

- **Como executar**: 
  {{test_execution_commands}}

## 6. Riscos e Mitigações

{{risks_and_mitigations}}

## 7. Rollback e Contingência

- **Como reverter mudanças**: 
  {{rollback_procedure}}

- **Checkpoints de git sugeridos**: 
  {{git_checkpoints}}

- **Plano B**: 
  {{fallback_plan}}

## 8. Perguntas Pendentes para o Desenvolvedor

{{pending_questions}}

## 9. Checklist de Implementação

{{implementation_checklist}}
```

## Metadata

- **Created by**: Windsurf Cascade
- **Version**: 1.0.0
- **Compatible with**: nestjs, typescript, ddd, event_driven
- **Tags**: planning, architecture, ddd, feature-development
