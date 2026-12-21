<script lang="ts">
	import Header from '../src/Header.svelte';
	import Sidebar from '../src/Sidebar.svelte';
	import Drawer from '../src/Drawer.svelte';
	import Footer from '../src/Footer.svelte';
	import ActionLinks from '../src/ActionLinks.svelte';
	import Icon from '../src/Icon.svelte';
	import Tooltip, { tooltip } from '../src/Tooltip.svelte';
	import InstallCard from '../src/InstallCard.svelte';
	import PackageCard from '../src/PackageCard.svelte';
	import PythonCell from '../src/PythonCell.svelte';
	import NotebookCode from '../src/NotebookCode.svelte';
	import feedback from '../src/feedback.py?raw';
	import EditorSamples from './EditorSamples.svelte';

	const sections = [
		{ href: '#controls', label: 'Controls', icon: 'settings' },
		{ href: '#overlays', label: 'Dialogs and menus', icon: 'layers' },
		{ href: '#panels', label: 'Panels', icon: 'grid' },
		{ href: '#content', label: 'Installation and code', icon: 'terminal' },
		{ href: '#links', label: 'Navigation', icon: 'compass' }
	];
	const links = [
		{ href: 'https://pathsim.org', label: 'Home', icon: 'home' },
		{ href: 'https://docs.pathsim.org', label: 'Docs', icon: 'book' },
		{ href: 'https://view.pathsim.org', label: 'Editor', icon: 'play' },
		{ href: 'https://github.com/pathsim/ui', label: 'GitHub', icon: 'github' }
	];
	let lastAction = $state('');
	let cellAction = $state('');
	let filter = $state('All');
	let drawer = $state(false);
	let compact = $state(false);
	let current = $state(location.hash || sections[0].href);
	const groups = $derived([{
		title: 'Components',
		items: sections.map(item => ({ ...item, current: current === item.href }))
	}]);

	function navigate() {
		current = location.hash || sections[0].href;
	}

	function toggleDensity() {
		compact = !compact;
		if (compact) document.documentElement.dataset.density = 'compact';
		else delete document.documentElement.dataset.density;
	}

</script>

<svelte:window onhashchange={navigate} />
<Tooltip />
<Header brand={{ href: '#controls', label: 'Components', icon: 'layers' }}
	links={links.slice(1)} onMenuClick={() => drawer = true} menuOpen={drawer}>
	<strong>PathSim UI</strong>
</Header>
<div class="layout">
	<aside><Sidebar {groups} label="Components" /></aside>
	<main>
		<section id="controls">
			<div class="heading">
				<h1>Component catalog</h1>
				<button class="pill" aria-pressed={compact} onclick={toggleDensity}>
					<Icon name="grid" /><span>Compact</span>
				</button>
			</div>
			<h2 class="section-heading">Controls</h2>
			<div class="tile-grid cols-2">
				<div class="tile">
					<div class="panel-header">Buttons</div>
					<div class="panel-body row">
						{#each ['play', 'pause', 'stop', 'rotate', 'undo', 'redo'] as name}
							<button class="icon-btn" aria-label={name} use:tooltip={name}
								onclick={() => lastAction = name}><Icon {name} /></button>
						{/each}
						<output>{lastAction}</output>
					</div>
				</div>
				<div class="tile">
					<div class="panel-header">Filters</div>
					<div class="panel-body row">
						{#each ['All', 'Blocks', 'Events'] as option}
							<button class="pill" aria-pressed={filter === option} onclick={() => filter = option}>
								<span>{option}</span>
							</button>
						{/each}
						<button class="pill" disabled><span>Hidden</span></button>
					</div>
				</div>
			</div>
		</section>
		<EditorSamples />
		<section id="content">
			<h2 class="section-heading">Installation and code</h2>
			<div class="tile-grid cols-2">
				<InstallCard name="pip" command="pip install pathsim" />
				<InstallCard name="conda" command="conda install -c conda-forge pathsim" />
			</div>
			<PythonCell title="Example" code={feedback.trimEnd()} deferEditor
				environment={{ packages: [{ pip: 'pathsim', import: 'pathsim', pre: false }], assetOrigin: 'https://docs.pathsim.org' }} />
			<NotebookCode title="Notebook cell" code={'x = 1'}
				onrun={() => cellAction = 'Run'} onrunadvance={() => cellAction = 'Run and advance'} />
			{#if cellAction}<output>{cellAction}</output>{/if}
		</section>
		<section id="links">
			<h2 class="section-heading">Navigation</h2>
			<ActionLinks {links} />
			<div class="tile-grid cols-2">
				<PackageCard pkg={{
					name: 'PathSim', shortName: 'pathsim', description: 'Build and simulate block diagrams.',
					docs: links[1].href, github: 'https://github.com/pathsim/pathsim'
				}}>
					<a class="panel-body" href="#content">Installation and code</a>
				</PackageCard>
				<div class="tile placeholder-tile panel-body">Coming soon</div>
			</div>
		</section>
		<Footer {links} note="PathSim UI" />
	</main>
</div>

{#if drawer}
	<Drawer title="PathSim UI" onClose={() => drawer = false}>
		<Sidebar label="Components" {groups} onNavigate={() => drawer = false} />
	</Drawer>
{/if}

<style>
	:global(#app) {
		--font-ui: 'Inter Variable', system-ui, sans-serif;
		--font-mono: 'JetBrains Mono Variable', monospace;
		font-family: var(--font-ui);
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}

	.layout { display: flex; flex: 1; min-height: 0; }
	aside { width: var(--sidebar-width); border-right: 1px solid var(--border); overflow-y: auto; }
	main { flex: 1; min-width: 0; overflow-y: auto; }
	main :global(section) {
		border-top: 1px solid var(--border);
		padding: var(--space-2xl) var(--space-xl);
	}
	main :global(section:first-child) { border-top: 0; }
	main :global(section > *) { max-width: calc(3 * var(--drawer-width)); margin-inline: auto; }
	main :global(section > * + *) { margin-top: var(--space-lg); }
	.heading, main :global(.row) {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-sm);
	}
	.heading { justify-content: space-between; margin-bottom: var(--space-2xl); }
	output { color: var(--text-muted); }
	@media (max-width: 768px) {
		aside { display: none; }
		main :global(section) { padding: var(--space-xl) var(--space-md); }
	}
</style>
