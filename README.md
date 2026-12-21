# PathSim UI

PathSim sites share CSS tokens, navigation, theme handling and Svelte 5 components. A site checks its copy into Git so its build can run independently.

## Component catalog

Run `npm ci` and `npm run dev` with Node.js 22.14 or later. The catalog imports the components from `src` directly. Use the header to change the theme and the Compact button to try the editor density.

Run `npm run check` and `npm run build` to validate the catalog. For keyboard, focus and layout tests, install Chromium once with `npx playwright install chromium` and run `npm run test:browser`. Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome instead. The catalog and its dependencies stay out of the vendored profiles.

## Updating a site

Check out the desired revision of this repository. Run these commands from its root with Node.js 22 or later. The first command replaces the managed files in the consumer's `src/lib/ui`. The second checks their contents and revision without writing.

```sh
node vendor.js ../docs docs
node vendor.js ../docs docs --check
```

Commit the resulting directory with the site. Its `vendor.json` records the source commit and profile. Change shared files here and run the site's checks after updating. Run `npm test` from a clean checkout to test the theme and vendor contracts.

Run `node vendor.js ../docs docs --check-pin` to verify the site's current copy against its recorded commit. This uses local Git objects and reports a different HEAD separately. For revisions before `profiles.json`, only the consumer manifest identifies the files to check.

| Profile | Contents |
| --- | --- |
| `design` | CSS tokens, navigation and the framework-independent theme controller |
| `editor` | Design files, icons, tooltips, theme toggle, color picker, form fields, resizable panels, split pane, dialogs, confirmation store and context menu |
| `pathview` | Editor files with docstring formatting in place of the split pane |
| `landing` | Design files, icons, tooltips, header, footer, grouped sidebar, mobile drawer, quick links, installation card, copy button, content styles and theme store |
| `site` | Landing files, site styles, package cards, static Python code blocks and the feedback example |
| `notebook` | Site files, editable Python cells, the Pyodide worker and live output |
| `docs` | Notebook files and docstring formatting |

Import `site.css` for the full site stylesheet or use `tokens.css`, `navigation.css` and `content.css` separately. Set `data-density="compact"` for editor controls. Editors import `editor.css` and mount one `ConfirmationModal`. Call `await confirmationStore.show({ title, message })` to get the user's choice. Inside a `DialogShell`, set `data-initial-focus` on the control that should receive focus when the dialog opens. Mount one `Tooltip` per application.

`CodeBlock` renders highlighted Python during prerendering using `@lezer/python` and `@lezer/highlight`. Only `NotebookCode` needs CodeMirror 6. With PathSim installed, run `python test/feedback.py` to check the shared example against the analytic solution.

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
