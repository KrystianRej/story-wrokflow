# Failure modes and invariants

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FM-1 | If a hook cannot finish within 5 seconds, then it shall return `{}` rather than wait, so a slow repo never blocks a tool call. | CONTRACTS 9 | unit |
| SW-FM-2 | If `git show <commit>:<file>` fails for a red-recorded test (the commit is gone), then `lockViolations` shall report the file with the reason, so the developer re-records the red. | CONTRACTS 7 | unit |
| SW-FM-3 | If a tool call to the story-tools server throws, then the server shall answer that call with an error result and keep serving later calls. | CONTRACTS 10 | unit |
| SW-FM-4 | The scripts shall write only inside `~/.story-workflow/` and the working folder; no script writes into a product repo. | CONTRACTS 4 | unit |
