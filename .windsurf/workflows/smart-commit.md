# Smart Commit Workflow

**Name**: Smart Commit Workflow  
**Description**: Intelligent commit message generation and execution with approval  
**Version**: 1.0

## Parameters

### Feature Plan Path (Optional)
- **Name**: feature_plan_path
- **Type**: string
- **Required**: false
- **Description**: Optional path to feature plan.md file (auto-searches in plans/ if not provided)

## Workflow Steps

### 1. Analyze Git Status
- `git status --short`
- `git status --porcelain`
- `git diff --name-only --cached`
- `git diff --name-only`
- `git ls-files --others --exclude-standard`

### 2. Find Feature Plan
- Search for plan.md in plans/ or features/ directories
- Read provided plan path if specified
- Handle case when no plan found

### 3. Read Commit Rules
- Check for CONTRIBUTING.md
- Read commit rules if available
- Default to conventional commits if no rules found

### 4. Analyze Changes
**Parallel Analysis**:
- Git diff statistics
- Code files (.ts, .js, .tsx, .jsx)
- Documentation files (.md, .txt, .json)
- Test files (.test., .spec.)
- TODO/FIXME/HACK items
- Debug statement changes

### 5. Determine Commit Type
Logic for commit type determination:
- `test` if only test files modified
- `docs` if only documentation
- `refactor` if TODOs or debug changes
- `feat` if feature plan indicates feature
- `fix` if bug-related
- Default: `chore`

Scope detection:
- `domain` for src/domain changes
- `infra` for src/infra changes
- `core` for src/core changes
- `test` for test changes

### 6. Generate Commit Message
Template-based generation:
- Extract title from feature plan or use defaults
- Limit title to 50 characters
- Include feature context if available
- Add breaking change section if needed

### 7. Prepare Commit Preview
Show:
- Proposed commit message
- List of included files
- File status (modified/new)
- Approval prompt

### 8. Request Commit Approval
User choices: y/n/edit

### 9. Handle Edit Request
If user chooses "edit":
- Prompt for custom commit message
- Show format suggestions
- Provide examples

### 10. Execute Commit (if approved)
- `git add .`
- `git commit -m "message"`
- Get commit hash
- Show confirmation

### 11. Suggest Multiple Commits
If user declines and >5 files:
- Suggest splitting by type
- Provide example commands
- Ask to retry

### 12. Commit Success Summary
Show:
- Commit hash
- Commit message
- File count
- Next steps (push, log)

### 13. Handle Commit Failure
Show:
- Error details
- Possible solutions
- Troubleshooting steps

## Completion

**Success Message**: 🎯 Smart commit workflow completed!  
**Artifacts**: Commit hash, commit message

## Error Handling

**Error Message**: ❌ Smart commit workflow encountered an error  
**Cleanup**: No cleanup needed for commit workflow

## Commit Type Logic

| Condition | Type | Scope |
|-----------|------|-------|
| Test files only | test | test |
| Docs only | docs | - |
| TODOs/debug | refactor | - |
| Feature plan | feat | - |
| Bug keywords | fix | - |
| Default | chore | - |

## Message Templates

### Feature Implementation
```
feat(scope): add new functionality

Feature description from plan
```

### Bug Fix
```
fix(scope): resolve specific issue

Bug details and fix description
```

### Refactoring
```
refactor(scope): improve code structure

Refactoring details and improvements
```

### Documentation
```
docs(scope): update documentation

Documentation changes summary
```

### Tests
```
test(scope): add/update tests

Test coverage improvements
```

### Default
```
chore: general maintenance

General updates and maintenance
```
