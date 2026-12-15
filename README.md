# JSY CSS

JSY CSS gives ordinary HTML a shared visual foundation for websites, control panels and desktop web views. It has no runtime dependencies.

**Foundation preview.** The build includes typography, colour, density, responsive layouts and accessibility rules. Component styles and the HTML guide are planned. The preview archive is for testing and cannot be published.

## Try it in HTML

After building, copy `dist/jsy-css/foundation.css` beside your page. The outer region follows the system colour scheme. The nested region keeps the same theme and uses a compact dark layout.

```html
<link rel="stylesheet" href="./foundation.css">
<main class="jsy jsy-stack" data-jsy-theme="blue">
  <h1>Overview</h1>
  <div class="jsy jsy-cluster" data-jsy-appearance="dark" data-jsy-density="compact">
    <label for="filter">Filter results</label>
    <input id="filter" type="search">
  </div>
</main>
```

By default the browser uses system fonts. To use IBM Plex Sans, copy `fonts.css` and the complete `assets/fonts/` directory from the build, including [the licence](assets/fonts/OFL.txt). Add a second stylesheet link to `./fonts.css`. The URLs are relative to that stylesheet.

See the [foundation reference](FOUNDATIONS.md) for surface controls and layout classes, and the [architecture](ARCHITECTURE.md) for package imports and boundaries.

## Verify a checkout

Use the Node.js version in `.node-version` and the pnpm version in `package.json`. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install --only-shell chromium
pnpm check
```

You can skip the browser download if you set `CHROMIUM_PATH` to a compatible Chromium executable. Local checks also recognise `chromium-browser` on the search path.

`pnpm check` checks public files, runs Biome, checks CSS selectors and imports, runs tests and builds the stylesheets. It inspects `dist/jsy-css.tgz`, installs it in a temporary project offline and tests the installed files in Chromium. The browser checks include nested regions, contrast, keyboard focus, touch targets, text enlargement, forced colours and optional font requests.

Use `pnpm format` to apply formatting, `pnpm lint` to check it, `pnpm test` for focused tests and `pnpm build` to rebuild the stylesheets. Run `pnpm run verify:package` after a build to repeat the archive and consumer checks.

Run `pnpm privacy` before pushing. It checks tracked and new non-ignored files for restricted paths, email addresses, credential patterns and unreviewed assets. Inspect staged changes and commit metadata yourself as well. The [verification workflow](.github/workflows/verify.yml) runs after a push and on pull requests. It has read-only access and never publishes a package.
