import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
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
	for (const profile of ['editor', 'pathview', 'landing', 'site', 'notebook', 'docs']) {
		vendor(profile);
		vendor(profile, '--check');
		for (const sheet of readdirSync(target).filter(file => file.endsWith('.css'))) {
			const css = readFileSync(join(target, sheet), 'utf8');
			for (const [, path] of css.matchAll(/@import\s+['"](\.\/[^'"]+)['"]/g)) {
				assert.ok(existsSync(join(target, path)), profile + '/' + sheet + ' imports ' + path);
			}
		}
		assert.ok(existsSync(join(target, 'ThemeToggle.svelte')));
		assert.ok(!existsSync(join(target, 'clipboard.ts')));
		for (const file of ['CodeBlock.svelte', 'CodeListing.svelte', 'CodePanel.svelte', 'python.ts', 'feedback.py', 'PackageCard.svelte']) {
			assert.equal(existsSync(join(target, file)), ['site', 'notebook', 'docs'].includes(profile), profile + '/' + file);
		}
		for (const file of ['NotebookCode.svelte', 'codemirror.ts', 'PythonCell.svelte', 'LiveOutput.svelte', 'pythonRuntime.ts', 'pythonWorker.ts', 'pythonTypes.ts', 'pyodideConfig.ts']) {
			assert.equal(existsSync(join(target, file)), ['notebook', 'docs'].includes(profile), profile + '/' + file);
		}
		assert.equal(existsSync(join(target, 'SplitPane.svelte')), profile === 'editor');
		for (const file of ['ColorPicker.svelte', 'panels.ts', 'ResizeHandle.svelte', 'ResizablePanel.svelte',
			'editor.css', 'FormField.svelte', 'DialogShell.svelte', 'ContextMenu.svelte', 'ConfirmationModal.svelte', 'confirmation.ts', 'dialogs.css', 'overlay.ts']) {
			assert.equal(existsSync(join(target, file)), ['editor', 'pathview'].includes(profile), profile + '/' + file);
		}
	}
	vendor('design');
	vendor('design', '--check');
	assert.ok(!existsSync(join(target, 'controls.css')));
	assert.ok(!existsSync(join(target, 'CodeBlock.svelte')));
	assert.ok(!existsSync(join(target, 'LICENSE-AGPL')));
	writeFileSync(join(target, 'local.css'), '');
	assert.throws(() => vendor('editor'), /unmanaged files/);
	assert.ok(existsSync(join(target, 'local.css')));
});

test('pin checks use local commits and distinguish profile evolution from drift', (t) => {
	const root = mkdtempSync(join(tmpdir(), 'pathsim-pin-'));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const project = join(root, 'consumer');
	const target = join(project, 'src/lib/ui');
	const script = join(root, 'vendor.js');
	const groups = join(root, 'profiles.json');
	const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: 'pipe' }).trim();
	const commit = () => {
		git('add', 'src', 'vendor.js');
		if (existsSync(groups)) git('add', 'profiles.json');
		git('commit', '--no-gpg-sign', '-qm', 'Fixture');
		return git('rev-parse', 'HEAD');
	};
	const vendor = (...args) => execFileSync(process.execPath, [script, project, ...args], { encoding: 'utf8', stdio: 'pipe' });
	const check = () => vendor('design', '--check-pin');
	git('init', '-q');
	git('config', 'user.name', 'Test');
	git('config', 'user.email', 'test@example.org');
	mkdirSync(join(root, 'src'));
	mkdirSync(project);
	writeFileSync(join(root, 'package.json'), '{"type":"module"}');
	writeFileSync(join(project, 'package.json'), '{}');
	writeFileSync(join(root, 'src/tokens.css'), 'original\n');
	writeFileSync(script, 'throw new Error("Historical scripts must never run.");');
	const legacy = commit();
	copyFileSync(new URL('../vendor.js', import.meta.url), script);
	writeFileSync(groups, JSON.stringify({ design: ['tokens.css'], site: ['@design'] }));
	commit();
	vendor('design');
	assert.doesNotMatch(check(), /available/);
	writeFileSync(join(root, 'src/tokens.css'), 'updated\n');
	writeFileSync(join(root, 'src/theme.ts'), '');
	writeFileSync(groups, JSON.stringify({ design: ['theme.ts'], site: ['@design'] }));
	const head = commit();
	assert.match(check(), new RegExp('available.*' + head));
	assert.throws(() => vendor('design', '--check'), /Outdated UI files/);
	assert.throws(() => vendor('site', '--check-pin'), /Wrong UI profile/);

	const css = join(target, 'tokens.css');
	const manifest = join(target, 'vendor.json');
	const pin = JSON.parse(readFileSync(manifest, 'utf8'));
	const change = fields => writeFileSync(manifest, JSON.stringify({ ...pin, ...fields }, null, 2) + '\n');
	writeFileSync(css, 'edited');
	assert.throws(check, /Pinned UI drift: tokens.css/);
	assert.equal(readFileSync(css, 'utf8'), 'edited');
	rmSync(css);
	change({ files: [] });
	assert.throws(check, /Pinned UI drift: tokens.css, vendor.json/);
	writeFileSync(css, 'original\r\n');
	change({ revision: '0'.repeat(40) });
	assert.throws(check, /Unknown local UI commit/);
	change({ revision: 'HEAD' });
	assert.throws(check, /Invalid UI revision/);
	change({ revision: legacy, files: [...pin.files, '../outside.css'] });
	assert.throws(check, /Invalid UI file list/);
	change({ revision: legacy });
	assert.match(check(), /predates profiles.json/);
});
