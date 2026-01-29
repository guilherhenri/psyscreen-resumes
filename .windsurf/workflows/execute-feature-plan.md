# Execute Feature Plan Workflow

**Name**: execute-feature-plan  
**Description**: Comprehensive workflow for implementing features following approved plans. This workflow provides maximum safety, human control, and code quality through iterative micro-step implementation with automatic testing and rollback capabilities.  
**Version**: 1.0

## Input Configuration

- **Type**: flexible
- **Description**: Path to plan file (ex: plans/auth-system-plan.md) OR feature name (auto-searches in plans/)
- **Required**: true
- **Validation**:
  - Plan file must exist in plans/ directory
  - Plan file must contain all required sections

## Workflow Execution Context

### Project Configuration Detection
- **Package manager**: pnpm (npm, yarn, pnpm, bun)
- **Framework**: auto-detect (nestjs, nextjs, express, etc)
- **Test framework**: auto-detect (jest, vitest, mocha, etc)
- **Language**: typescript

### Directory Structure
- **Source dir**: src
- **Test dir**: test
- **Plans dir**: plans
- **Windsurf dir**: .windsurf

### Git Configuration
- **Branch pattern**: feature/{{feature_name}}
- **Commit convention**: conventional
- **Auto checkpoint**: true

### Testing Configuration
- **Run unit tests**: true
- **Run integration tests**: true
- **Run e2e tests**: false
- **Coverage threshold**: 80

### Quality Gates
- **Lint required**: true
- **Typecheck required**: true
- **Build required**: true
- **Tests required**: true

## Workflow Steps

### 1. Preparation Phase
**Description**: Initial setup and plan validation

#### Actions:
- **Load and Parse Plan**: Read and completely parse the plan file
  - Validate sections: true
  - Required sections:
    - Entendimento do Requisito
    - Análise do Codebase Atual
    - Design Proposto
    - Implementação - Fases Incrementais
    - Plano de Testes
    - Riscos e Mitigações
    - Rollback e Contingência
    - Checklist de Implementação

- **Create Feature Branch**: Create git branch for the feature
  - Branch name: feature/{{feature_name}}
  - Base branch: main

- **Initial Commit**: Make initial commit
  - Message: chore: start implementation of {{feature_name}}

- **List Phases**: Extract and display all phases from the plan
  - Output format: numbered_list

- **Phase Selection**: Ask user which phase to start with
  - Options: Fase 1, Fase 2, Fase 3, Fase 4, Fase 5, Custom phase number

### 2. Implementation Loop
**Description**: Iterative implementation by phases

#### Actions:
- **Phase Preparation**: Prepare for current phase implementation
  - Show summary: true
  - Analyze existing files: true
  - Create checkpoint: true

- **Break Phase into Micro Steps**: Divide phase into atomic micro-steps
  - Max files per step: 3
  - Step types:
    - create_structure
    - add_interfaces
    - implement_methods
    - add_validations
    - write_unit_tests
    - write_integration_tests
  - Show preview: true

- **Micro Step Approval**: Ask for approval of micro-step division
  - Options: approve, modify, regenerate

### 3. Micro Step Execution Loop
**Description**: Execute each micro-step with full control loop

#### Actions:
- **Generate Code**: Generate clean code following project patterns
  - Follow cursor rules: true
  - Include comments: true
  - Generate tests: true
  - Show diff: true

- **Wait for Approval**: Wait for explicit human approval
  - Message: Diff gerado acima. Opções: [apply] [edit] [skip] [rollback]
  - Options: apply, edit, skip, rollback
  - Required: true

- **Run Quality Checks**: Run linting, type-check, and tests
  - Checks: lint, typecheck, unit_tests, build
  - Fail fast: false

- **Auto Correction Loop**: Auto-correct failures with surgical fixes
  - Max attempts: 3
  - Show fix diff: true
  - Require approval: true

- **Commit Micro Step**: Commit successful micro-step
  - Message pattern: [type]: [short description of micro-step]
  - Types: feat, fix, refactor, test, chore

- **Update Progress**: Update progress and continue to next micro-step
  - Show completion: true
  - Continue loop: true

### 4. Phase Completion
**Description**: Complete current phase and prepare for next

#### Actions:
- **Run Full Test Suite**: Run complete test suite
  - Suite: full
  - Coverage: true

- **Update Plan Progress**: Mark phase as completed in plan.md
  - Pattern: [ ] Fase {{current_phase}}
  - Replacement: [x] Fase {{current_phase}} completa e testada

- **Phase Commit**: Commit phase completion
  - Message: chore: complete phase {{current_phase}} - {{phase_name}}

- **Next Phase Prompt**: Ask whether to continue to next phase
  - Options: continue, pause, finish

### 5. Finalization
**Description**: Complete implementation and generate summary

#### Actions:
- **Final Quality Checks**: Run all quality checks one final time
  - Checks: lint, typecheck, unit_tests, integration_tests, build, coverage

