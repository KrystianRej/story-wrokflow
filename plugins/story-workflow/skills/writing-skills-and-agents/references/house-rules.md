# House rules for every Markdown part

These apply to every skill, agent, rule and step file of the plugin.

- The reader is a Copilot agent on Claude Sonnet, on Windows, in PowerShell, without `rg`. Commands are PowerShell, `node`, `git` or `gh`. Searches use the editor's search tool or `git grep`.
- Each step ends in a result an agent can check.
- A `SKILL.md` is about 200 lines at most. Longer material goes to `references/`, and `SKILL.md` links it with the condition for reading it.
- One source of truth: a rule lives in one file and the others link to it.
- Use the generic names: the component library, the host app, the BFF, the upstream service, the upstream stub, the docs repo, the tracker, the work item. Write no product, service, host or company names, no decision IDs and no story IDs. The repo's own check (`tools/check-names.mjs`) lists the banned words.
- Plain prose: no em or en dashes, no bold label on every bullet, no "not X but Y", no closing one-liner that repeats the paragraph.
- Name tools the way Copilot calls them. A subagent runs through the `task` tool, so write "hand it to the `<agent>` agent".
- Check before you finish: read the file once as the agent that will follow it, and fix every sentence that offers two readings.
- Never write a path from a developer's own machine into a skill. Take paths from `~/.story-workflow/config.json`, the repo profile or the working folder.
