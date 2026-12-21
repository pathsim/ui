import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const feedback = readFileSync(new URL('../src/feedback.py', import.meta.url), 'utf8').trimEnd().replaceAll('\r\n', '\n');

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('the properties dialog owns focus until its color picker opens', async ({ page }) => {
	const opener = page.getByRole('button', { name: 'Block properties' });
	const dialog = page.getByRole('dialog', { name: 'Block properties' });
	const picker = page.getByRole('button', { name: 'Change color' });
	const input = page.getByRole('textbox', { name: 'Name' });
	await opener.click();
	await expect(dialog).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await expect(input).toBeFocused();
	await expect(input).toHaveAccessibleDescription('The name appears on the block.');
	await page.keyboard.press('Tab');
	await expect(picker).toBeFocused();
	await page.keyboard.press('Enter');
	const swatches = page.getByRole('dialog', { name: 'Choose color' });
	await expect(swatches.getByRole('button', { name: 'Default' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(swatches).toBeHidden();
	await expect(picker).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(opener).toBeFocused();
});

test('the keyboard can open a confirmation from the menu and cancel it', async ({ page }) => {
	const menu = page.getByRole('button', { name: 'Context menu' });
	await menu.click();
	await expect(page.getByRole('menuitem', { name: 'Properties' })).toBeFocused();
	await page.keyboard.press('End');
	await page.keyboard.press('Enter');
	const confirmation = page.getByRole('alertdialog');
	await expect(confirmation.getByRole('button', { name: 'Reset' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(confirmation).toBeHidden();
	await expect(page.getByRole('menu')).toBeHidden();
});

test('the mobile drawer closes and the card header spans the command', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	const drawer = page.getByRole('dialog', { name: 'PathSim UI' });
	await expect(drawer).toBeVisible();
	await drawer.getByText('Installation and code').click();
	await expect(drawer).toBeHidden();
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	await drawer.getByText('Installation and code').click();
	await expect(drawer).toBeHidden();
	const card = page.getByRole('button', { name: 'Copy pip command' });
	await expect(card).toBeInViewport();
	const header = await card.locator('.panel-header').boundingBox();
	expect(header.width).toBe(await card.evaluate(node => node.clientWidth));
	await page.evaluate(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: async text => { window.copied = text; } }
		});
	});
	await card.click();
	expect(await page.evaluate(() => window.copied)).toBe('pip install pathsim');
	await expect(card.getByText('Copied!')).toBeAttached();
});

test('compact controls and theme changes preserve the current example', async ({ page }) => {
	await page.goto('/?theme=dark');
	const toggle = page.getByRole('button', { name: 'Toggle theme' });
	await page.getByRole('button', { name: 'Events', exact: true }).click();
	await page.getByRole('button', { name: 'Compact' }).click();
	await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');
	await toggle.click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await expect(page.getByRole('button', { name: 'Events', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('only the most recent copy attempt controls the tooltip', async ({ page }) => {
	await page.evaluate(() => {
		window.writes = [];
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: () => new Promise((resolve, reject) => window.writes.push({ resolve, reject })) }
		});
	});
	const card = page.getByRole('button', { name: 'Copy pip command' });
	await card.click();
	await card.click();
	await page.evaluate(() => window.writes[1].reject(new Error('Denied')));
	await expect(page.getByRole('tooltip')).toHaveText('Copy failed');
	await page.evaluate(() => window.writes[0].resolve());
	await expect(card.locator('[aria-live]')).toHaveText('Copy failed');
	await page.keyboard.press('Escape');
	await expect(page.getByRole('tooltip')).toBeHidden();
});

test('the mobile drawer releases focus without scrolling the document', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 640 });
	const menu = page.getByRole('button', { name: 'Menu', exact: true });
	const drawer = page.getByRole('dialog', { name: 'PathSim UI' });
	const main = page.getByRole('main');
	await main.evaluate(node => { node.scrollTop = node.scrollHeight / 2; });
	const offset = await main.evaluate(node => node.scrollTop);
	expect(offset).toBeGreaterThan(0);
	await menu.click();
	await expect(drawer.getByRole('button', { name: 'Close menu' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(menu).toBeFocused();
	expect(await main.evaluate(node => node.scrollTop)).toBe(offset);
	await menu.click();
	await expect(drawer).toBeVisible();
	await page.setViewportSize({ width: 1024, height: 768 });
	await expect(drawer).toBeHidden();
	await page.setViewportSize({ width: 390, height: 640 });
	await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('package actions reveal the description and placeholders stay inert', async ({ page }) => {
	const description = page.getByText('Build and simulate block diagrams.');
	await expect(description).toBeHidden();
	await page.getByRole('link', { name: 'PathSim Docs' }).focus();
	await expect(description).toBeVisible();
	const placeholder = page.getByText('Coming soon');
	const style = () => placeholder.evaluate(node => {
		const { borderColor, boxShadow } = getComputedStyle(node);
		return { borderColor, boxShadow };
	});
	const idle = await style();
	await placeholder.hover();
	await placeholder.evaluate(node => Promise.all(node.getAnimations().map(anim => anim.finished)));
	expect(await style()).toEqual(idle);
});

test('the example fits a narrow screen and copies without line numbers', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	const example = page.locator('#content .notebook-cell pre');
	expect(await example.locator('code').textContent()).toBe(feedback);
	expect(await example.evaluate(node => node.scrollWidth - node.clientWidth)).toBe(0);
	await page.evaluate(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: async text => { window.copied = text; } }
		});
	});
	const copy = page.getByRole('button', { name: 'Copy code' });
	await copy.first().click();
	expect(await page.evaluate(() => window.copied)).toBe(feedback);

	const cell = page.locator('#content .cm-content');
	await cell.click();
	await page.keyboard.press('Control+End');
	await page.keyboard.type('2');
	await page.keyboard.press('Control+Shift+Enter');
	await expect(page.locator('#content output')).toHaveText('Run');
	await page.keyboard.press('Control+Enter');
	await expect(page.locator('#content output')).toHaveText('Run and advance');
	await page.getByRole('button', { name: 'Toggle theme' }).click();
	await copy.last().click();
	expect(await page.evaluate(() => window.copied)).toBe('x = 12');
});

