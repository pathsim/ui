import { test, expect } from '@playwright/test';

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

test('split pane resizing respects the keyboard step and bounds', async ({ page }) => {
	const handle = page.getByRole('separator', { name: 'Model and results' });
	await handle.focus();
	const start = Number(await handle.getAttribute('aria-valuenow'));
	await page.keyboard.press('Shift+ArrowRight');
	await expect(handle).toHaveAttribute('aria-valuenow', String(start + 10));
	await page.keyboard.press('Home');
	await expect(handle).toHaveAttribute('aria-valuenow', await handle.getAttribute('aria-valuemin'));
});
