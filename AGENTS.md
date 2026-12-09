# ShelfLife development

## Context Mode and development efficiency

- Start from `docs/PROJECT-STATUS.md` and the current phase checkpoint. After context compaction, retrieve only relevant decisions and source sections. Prefer project documentation to reconstructing conversations or repeatedly loading historical QA reports.
- Prefer Context Mode MCP for large files, command output, logs, API responses and test results. Use `ctx_execute`, `ctx_execute_file` when available (or the `file` argument to `ctx_execute`), `ctx_index` and `ctx_search` where appropriate. Filter and summarize in the subprocess before returning output. Search relevant sections and inspect only task-related files. Avoid loading node_modules, generated bundles or unrelated files.
- Never index credentials, API keys, authentication tokens, .env files or private production data. Select non-sensitive sources explicitly.
- Reuse existing architecture and completed implementations. Make targeted changes, avoid unnecessary dependencies and architectural changes, and work autonomously within authorized scope.
- Run targeted tests during implementation, affected regressions after fixes and the complete regression suite at milestone completion. Reuse verified evidence for unchanged successful suites. Save detailed logs locally, process large outputs with Context Mode and return concise summaries, failure details and final counts.
- Maintain a compact development checkpoint. Keep plans, progress updates and final reports concise. Avoid restating requirements or re-explaining the architecture.
- Never weaken assertions, fabricate results or skip necessary verification to conserve tokens. Security, reliability, functionality and code quality take priority.
