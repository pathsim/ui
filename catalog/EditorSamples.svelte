<script lang="ts">
	import Icon from '../src/Icon.svelte';
	import FormField from '../src/FormField.svelte';
	import ColorPicker from '../src/ColorPicker.svelte';
	import DialogShell from '../src/DialogShell.svelte';
	import ContextMenu from '../src/ContextMenu.svelte';
	import ConfirmationModal from '../src/ConfirmationModal.svelte';
	import { confirmationStore } from '../src/confirmation';
	import SplitPane from '../src/SplitPane.svelte';
	import ResizablePanel from '../src/ResizablePanel.svelte';
	import { MIN_BOTTOM_WIDTH } from '../src/panels';

	const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
	let color = $state<string>();
	let name = $state('Integrator');
	let open = $state(false);
	let panel = $state(false);
	let menu = $state<{x: number; y: number}>();
	let width = $state(MIN_BOTTOM_WIDTH);

	async function reset() {
		if (await confirmationStore.show({
			title: 'Reset properties',
			message: 'Restore the original block name and color?',
			confirmText: 'Reset'
		})) {
			color = undefined;
			name = 'Integrator';
		}
	}
</script>

<section id="overlays">
	<h2 class="section-heading">Dialogs and menus</h2>
	<div class="row">
		<button class="primary" onclick={() => open = true}><Icon name="settings" />Block properties</button>
		<button onclick={reset}>Reset properties</button>
		<button aria-haspopup="menu" aria-expanded={!!menu} onclick={(event) => {
			const rect = event.currentTarget.getBoundingClientRect();
			menu = { x: rect.left, y: rect.bottom };
		}}><Icon name="menu" />Context menu</button>
		<output>{name}</output>
	</div>
</section>
<section id="panels">
	<h2 class="section-heading">Panels</h2>
	<div class="tile">
		<div class="panel-header">
			<span>Split pane</span>
			<button class="pill" aria-pressed={panel} onclick={() => panel = !panel}>
				<Icon name="layers" /><span>Side panel</span>
			</button>
		</div>
		<SplitPane label="Model and results">
			{#snippet left()}<div class="panel-body">Model</div>{/snippet}
			{#snippet right()}<div class="panel-body">Results</div>{/snippet}
		</SplitPane>
	</div>
</section>

<DialogShell {open} ariaLabel="Block properties" dialogClass="properties-dialog glass-panel"
	onClose={() => open = false}>
	<div class="dialog-header">
		<strong class="node-info">Block properties</strong>
		<ColorPicker currentColor={color ?? accent} defaultColor={accent} iconColor={color}
			onSelect={value => color = value} />
		<button class="icon-btn" aria-label="Close" onclick={() => open = false}><Icon name="x" /></button>
	</div>
	<div class="dialog-body">
		<FormField id="name" label="Name" help="The name appears on the block.">
			{#snippet children(control)}<input {...control} bind:value={name} />{/snippet}
		</FormField>
	</div>
</DialogShell>
<ConfirmationModal />

{#if menu}
	<ContextMenu {...menu} onClose={() => menu = undefined} items={[
		{ label: 'Properties', icon: 'settings', action: () => open = true },
		{ label: 'Reset', icon: 'undo', action: reset }
	]} />
{/if}
{#if panel}
	<ResizablePanel title="Model" position="right" {width} maxWidth={2 * MIN_BOTTOM_WIDTH}
		minWidth={MIN_BOTTOM_WIDTH} onWidthChange={value => width = value}
		onInteract={() => {}} onClose={() => panel = false}>
		<FormField id="panel-name" label="Name">
			{#snippet children(control)}<input {...control} bind:value={name} />{/snippet}
		</FormField>
	</ResizablePanel>
{/if}

<style>
	:global(.properties-dialog) { max-width: calc(100% - 2 * var(--space-md)); }
	output { color: var(--text-muted); overflow-wrap: anywhere; }
</style>