test('split pane resizing respects the keyboard step and bounds', async ({ page }) => {
	const handle = page.getByRole('separator', { name: 'Model and results' });
	await handle.focus();
	const start = Number(await handle.getAttribute('aria-valuenow'));
	await page.keyboard.press('Shift+ArrowRight');
	await expect(handle).toHaveAttribute('aria-valuenow', String(start + 10));
	await page.keyboard.press('Home');
	await expect(handle).toHaveAttribute('aria-valuenow', await handle.getAttribute('aria-valuemin'));
});

test('the runnable example retries initialization and uses the edited source', async ({ page }) => {
	await page.evaluate(() => {
		window.started = 0;
		window.Worker = class {
			constructor() { window.started++; }
			terminate() {}
			postMessage(message) {
				const send = data => queueMicrotask(() => this.onmessage({ data }));
				if (message.type === 'init') {
					if (window.started === 1) send({ type: 'error', fatal: true, error: 'Offline' });
					else send({ type: 'ready' });
				} else if (message.type === 'exec') {
					send({ type: 'stdout', text: message.code });
					send({ type: 'result' });
				}
			}
		};
	});
	const cell = page.locator('#content .notebook-cell');
	const run = cell.getByRole('button', { name: 'Run cell' });
	await cell.getByRole('button', { name: 'Edit code' }).click();
	await expect(cell.locator('.cm-content')).toBeFocused();
	await page.keyboard.press('Control+a');
	await page.keyboard.type('print(42)');
	expect(await page.evaluate(() => window.started)).toBe(0);
	await run.click();
	await expect(cell.locator('.error-message')).toHaveText('Offline');
	await run.click();
	await expect(cell.locator('.output-text')).toHaveText('print(42)');
	await cell.getByRole('button', { name: 'Clear' }).click();
	await expect(cell.locator('.output-text')).toHaveCount(0);
	await cell.locator('.cm-content').focus();
	await page.keyboard.press('Control+Enter');
	await expect(cell.locator('.output-text')).toHaveText('print(42)');
	expect(await page.evaluate(() => window.started)).toBe(2);
});
