# Install

For a developer on Windows, in PowerShell. You need three things: the plugin, the Azure DevOps MCP server, and a fixed model for the main chat.

## 1. The plugin

Pick one install surface, the editor or the Copilot CLI. The two keep separate plugin inventories, so manage the plugin from the one you installed it in.

### Required by your organisation

If an enterprise owner has required the plugin through managed settings, you do nothing. Copilot installs or updates it at the start of each session, and it is enabled for that session only. The owner sets, in managed settings:

- `enabledPlugins` with `"story-workflow@story-workflow-marketplace": true`
- `extraKnownMarketplaces` with the private marketplace repo

This needs an enterprise account and the marketplace repo inside the organisation. Until it is done, use one of the two routes below.

### Added once from the private marketplace

Editor: add the marketplace repo to the `chat.plugins.marketplaces` user setting as `<owner>/<repo>`, then install `story-workflow` from the Agent Customizations editor. You need read access to the repo, and signing in to GitHub is required (organisation membership alone does not give it). Run `Chat: Update Plugins` to update, or turn on `extensions.autoUpdate`.

Copilot CLI:

```powershell
copilot plugin marketplace add <owner>/<repo>
copilot plugin install story-workflow@story-workflow-marketplace
copilot plugin update
```

VS Code also reads plugins the CLI installed under `~/.copilot/installed-plugins/`.

## 2. The Azure DevOps MCP server

Add the remote server to your user-level MCP configuration (not the plugin; a plugin cannot hold a per-organisation URL):

```json
{
  "type": "http",
  "url": "https://mcp.dev.azure.com/<organization>",
  "headers": { "X-MCP-Toolsets": "wit" }
}
```

Replace `<organization>` with your Azure DevOps organisation. The first call opens a Microsoft Entra sign-in, and every write carries your own identity and permissions. The organisation must be backed by an Entra tenant.

## 3. First run

Open the folder of any product repo in VS Code and type `/story <work-item-id>`. The first run writes `%USERPROFILE%\.story-workflow\config.json`:

```json
{ "docsRepoPath": "C:\\path\\to\\docs-repo", "workRoot": "C:\\Users\\<you>\\.story-workflow\\work" }
```

`docsRepoPath` is the path of your local clone of the docs repo, where repo profiles live. `workRoot` is the working folder for each work item; point it at a OneDrive folder to carry state across PCs. Check the file:

```powershell
Get-Content "$env:USERPROFILE\.story-workflow\config.json"
```

## 4. Fix the model

Run the main chat on a fixed model, not Auto. On Auto, subagents ignore their own model and use the session model.

## 5. Check it

Before you rely on the hooks, run the checks in [day-one-tests.md](day-one-tests.md).
