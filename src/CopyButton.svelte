<!-- SPDX-License-Identifier: MIT -->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import Icon from './Icon.svelte';
	import { tooltip } from './Tooltip.svelte';

	let { read }: { read: () => string } = $props();
	let feedback = $state('');
	let reset: ReturnType<typeof setTimeout>;
	const feedbackDuration = 2000;

	async function copy() {
		try {
			await navigator.clipboard.writeText(read());
			feedback = 'Copied!';
		} catch {
			feedback = 'Copy failed';
		}
		clearTimeout(reset);
		reset = setTimeout(() => feedback = '', feedbackDuration);
	}

	onDestroy(() => clearTimeout(reset));
</script>

<button type="button" class="icon-btn" class:copied={feedback === 'Copied!'}
	aria-label="Copy code" use:tooltip={feedback || 'Copy'} onclick={copy}>
	<Icon name={feedback === 'Copied!' ? 'check' : 'copy'} />
	<span aria-live="polite">{feedback}</span>
</button>

<style>
	span {
		position: absolute;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
