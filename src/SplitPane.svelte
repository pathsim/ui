<!-- SPDX-License-Identifier: MIT -->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import ResizeHandle from './ResizeHandle.svelte';
	import { clamp } from './panels';

	interface Props {
		left: Snippet;
		right: Snippet;
		label: string;
		initial?: number;
		min?: number;
	}

	let { left, right, label, initial = 0.5, min = 0.15 }: Props = $props();
	let fraction = $state(untrack(() => clamp(initial, min, 1 - min)));
	let leftWidth = $state(0);
	let rightWidth = $state(0);
	const available = $derived(leftWidth + rightWidth);
</script>

<div class="split">
	<div class="pane" style:flex-grow={fraction} bind:clientWidth={leftWidth}>
		{@render left()}
	</div>
	<ResizeHandle inline edge="right" {label} value={leftWidth}
		min={min * available} max={(1 - min) * available}
		onResize={(width) => fraction = width / available} />
	<div class="pane" style:flex-grow={1 - fraction} bind:clientWidth={rightWidth}>
		{@render right()}
	</div>
</div>

<style>
	.split {
		display: flex;
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}
	.pane {
		display: flex;
		flex-direction: column;
		flex-basis: 0;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
	}
</style>
