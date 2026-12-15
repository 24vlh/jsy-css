# JSY CSS

The visual foundation of the JSY Design System. The same HTML and CSS should work in a public website, a dense control panel or a desktop web view.

**Design proposal.** This repository currently documents the intended interface. The package and HTML reference are still to be built.

## One button, two contexts

The button keeps the same markup in a form and a compact toolbar. The surrounding surface sets the density.

```html
<div class="jsy" data-jsy-density="compact">
  <button type="button" class="jsy-button jsy-button--primary">Save changes</button>
</div>
```

For a static page, serve the CSS files with the page and link them with ordinary stylesheets. A bundler can resolve the same files through package exports. The proposed choices are the complete stylesheet or the foundation plus the components you use.

Read the [CSS architecture](ARCHITECTURE.md) for the import paths, theme controls, HTML reference and checks a change must pass.
