import test from 'node:test';
import assert from 'node:assert/strict';
import { createTheme } from '../src/theme.ts';

test('server rendering can read a theme without a DOM', () => {
	assert.equal(createTheme('theme').get(), 'dark');
});

test('URL, saved preference and system settings have decreasing precedence', (t) => {
	const saved = new Map([['theme', 'light']]);
	globalThis.window = {
		location: { href: 'https://example.test/?theme=dark' },
		localStorage: {
			getItem: (key) => saved.get(key),
			setItem: (key, value) => saved.set(key, value)
		},
		matchMedia: () => ({ matches: true })
	};
	globalThis.document = { documentElement: { dataset: {} } };
	t.after(() => { delete globalThis.window; delete globalThis.document; });

	const theme = createTheme('theme');
	assert.equal(document.documentElement.dataset.theme, 'dark');
	window.location.href = 'https://example.test/?theme=invalid';
	assert.equal(createTheme('theme').get(), 'dark');
	assert.equal(createTheme('pathview-theme').get(), 'light');

	Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
	const embedded = createTheme('theme');
	const seen = [];
	const stop = embedded.subscribe(value => seen.push(value));
	embedded.toggleWithTransition();
	stop();
	assert.equal(document.documentElement.dataset.theme, 'dark');
	embedded.toggle();
	assert.deepEqual(seen, ['light', 'dark']);
});
