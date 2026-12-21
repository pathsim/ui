import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1:5187';

export default defineConfig({
	testDir: './catalog',
	workers: 1,
	use: { baseURL: origin, channel: process.env.PLAYWRIGHT_CHANNEL },
	webServer: {
		command: 'npm run dev -- --host 127.0.0.1 --port 5187 --strictPort',
		url: origin
	}
});
