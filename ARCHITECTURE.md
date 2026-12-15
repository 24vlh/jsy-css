# JSY CSS architecture

**Proposed contract for review.** The paths and examples below describe the target for the first implementation.

## What belongs here

JSY CSS owns the visual behaviour of ordinary HTML. A page can adopt it in a single region by putting `.jsy` on a container. A full page can put it on the body. Base rules stay inside that scope. An adjacent unstyled form must keep its original appearance.

Use the native element that carries the meaning. A button performs an action and a link has a destination. CSS reflects states such as `:disabled`, `:focus-visible`, `[aria-expanded]` and `[aria-invalid]`. The browser or the page changes those states. Every component must be expressible in HTML without a framework selector, generated attribute or script dependency.

## One package with two ways to load it

| Export from `@24vlh/jsy-css` | Purpose                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `all.css`                    | Foundation, layouts, components, patterns and utilities in one stylesheet          |
| `foundation.css`             | Layer order, design tokens, typography defaults, base elements and focus treatment |
| `components/button.css`      | Button styles and variants, loaded alongside the foundation                        |
| `patterns/carousel.css`      | Layout of a carousel, with its component requirements listed in the HTML guide     |
| `fonts.css`                  | Optional local font faces, with relative asset URLs and the font licence           |

Use either the complete stylesheet or the selective route. Both come from the same sources. Load the foundation once for a selective build. Each guide lists the exact additional files its example needs. A pattern can arrange a button without importing every component. Font files remain optional for both routes. A system font stack keeps text usable without them.

For example, a bundler processing a page with only buttons would resolve these two imports.

```css
@import "@24vlh/jsy-css/foundation.css";
@import "@24vlh/jsy-css/components/button.css";
```

For plain HTML, copy the selected files from the installed package into the site's static assets, preserve relative paths and link them in the same order. No runtime package resolver is needed in the browser.

## Predictable appearance

Declare the same cascade order in each entry so the first loaded file establishes it.

```css
@layer jsy.tokens, jsy.base, jsy.layout, jsy.components, jsy.patterns, jsy.utilities;
```

Layout and pattern rules control placement, wrapping and gaps. Each component owns its internal spacing, size and interaction states. A toolbar must never resize all descendant buttons. Utilities apply only when explicitly selected. Keep selectors low in specificity and avoid global resets.

| Choice     | Public control                          | Effect                                                                                          |
| ---------- | --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Appearance | `data-jsy-appearance`                   | `system` by default, with explicit `light`, `dark` and `contrast` options                       |
| Density    | `data-jsy-density`                      | `regular` by default or `compact` for closer spacing                                            |
| Theme      | Documented `--jsy-*` properties         | The host supplies role values such as `--jsy-color-action` and `--jsy-color-on-action` together |
| Typography | `--jsy-font-body` and `--jsy-font-mono` | The host can select its own font families                                                       |

Apply these choices at a surface boundary. Nested regions inherit each choice until they explicitly change it. Changing density must preserve the colour scheme, visible focus and usable pointer targets. Respect reduced motion and forced colours. Product names, logos and preferred settings belong to the host.

Keep raw palette and scale values internal. Components use semantic roles for text, surfaces, borders, actions, status, focus, spacing and motion. Document the default, allowed values and scope of every public property. Use `.jsy-` classes for components, `__` for named parts and `--` for variants. For example, a carousel can expose `.jsy-carousel__track` without prescribing a particular wrapper element or nesting depth.

## Source and reference

| Location   | Responsibility                                                                        |
| ---------- | ------------------------------------------------------------------------------------- |
| `src/`     | Tokens, base elements, layouts, components, patterns, utilities and entry stylesheets |
| `assets/`  | Redistributable fonts, icons and required notices                                     |
| `docs/`    | Plain HTML guide, minimal interactive examples and full-page compositions             |
| `tests/`   | Selector, package, browser, accessibility and visual regression checks                |
| `scripts/` | Build, local preview and verification commands                                        |

The planned `pnpm dev` command opens a local preview on loopback port 4201. The guide loads built styles. Each page shows native markup, imports, variants, states, accessibility requirements and a meaningful edge case. Where an interaction needs script, isolate it in the example and identify what the page must implement. Keep the reference useful with scripting disabled.

Render each example with the same stylesheet imports documented for the reader. A guide may style its own navigation. It must never supply missing component styles. Include a text-heavy article, a media gallery and a compact dashboard to expose spacing and layout problems that isolated controls can hide.

## Verification and releases

1. Build from the repository's own lockfile. Pack only the documented exports, assets, required metadata and notices. Inspect the archive for unintended files, paths and source maps.
2. Install the archive in a clean static site. Compare the full and selective versions of the same example. Verify computed styles and check requests for unrelated fonts, media or scripts.
3. Place identical buttons in a form and a dashboard. Reverse the order of the component and pattern stylesheets. At the same density, both buttons must retain their size. Change density in one region and verify the other region stays unchanged.
4. Test narrow and wide layouts, zoom, long labels, keyboard focus, contrast and motion preferences. Include an editorial page and a control panel at their actual page sizes.

Version the package independently. Use a patch for compatible fixes, a minor release for additions and a major release for breaking changes to documented selectors, markup, tokens or imports. Record migration guidance in the relevant release notes. Tag the reviewed commit and retain the exact tested archive and checksum. A consumer adopts a new version deliberately and can reinstall the previous one.
