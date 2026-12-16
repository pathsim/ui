import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('a pinned copy detects drift and profile changes remove only managed files', (t) => {
	const root = mkdtempSync(join(tmpdir(), 'pathsim-ui-'));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	writeFileSync(join(root, 'package.json'), '{}');
	const target = join(root, 'src/lib/ui');
	const vendor = (...args) => execFileSync(process.execPath, [
		fileURLToPath(new URL('../vendor.js', import.meta.url)), root, ...args
	], { stdio: 'pipe' });
	vendor('docs');
	vendor('docs', '--check');
	writeFileSync(join(target, 'tokens.css'), 'modified');
	assert.throws(() => vendor('docs', '--check'), /Outdated UI files/);
	vendor('design');
	vendor('design', '--check');
	assert.ok(!existsSync(join(target, 'CodeBlock.svelte')));
	assert.ok(!existsSync(join(target, 'LICENSE-AGPL')));
	writeFileSync(join(target, 'local.css'), '');
	assert.throws(() => vendor('editor'), /unmanaged files/);
	assert.ok(existsSync(join(target, 'local.css')));
});
