import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const docs = readFileSync(new URL('../src/content/docs/reference/cli.md', import.meta.url), 'utf8');
const reference = docs.split('## Detailed command reference')[1] ?? '';
const sections = new Map([...reference.matchAll(/^### tokensave ([\w -]+)\n([\s\S]*?)(?=^### |(?![\s\S]))/gm)].map(m => [m[1], m[2]]));
// The inventory is pinned to the CLI source snapshot used for this reference.
// Update it from the public parser when upgrading the documented CLI.
const commands = [
  'build-context', 'dotnet', 'graphify-export', 'scip-compare',
  'okf', 'okf validate', 'okf export', 'okf import', 'okf list', 'okf remove',
  'integrity-check', 'verify', 'grep', 'init', 'config', 'config benchmark',
  'tune', 'sync', 'status', 'tool', 'install', 'reinstall', 'uninstall', 'purge',
  'serve', 'servers', 'vuln-reachability', 'upgrade', 'channel', 'current-counter',
  'reset-counter', 'disable-upload-counter', 'enable-upload-counter', 'gitignore',
  'githooks', 'audit-edges', 'clean', 'doctor', 'cost', 'discover', 'bench', 'gain',
  'monitor', 'memory', 'state', 'state list', 'state prune', 'profile',
  'profile share', 'profile share status', 'profile share enable',
  'profile share disable', 'profile share preview', 'profile status',
  'profile enable', 'profile disable', 'profile report', 'profile analyze',
  'profile slow-queries', 'profile export', 'profile reset', 'quality-diff',
  'branch', 'branch list', 'branch add', 'branch remove', 'branch set-default',
  'branch removeall', 'branch gc', 'wipe', 'list',
];
test('all snapshot public CLI commands have unique reference sections and examples', () => {
  const headings = [...reference.matchAll(/^### tokensave ([\w -]+)$/gm)].map(m => m[1]);
  assert.equal(new Set(headings).size, headings.length, 'Duplicate command heading');
  assert.deepEqual([...headings].sort(), [...commands].sort());
  for (const command of commands) {
    const section = sections.get(command);
    assert.ok(section?.includes('**Example**'), command + ' is missing an example');
    assert.ok(section.includes('tokensave ' + command), command + ' is missing syntax');
  }
});
test('command index and nested-command links resolve to headings', () => {
  for (const [, anchor] of reference.matchAll(/\]\(#(tokensave-[\w-]+)\)/g)) {
    assert.ok(commands.some(c => 'tokensave-' + c.replaceAll(' ', '-') === anchor), 'Unresolved anchor: ' + anchor);
  }
});
