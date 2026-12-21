<!-- SPDX-License-Identifier: AGPL-3.0-only -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { tooltip } from './Tooltip.svelte';

	const actions = [
		['app', 'App', 'play'],
		['api', 'API', 'braces'],
		['docs', 'Docs', 'book'],
		['pypi', 'PyPI', 'package'],
		['examples', 'Examples', 'code'],
		['roadmap', 'Roadmap', 'roadmap'],
		['github', 'GitHub', 'github']
	] as const;

	type Package = {
		name: string;
		shortName: string;
		description: string;
	} & Partial<Record<typeof actions[number][0], string | null>>;

	let { pkg, children }: { pkg: Package; children: Snippet } = $props();
</script>

<div class="package-card tile elevated">
	<div class="panel-header">
		<span>{pkg.shortName}</span>
		<div class="header-actions">
			{#each actions as [key, label, icon]}
				{@const href = pkg[key]}
				{#if href}
					<a {href} class="icon-btn" aria-label="{pkg.name} {label}" use:tooltip={label}>
						<Icon name={icon} size={14} />
					</a>
				{/if}
			{/each}
		</div>
		<div class="description">{pkg.description}</div>
	</div>
	{@render children()}
</div>

<style>
	.package-card {
		position: relative;
		padding-top: var(--header-height);
	}

	.panel-header {
		position: absolute;
		inset: 0 0 auto;
		z-index: 1;
		flex-wrap: wrap;
		row-gap: 0;
	}

	.description {
		flex-basis: 100%;
		font-size: var(--font-base);
		font-weight: 400;
		text-transform: none;
		letter-spacing: normal;
		display: none;
	}

	.package-card:is(:hover, :focus-within) .description {
		display: block;
		margin-top: var(--space-xs);
	}
</style>
