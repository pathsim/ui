import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const design = ['LICENSE-MIT', 'tokens.css', 'navigation.css', 'theme.ts'];
const controls = [...design, 'Icon.svelte', 'Tooltip.svelte', 'ThemeToggle.svelte', 'controls.css'];
const panels = [...controls, 'buttons.css', 'ColorPicker.svelte', 'panels.ts', 'ResizeHandle.svelte', 'ResizablePanel.svelte', 'editor.css', 'FormField.svelte', 'dialogs.css', 'overlay.ts', 'DialogShell.svelte', 'ContextMenu.svelte', 'ConfirmationModal.svelte', 'confirmation.ts'];
const landing = [...controls, 'Header.svelte', 'Footer.svelte', 'Sidebar.svelte', 'Drawer.svelte', 'themeStore.ts', 'ActionLinks.svelte', 'CopyButton.svelte', 'InstallCard.svelte', 'content.css'];
const site = [...landing, 'buttons.css', 'LICENSE-AGPL', 'site.css', 'CodeBlock.svelte', 'codemirror.ts'];
const profiles = {
	design, landing, site,
	editor: [...panels, 'SplitPane.svelte'],
	pathview: [...panels, 'docstringHtml.ts'],
	docs: [...site, 'clipboard.ts', 'docstringHtml.ts']
};

const [project, profile, mode] = process.argv.slice(2);
if (!project || !Object.hasOwn(profiles, profile) || (mode && mode !== '--check')) {
	throw new Error('Usage: node vendor.js <project> <' + Object.keys(profiles).join('|') + '> [--check]');
}
const target = resolve(project, 'src/lib/ui');
if (!existsSync(resolve(project, 'package.json')) || target === join(root, 'src')) {
	throw new Error('Pass the consumer directory that contains package.json.');
}
if (git('status', '--porcelain', '--', 'src', 'vendor.js')) {
	throw new Error('Commit UI changes before updating consumers.');
}

const manifest = 'vendor.json';
const files = profiles[profile];
const revision = git('rev-parse', 'HEAD');
const metadata = { source: 'https://github.com/pathsim/ui', revision, profile, files };
const expected = new Map(files.map(name => [name, readFileSync(join(root, 'src', name), 'utf8').replaceAll('\r\n', '\n')]));
expected.set(manifest, JSON.stringify(metadata, null, 2) + '\n');

const existing = existsSync(target) ? readdirSync(target) : [];
const read = name => readFileSync(join(target, name), 'utf8').replaceAll('\r\n', '\n');
const old = existing.includes(manifest) ? JSON.parse(read(manifest)) : null;
if (existing.length && (old?.source !== metadata.source ||
	existing.some(name => name !== manifest && !old.files.includes(name)))) {
	throw new Error('The target contains unmanaged files: ' + target);
}

const stale = existing.filter(name => !expected.has(name));
const changed = [...expected].filter(([name, text]) => !existing.includes(name) || read(name) !== text);
if (mode === '--check') {
	if (stale.length || changed.length) {
		throw new Error('Outdated UI files: ' + [...stale, ...changed.map(([name]) => name)].join(', '));
	}
} else {
	mkdirSync(target, { recursive: true });
	for (const [name, text] of changed) writeFileSync(join(target, name), text);
	for (const name of stale) unlinkSync(join(target, name));
}
console.log(`${profile} at ${revision} in ${target}`);
