# JSY CSS

The visual foundation of the JSY Design System. The same HTML and CSS should work in a public website, a dense control panel or a desktop web view.

**Build preview.** The two CSS entry points currently declare the cascade order. Component styles and the HTML guide are planned. The preview archive is for testing and cannot be published.

## Verify a checkout

Use the Node.js version in `.node-version` and the pnpm version in `package.json`. Run both commands from the repository root.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
```

`pnpm check` checks public files, runs Biome, checks CSS selectors and imports, runs the tests and builds both stylesheets. It inspects the actual contents of `dist/jsy-css.tgz`, installs that archive in a temporary project offline and resolves both exported stylesheets.

Use `pnpm format` to apply formatting, `pnpm lint` to check it, `pnpm test` for focused tests and `pnpm build` to rebuild the stylesheets. Run `pnpm run verify:package` after a build to repeat the archive and consumer checks.

Run `pnpm privacy` before pushing. It checks tracked and new non-ignored files for restricted paths, email addresses, credential patterns and unreviewed assets. Inspect staged changes and commit metadata yourself as well. The [verification workflow](.github/workflows/verify.yml) runs after a push and on pull requests. It has read-only access and never publishes a package.

## Proposed button markup

The button keeps the same markup in a form and a compact toolbar. The surrounding surface sets the density.

```html
<div class="jsy" data-jsy-density="compact">
  <button type="button" class="jsy-button jsy-button--primary">Save changes</button>
</div>
```

For a static page, serve the CSS files with the page and link them with ordinary stylesheets. A bundler can resolve the same files through package exports. The proposed choices are the complete stylesheet or the foundation plus the components you use.

Read the [CSS architecture](ARCHITECTURE.md) for the import paths, theme controls, HTML reference and checks a change must pass.
