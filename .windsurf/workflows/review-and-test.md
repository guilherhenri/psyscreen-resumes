# Review and Test Workflow

**Name**: Review and Test Workflow  
**Description**: Comprehensive workflow for code refactoring, testing, and validation  
**Version**: 1.0

## Parameters

### Feature Plan Path (Required)
- **Name**: feature_plan_path
- **Type**: string
- **Required**: true
- **Description**: Path to the feature plan.md file

## Workflow Steps

### 1. Load Feature Plan
Read and analyze the feature plan from `{{feature_plan_path}}`

### 2. Analyze Modified Files
- Run `git status --porcelain`
- Run `git diff --name-only HEAD~1`
- Identify all changes

### 3. Refactor Analysis
Parallel analysis for:
- TODO/FIXME items in `src/`
- Debug statements (console.log/warn/error)
- File size analysis

### 4. Generate Refactor Suggestions
Create report with:
- Feature context
- Modified files list
- Refactoring opportunities
- Proposed micro-refactorings

### 5. Request Refactor Approval
Prompt user: yes/no/edit for refactoring changes

### 6. Apply Refactorings (if approved)
- Comment out debug statements
- Run `pnpm lint --fix`
- Show diff summary

### 7. Run Tests
Execute `pnpm test` with retry logic (max 2 attempts)

### 8. Analyze Test Failures (if any)
- Run verbose tests
- Generate failure analysis
- Attempt automatic fixes

### 9. Start Development Server
- Start `pnpm start:dev` in background
- Check port 3000 availability

### 10. Manual Verification Prompt
Ask user to verify:
- Feature functionality
- No visual regressions
- Performance
- Error handling

Options: done/kill

### 11. Stop Development Server (if requested)
Kill development server processes

### 12. Type Check Validation
- Run `pnpm check`
- Run `pnpm lint`

### 13. Fix Automatable Issues (if needed)
- Run `pnpm format`
- Run `pnpm lint --fix`
- Final type check

### 14. Generate Final Report
Comprehensive report with:
- Status overview table
- Required actions
- Technical summary
- File statistics

### 15. Display Final Report
- Show report to user
- Save to `.windsurf/review-report-{{timestamp}}.md`

## Completion

**Success Message**: 🎯 Review and Test workflow completed successfully!  
**Artifacts**: Review report, test results

## Error Handling

**Error Message**: ❌ Workflow encountered an error. Check logs for details.  
**Cleanup**: Kill development server if running
