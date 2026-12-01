import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Fields come from the saved Agent Plugins specification (sections 5.3, 5.5 and 7.2) and the Copilot hooks reference ("Command hooks").
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pluginRoot = join(repoRoot, 'plugins', 'story-workflow');
const load = (...parts) => JSON.parse(readFileSync(join(repoRoot, ...parts), 'utf8'));
const plugin = load('plugins', 'story-workflow', 'plugin.json');
const mcp = load('plugins', 'story-workflow', 'mcp.json');
const hooks = load('plugins', 'story-workflow', 'com.github.copilot', 'hooks', 'hooks.json');
const marketplace = load('.github', 'plugin', 'marketplace.json');

test('[SW-FR-SHIP-1] plugin.json has the 1.0.0 plugin $schema and a valid name', () => {
  assert.equal(plugin.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  assert.match(plugin.name, /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/);
  assert.ok(plugin.name.length <= 64);
  assert.ok(!plugin.name.includes('--') && !plugin.name.includes('..'), plugin.name);
});

test('[SW-FR-SHIP-1] mcp.json has the 1.0.0 mcp $schema, no other top-level field, and a stdio type, a one-token command and only known fields on every server', () => {
  assert.equal(mcp.$schema, 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json');
  assert.deepEqual(Object.keys(mcp).sort(), ['$schema', 'mcpServers']);
  const servers = Object.entries(mcp.mcpServers);
  assert.ok(servers.length >= 1, 'at least one server is declared');
  for (const [name, server] of servers) {
    assert.equal(server.type, 'stdio', `${name} has a type`);
    assert.equal(typeof server.command, 'string', `${name} has a command`);
    assert.match(server.command, /^\S+$/, `${name}: command is one executable token`);
    assert.ok(!server.command.includes('${'), `${name}: command takes no placeholder`);
    for (const key of Object.keys(server)) assert.ok(['type', 'command', 'args', 'env', 'cwd'].includes(key), `${name} has the unknown field ${key}`);
    assert.ok((server.args ?? []).every((arg) => typeof arg === 'string'), `${name}: args are strings`);
  }
});

test('[SW-FR-SHIP-1] every hook in hooks.json has a version, a command type, a command or bash or powershell, and a script that exists', () => {
  assert.equal(hooks.version, 1);
  const events = Object.entries(hooks.hooks);
  assert.ok(events.length >= 1, 'at least one event is declared');
  for (const [event, entries] of events) {
    assert.ok(Array.isArray(entries) && entries.length >= 1, `${event} lists its hooks`);
    for (const entry of entries) {
      assert.equal(entry.type, 'command', `${event} entry has type command`);
      const line = entry.command ?? entry.bash ?? entry.powershell;
      assert.equal(typeof line, 'string', `${event} entry has a command, bash or powershell`);
      assert.ok(entry.timeoutSec === undefined || (Number.isInteger(entry.timeoutSec) && entry.timeoutSec > 0), `${event}: timeoutSec is a positive integer`);
      const script = /\$\{PLUGIN_ROOT\}\/([^"'\s]+)/.exec(line)?.[1];
      assert.ok(script, `${event}: the command names a script under PLUGIN_ROOT: ${line}`);
      assert.ok(existsSync(join(pluginRoot, script)), `${event}: ${script} exists`);
    }
  }
});

test('[SW-FR-SHIP-1] marketplace.json names the marketplace, its owner, and lists this plugin with its source folder and the same version', () => {
  assert.equal(typeof marketplace.name, 'string');
  assert.equal(typeof marketplace.owner?.name, 'string');
  const entry = marketplace.plugins.find((candidate) => candidate.name === plugin.name);
  assert.ok(entry, `the marketplace lists ${plugin.name}`);
  assert.equal(entry.version, plugin.version);
  assert.ok(existsSync(join(repoRoot, entry.source, 'plugin.json')), `${entry.source} holds the plugin`);
});
