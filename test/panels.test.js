import test from 'node:test';
import assert from 'node:assert/strict';
import {
	bottomPanels, MIN_BOTTOM_WIDTH, NAV_HEIGHT, PANEL_GAP, PANEL_HEIGHT, PANEL_TOGGLES_WIDTH
} from '../src/panels.ts';

test('adjacent bottom panels share all available width and preserve both minima', () => {
	const threshold = PANEL_TOGGLES_WIDTH + 3 * PANEL_GAP + 2 * MIN_BOTTOM_WIDTH;
	for (const width of [threshold, 1024, 1920]) {
		for (const fraction of [0, 0.3, 0.5, 1]) {
			const layout = bottomPanels(width, 800, fraction, 240, 320, true);
			assert.ok(layout.console.width >= MIN_BOTTOM_WIDTH);
			assert.ok(layout.plot.width >= MIN_BOTTOM_WIDTH);
			assert.equal(layout.console.width + layout.plot.width + PANEL_TOGGLES_WIDTH + 3 * PANEL_GAP, width);
			assert.equal(layout.sideClearance(true, MIN_BOTTOM_WIDTH), 240 + PANEL_GAP);
			assert.equal(layout.sideClearance(false, MIN_BOTTOM_WIDTH), 320 + PANEL_GAP);
		}
	}
});

test('side panels that cross the split clear the taller panel on either side', () => {
	for (const onLeft of [true, false]) {
		const heights = onLeft ? [150, 280] : [280, 150];
		const layout = bottomPanels(1280, 800, onLeft ? 0 : 1, ...heights, true);
		assert.equal(layout.sideClearance(onLeft, MIN_BOTTOM_WIDTH), 150 + PANEL_GAP);
		assert.equal(layout.sideClearance(onLeft, MIN_BOTTOM_WIDTH + 1), 280 + PANEL_GAP);
	}
});

test('narrow panels stack without covering one another, the toolbar or the side panel', () => {
	for (const height of [320, 750, 1024]) {
		const layout = bottomPanels(390, height, 0.8, PANEL_HEIGHT, PANEL_HEIGHT, true);
		assert.equal(layout.console.width, undefined);
		assert.equal(layout.plot.width, undefined);
		assert.equal(layout.plot.bottomOffset, layout.console.height + PANEL_GAP);
		assert.ok(layout.console.height > 0 && layout.plot.height > 0);
		assert.equal(layout.sideClearance(true, MIN_BOTTOM_WIDTH), layout.sideClearance(false, MIN_BOTTOM_WIDTH));
		assert.equal(layout.sideClearance(true, MIN_BOTTOM_WIDTH), layout.plot.bottomOffset + layout.plot.height + PANEL_GAP);
		assert.ok(layout.sideClearance(true, MIN_BOTTOM_WIDTH) + NAV_HEIGHT + PANEL_GAP < height);
	}
});

test('a single panel spans the workspace and hidden panels reserve no space', () => {
	for (const heights of [[0, 0], [240, 0], [0, 240]]) {
		const layout = bottomPanels(390, 750, 0.5, ...heights, true);
		assert.equal(layout.console.width, undefined);
		assert.equal(layout.plot.width, undefined);
		assert.equal(layout.plot.bottomOffset, 0);
		const occupied = Math.max(...heights);
		assert.equal(layout.sideClearance(true, MIN_BOTTOM_WIDTH), occupied ? occupied + PANEL_GAP : 0);
		assert.equal(layout.sideClearance(true, MIN_BOTTOM_WIDTH), layout.sideClearance(false, MIN_BOTTOM_WIDTH));
	}
});
