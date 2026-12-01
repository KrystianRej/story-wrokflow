# Constraints

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-C-1 | Limitation. The plugin shall target the Copilot harness in VS Code only; prompt files, `handoffs` and `runSubagent` are not used. | proposal sections 1 and 6 | review |
| SW-C-2 | Limitation. The plugin shall not set `model` in agent files. | proposal section 6 | review |
| SW-C-3 | External. A plugin MCP server is not told the workspace folder, so every repo-facing tool shall take an absolute `repoPath`. | research, copilot-cli issue 4234 | review |
| SW-C-4 | External. Text adapted from `mattpocock/skills` shall keep the MIT notice and a `source:` line naming the commit. | proposal section 4 | review |
