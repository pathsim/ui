# PathSim UI

PathSim sites share CSS tokens, navigation, theme handling and Svelte 5 components. A site checks its copy into Git so its build can run independently.

## Updating a site

Check out the desired revision of this repository. Run these commands from its root with Node.js 22 or later. The first command replaces the managed files in the consumer's `src/lib/ui`. The second checks their contents and revision without writing.

```sh
node vendor.js ../docs docs
node vendor.js ../docs docs --check
```

Commit the resulting directory with the site. Its `vendor.json` records the source commit and profile. Change shared files here and run the site's checks after updating. Run `npm test` from a clean checkout to test the theme and vendor contracts.

| Profile | Contents |
| --- | --- |
| `design` | CSS tokens, navigation and the framework-independent theme controller |
| `editor` | Design files, icons, tooltips, theme toggle, color picker, form fields, resizable panels, split pane, dialogs, confirmation store and context menu |
| `pathview` | Editor files with docstring formatting in place of the split pane |
| `landing` | Design files, icons, tooltips, header, footer, grouped sidebar, mobile drawer, quick links, installation card, copy button, content styles and theme store |
| `site` | Landing files, site styles and Python code blocks |
| `docs` | Site files and docstring formatting |

Import `site.css` for the full site stylesheet or use `tokens.css`, `navigation.css` and `content.css` separately. Set `data-density="compact"` for editor controls. Editors import `editor.css` and mount one `ConfirmationModal`. Call `await confirmationStore.show({ title, message })` to get the user's choice. Inside a `DialogShell`, set `data-initial-focus` on the control that should receive focus when the dialog opens. Mount one `Tooltip` per application. Code blocks use the consumer's CodeMirror 6 installation.

## Controls

Both `editor.css` and `content.css` include `controls.css`. Use `.pill` on links or buttons with a span around the label. Mark the current link with `aria-current` and toggles with `aria-pressed`. Use `.card.interactive` for a clickable card and `.panel-header` for the full-width title row.

A `FormField` connects its label and optional help to a native input. The consumer handles its value and events.

```svelte
<FormField id="duration" label="Duration" help="Simulation time in seconds">
    {#snippet children(control)}
        <input {...control} bind:value={duration} />
    {/snippet}
</FormField>
```

Use `ThemeToggle` with the application's theme store. The color picker takes the brand color as `defaultColor` and returns `undefined` on reset. Escape closes the picker and returns focus to the trigger.

Panel edges and split panes use `ResizeHandle`. Drag a handle or focus it and use the arrow keys. Shift increases the step to ten pixels. Home and End select the minimum and maximum size.

## Licenses

The core includes code from [PathView](https://github.com/pathsim/pathview) under the MIT license. The site stylesheet and code block files from [Home](https://github.com/pathsim/home) and [Docs](https://github.com/pathsim/docs) retain the GNU AGPL v3 license. Each source file identifies its license. The vendor tool copies the applicable notices.
