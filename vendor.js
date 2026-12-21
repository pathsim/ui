import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const git = (...args) => execFileSync('git', args, {
	cwd: root, encoding: 'utf8', stdio: 'pipe',
	env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '', GIT_NO_REPLACE_OBJECTS: '1' }
});
const source = 'https://github.com/pathsim/ui';
const manifest = 'vendor.json';
const profiles = JSON.parse(readFileSync(join(root, 'profiles.json'), 'utf8'));
const names = Object.keys(profiles).filter(name => !name.startsWith('_'));

function expand(groups, name) {
	if (!Object.hasOwn(groups, name)) throw new Error('Unknown UI profile or group: ' + name);
	return groups[name].flatMap(file => file.startsWith('@') ? expand(groups, file.slice(1)) : file);
}

const [project, profile, mode] = process.argv.slice(2);
const pinned = mode === '--check-pin';
if (!project || !names.includes(profile) || (mode && mode !== '--check' && !pinned)) {
	throw new Error('Usage: node vendor.js <project> <' + names.join('|') + '> [--check|--check-pin]');
}
const target = resolve(project, 'src/lib/ui');
if (!existsSync(resolve(project, 'package.json')) || target === join(root, 'src')) {
	throw new Error('Pass the consumer directory that contains package.json.');
}
if (!pinned && git('status', '--porcelain', '--', 'src', 'vendor.js', 'profiles.json')) {
	throw new Error('Commit UI changes before updating consumers.');
}

for (const path of ['src', 'src/lib', 'src/lib/ui']) {
	const dir = resolve(project, path);
	if (lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Unexpected link: ' + dir);
}
const existing = existsSync(target) ? readdirSync(target, { withFileTypes: true }).map(entry => {
	if (!entry.isFile()) throw new Error('Unexpected UI entry: ' + entry.name);
	return entry.name;
}) : [];
const read = name => readFileSync(join(target, name), 'utf8').replaceAll('\r\n', '\n');
const old = existing.includes(manifest) ? JSON.parse(read(manifest)) : null;
if (pinned && old?.source !== source) throw new Error('Missing or invalid UI pin in ' + target);
if (pinned && old.profile !== profile) throw new Error('Wrong UI profile: expected ' + profile + ', found ' + old.profile);
if (existing.length && (old?.source !== source || !Array.isArray(old.files) ||
	existing.some(name => name !== manifest && !old.files.includes(name)))) {
	throw new Error('The target contains unmanaged files: ' + target);
}

const blob = (revision, path) => git('cat-file', 'blob', revision + ':' + path);

function pinnedFiles({ revision, profile, files }) {
	if (typeof revision !== 'string' || !/^[0-9a-f]{40}$/.test(revision)) throw new Error('Invalid UI revision.');
	let commit;
	try {
		commit = git('rev-parse', '--verify', revision + '^{commit}').trim();
	} catch {
		throw new Error('Unknown local UI commit: ' + revision);
	}
	if (commit !== revision) throw new Error('Expected a UI commit ID: ' + revision);
	const tree = git('ls-tree', '-r', '--name-only', revision, '--', 'profiles.json', 'src').split('\n');
	if (tree.includes('profiles.json')) {
		files = expand(JSON.parse(blob(revision, 'profiles.json')), profile);
	} else {
		// Earlier versions defined profiles in executable code. Only verify the listed files.
		console.log('This commit predates profiles.json. Only vendor.json specifies profile membership.');
	}
	if (!files.length || new Set(files).size !== files.length || files.some(name =>
		typeof name !== 'string' || !/^[\w-]+(?:\.[\w-]+)*$/.test(name) || !tree.includes('src/' + name))) {
		throw new Error('Invalid UI file list at ' + revision);
	}
	return files;
}

const head = git('rev-parse', 'HEAD').trim();
const revision = pinned ? old.revision : head;
const files = pinned ? pinnedFiles(old) : expand(profiles, profile);
const metadata = { source, revision, profile, files };
const expected = new Map(files.map(name => {
	const text = pinned ? blob(revision, 'src/' + name) : readFileSync(join(root, 'src', name), 'utf8');
	return [name, text.replaceAll('\r\n', '\n')];
}));
expected.set(manifest, JSON.stringify(metadata, null, 2) + '\n');

const stale = existing.filter(name => !expected.has(name));
const changed = [...expected].filter(([name, text]) => !existing.includes(name) || read(name) !== text);
if (mode) {
	if (stale.length || changed.length) {
		const message = pinned ? 'Pinned UI drift: ' : 'Outdated UI files: ';
		throw new Error(message + [...stale, ...changed.map(([name]) => name)].join(', '));
	}
} else {
	mkdirSync(target, { recursive: true });
	for (const [name, text] of changed) writeFileSync(join(target, name), text);
	for (const name of stale) unlinkSync(join(target, name));
}
console.log(`${profile} at ${revision} in ${target}`);
if (pinned && revision !== head) {
	console.log('A different UI revision is available at HEAD: ' + head);
}
