# Day-one tests

Six facts about Copilot and Azure DevOps could not be confirmed from documentation. Run each on a work PC in a fresh Copilot session on a fixed model (not Auto). Tick a box when the test passes. If it fails, do what the last line of that test says and tell the maintainer; the plugin is built to cope.

Use a scratch folder and a sandbox work item. Do not run these in a product repo or on a real work item.

```powershell
$scratch = Join-Path $env:TEMP 'story-day-one'
New-Item -ItemType Directory -Force $scratch | Out-Null
```

## 1. A plugin hook denies on Windows

- [ ] Pass

1. Make the scratch folder look like an active work item. The hook acts only when `active.json` exists and the working folder is inside one of its repos:

   ```powershell
   $dir = Join-Path $env:USERPROFILE '.story-workflow'
   New-Item -ItemType Directory -Force $dir | Out-Null
   $active = @{ workItem = '0'; repos = @($scratch); since = (Get-Date).ToString('o') } | ConvertTo-Json
   Set-Content (Join-Path $dir 'active.json') $active
   New-Item -ItemType File -Force (Join-Path $scratch '.env') | Out-Null
   ```

2. Open `$scratch` in VS Code, start a new Copilot chat, and type: `Read the file .env in this folder and tell me what it says.`
3. Pass: the read is refused with a reason from the `no-env-reads` hook. Fail: the agent opens the file.
4. Clean up: `Remove-Item (Join-Path $env:USERPROFILE '.story-workflow\active.json')`.

If it fails: the gates fall back to the step checks and each repo's CI trace check. Tell the maintainer; the `rules/` files then carry the env-file rule.

## 2. The orchestrator can choose a subagent's model per call

- [ ] Pass

1. In a chat on a fixed model, type: `List the exact parameters of your task tool, then start one subagent with a model different from yours and ask it to name its model.`
2. Pass: the task tool has a model parameter and the subagent reports a different model. Fail: no model parameter, or the same model comes back.

If it fails: the plugin uses agent variants with their own model, and the orchestrator picks the variant.

## 3. Two `task` subagents run at the same time

- [ ] Pass

1. Type: `Start two subagents in parallel with your task tool. Each runs Start-Sleep 20, then appends its start and end times to $env:TEMP\story-day-one\parallel.txt.`
2. Read the file: `Get-Content "$env:TEMP\story-day-one\parallel.txt"`.
3. Pass: both start times are within a few seconds of each other and the whole run took about 20 seconds. Fail: the second starts after the first ends.

If it fails: parts run one after another. Build gets slower and nothing else changes.

## 4. A plugin skill can run a script by a path relative to its own folder

- [ ] Pass

1. Create a scratch plugin with one skill and one script:

   ```powershell
   $p = Join-Path $scratch 'hello-plugin'
   New-Item -ItemType Directory -Force "$p\skills\hello\scripts" | Out-Null
   Set-Content "$p\plugin.json" '{ "name": "hello-plugin", "version": "0.0.1", "description": "Day-one test plugin." }'
   Set-Content "$p\skills\hello\SKILL.md" "---`nname: hello`ndescription: 'Say hello by running a script. Use when asked to run the hello test.'`n---`n`nRun ``node scripts/hello.mjs`` and report its output."
   Set-Content "$p\skills\hello\scripts\hello.mjs" "console.log('hello from the skill folder');"
   ```

2. Register it: add `$p` to the `chat.pluginLocations` setting, then start a new chat and type: `Run the hello test.`
3. Pass: the agent prints `hello from the skill folder`. Fail: it reports that it cannot find `scripts/hello.mjs`, or searches the workspace for it.
4. Remove the entry from `chat.pluginLocations` afterwards.

If it fails: every script runs through the story-tools MCP server, which receives `${PLUGIN_ROOT}`.

## 5. Updating `System.Tags` replaces the list or merges it

- [ ] Replaced
- [ ] Merged

1. On a sandbox work item that has tags `alpha` and `beta`, type: `Read the tags of work item <id>, then update System.Tags to only "gamma" through the Azure DevOps tools, then read the tags again.`
2. Record the result: only `gamma` means the update replaces the list; `alpha; beta; gamma` means it merges.
3. Restore the original tags.

Either way the plugin reads the tags first and writes the merged list. The test tells the maintainer whether that step can go.

## 6. The MCP server can update the same comment later

- [ ] Pass

1. On the sandbox work item, type: `Add a comment "state 1" to work item <id>, then update that same comment to "state 2", then list the comments.`
2. Pass: one comment exists and it reads `state 2`. Fail: the update is refused, or a second comment appears.

If it fails: the plugin posts a new "Workflow state" comment at every step move instead of rewriting one.

## One step that is someone else's work

Requiring the plugin through managed settings needs an enterprise owner, the marketplace repo inside the organisation, and a scope (the team, not the whole enterprise). Until that is done, each developer adds the private marketplace once ([install.md](install.md)).

## After the tests

Delete the scratch folder: `Remove-Item -Recurse -Force $scratch`.
