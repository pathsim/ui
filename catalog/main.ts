import { mount } from 'svelte';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '../src/site.css';
import '../src/editor.css';
import Catalog from './Catalog.svelte';

mount(Catalog, { target: document.getElementById('app')! });