- **Update Documentation**: Update README and other documentation
  - Update readme: true
  - Update api docs: true
  - Update changelog: true

- **Final Documentation Commit**: Commit documentation updates
  - Message: docs: update documentation for {{feature_name}}

- **Generate Implementation Summary**: Generate comprehensive implementation summary
  - Include:
    - completed_phases
    - created_files
    - modified_files
    - added_tests
    - coverage_stats
    - commit_list
    - plan_adjustments
    - next_steps
  - Format: markdown

## Control Commands

| Command | Description | Action |
|---------|-------------|--------|
| apply | Apply the shown diff | apply_diff |
| edit | Allow manual editing before applying | enable_edit_mode |
| skip | Skip current micro-step | skip_step |
| rollback | Rollback to last commit | git_reset_hard |
| pause | Pause execution and save state | save_state |
| resume | Resume from saved state | load_state |
| status | Show current progress | show_status |
| next-phase | Skip to next phase | skip_to_next_phase |
| cancel | Abort and rollback completely | abort_and_rollback |

## State Persistence

- **File**: .windsurf/execution-state.json
- **Format**: json
- **Save points**:
  - after_phase_completion
  - after_micro_step
  - on_pause
  - on_error

### State Schema
- feature: string
- currentPhase: number
- currentMicroStep: number
- completedSteps: array
- failedAttempts: array
- totalCommits: number
- testsStatus: string
- lastUpdate: datetime
- branchName: string
- planFilePath: string

## Quality Rules (ABSOLUTE)

### Human Control
- NEVER apply changes without explicit approval
- NEVER skip tests even if seems trivial
- NEVER make unplanned refactors without asking
- ALWAYS show complete diff before apply
- ALWAYS pause after each micro-step
- ALWAYS run tests after each apply

### Code Quality
- Follow EXACTLY existing project patterns
- Use same naming, folder structure, imports
- Maintain architecture consistency (DDD, Clean Arch)
- Add only necessary code - no over-engineering
- Clean, readable, non-duplicated code

### Testing
- Create tests for EVERY new method/function
- Cover happy path + edge cases from plan
- Tests must pass BEFORE proceeding
- If test fails 3x, escalate to human

### Git Commits
- Small and frequent commits (1 per successful micro-step)
- Descriptive messages following Conventional Commits
- Create checkpoints before risky changes
- Easy rollback to any point

## Tool Integration

### Package Manager Detection
- Check lockfile: [package-lock.json, yarn.lock, pnpm-lock.yaml, bun.lockb]
- Fallback to pnpm: true

### Framework Detection
- Check dependencies: [@nestjs/core, next, express, fastify]
- Check config: [nest-cli.json, next.config.js]

### Test Framework Detection
- Check dev dependencies: [jest, vitest, mocha]
- Check config: [jest.config.ts, vitest.config.ts]

### Monorepo Support
- Detect workspace: [pnpm-workspace.yaml, lerna.json, nx.json]
- Handle multiple packages: true

## Error Handling

### On Plan Validation Failure
- **Action**: show_validation_errors
- **Recovery**: fix_plan_or_abort

### On Branch Creation Failure
- **Action**: switch_to_existing_branch
- **Recovery**: continue_with_warning

### On Quality Check Failure
- **Action**: enter_auto_correction_loop
- **Max attempts**: 3
- **Recovery**: escalate_to_human

### On Git Operation Failure
- **Action**: stash_changes_and_retry
- **Recovery**: manual_intervention_required

### On File Creation Failure
- **Action**: check_permissions_and_retry
- **Recovery**: create_in_alternative_location

## Output Configuration

- **Execution log**: .windsurf/execution.log
- **Progress display**: real_time
- **Summary format**: markdown

## Implementation Summary Template

```markdown
## Resumo da Implementação - {{feature_name}}

- ✓ Fases completadas: {{completed_phases}}/{{total_phases}}
- ✓ Arquivos criados: {{created_files_list}}
- ✓ Arquivos modificados: {{modified_files_list}}
- ✓ Testes adicionados: {{test_count}}
- ✓ Coverage: {{coverage_percentage}}%
- ✓ Commits: {{commit_count}} ({{commit_list}})
- ⚠ Ajustes feitos ao plano original: {{plan_adjustments}}
- 📋 Próximos passos sugeridos: {{next_steps}}

### Detalhes da Implementação

#### Fases Implementadas
{{phases_details}}

#### Métricas de Qualidade
- Lint: {{lint_status}}
- TypeCheck: {{typecheck_status}}
- Build: {{build_status}}
- Testes Unitários: {{unit_tests_status}}
- Testes de Integração: {{integration_tests_status}}

#### Tempo de Execução
- Início: {{start_time}}
- Fim: {{end_time}}
- Duração total: {{total_duration}}
```

## Metadata

- **Created by**: Windsurf Cascade
- **Version**: 1.0.0
- **Compatible with**: nestjs, typescript, ddd, event_driven, pnpm, jest
- **Tags**: implementation, feature-development, quality-gates, human-control, iterative-development
