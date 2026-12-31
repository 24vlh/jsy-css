# JSY CSS

JSY CSS gives plain HTML a complete, consistent look: buttons, forms, tables, dialogs, application layouts, reading pages and media. It is only stylesheets, icons and an optional font. The browser loads no script from it, and you need no framework.

- **Four appearances.** Light, dark, high contrast or the choice of the system.
- **Seven theme colours, or your own.**
- **Two densities and four text sizes.** Each can apply to the whole page or to one region.
- **Made for everyone.** Built on native HTML for keyboard, touch and screen readers. It follows large text, reduced motion and forced colours.
- **Safe to add.** Everything stays inside elements with the class `jsy`, so the rest of a page keeps its own look.

> **This is 1.0.0-rc.4, a release candidate.** Everything planned for 1.0.0 is in it. Its files carry the number of the build that was tested, `1.0.0-rc.4.build.219`. How it was tested and what nobody has tried yet stands in the [changelog](CHANGELOG.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/pictures/guide-dark.png">
  <img src=".github/pictures/guide-light.png" width="860" alt="The start page of the guide: the list of parts, and beside it a page for a harbour that is built from them">
</picture>

## Look at it first

Download [jsy-css-guide-1.0.0-rc.4.build.219.zip](https://github.com/24vlh/jsy-css/releases/download/v1.0.0-rc.4/jsy-css-guide-1.0.0-rc.4.build.219.zip), extract it and open `index.html`. The guide shows each part with working examples and code to copy. It needs no server and no internet.

## Install

Download the [package](https://github.com/24vlh/jsy-css/releases/download/v1.0.0-rc.4/jsy-css-1.0.0-rc.4.build.219.tgz) and [SHA256SUMS.txt](https://github.com/24vlh/jsy-css/releases/download/v1.0.0-rc.4/SHA256SUMS.txt) into your project folder. The first command says whether the download is complete and unchanged. The second one installs it. With npm it is `npm install` and the same file.

```sh
sha256sum --check --ignore-missing SHA256SUMS.txt
pnpm add ./jsy-css-1.0.0-rc.4.build.219.tgz
```

Import it once in your global stylesheet.

```css
@import "@24vlh/jsy-css";
```

**Without a build tool,** unpack the archive, rename its `package` folder to `jsy` and place it beside your page. Then save this page and open it.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <title>My first page</title>
    <link rel="stylesheet" href="./jsy/all.css">
    <link rel="stylesheet" href="./jsy/fonts.css">
  </head>
  <body class="jsy" data-jsy-theme="teal">
    <main class="jsy-wrap jsy-section jsy-stack">
      <h1>Station report</h1>
      <p class="jsy-status jsy-status--positive">All six stations are online</p>
      <button type="button" class="jsy-button jsy-button--primary">Open report</button>
    </main>
  </body>
</html>
```

`fonts.css` is optional. It adds IBM Plex Sans, and a browser loads only the parts that a page needs. Without it the page uses the font of the system.

`fonts-complete.css` takes its place where names in many languages come from other computers, such as file names from a Mac. It has one file of about 65 KB for each weight, so every accent comes from the same font.

## Choose the look

Put these attributes on any element with the class `jsy`. Everything inside follows, until another region chooses for itself.

| Attribute             | Values                                                                           |
| --------------------- | -------------------------------------------------------------------------------- |
| `data-jsy-appearance` | `system` (default), `light`, `dark`, `contrast`                                  |
| `data-jsy-theme`      | `rust` (default), `blue`, `green`, `teal`, `indigo`, `violet`, `slate`, `custom` |
| `data-jsy-density`    | `regular` (default), `compact`                                                   |
| `data-jsy-scale`      | `100` (default), `125`, `150`, `200`                                             |
| `data-jsy-motion`     | `reduce` stops movement. Without it the setting of the system applies.           |

[Foundations](FOUNDATIONS.md) explains colours, type, spacing, page layout and how to set your own theme colour.

## Load only what you use

`all.css` has everything. An application that keeps running can load it once. A website is faster with only the parts that its pages use. This command finds them by their classes and writes the imports.

```sh
pnpm exec jsy-css src > src/jsy.css
```

Import `jsy.css` in place of the package. Run the command again when you use a new part. You can also write the list yourself, in any order. `foundation.css` always belongs to it.

```css
@import "@24vlh/jsy-css/foundation.css";
@import "@24vlh/jsy-css/components/button.css";
@import "@24vlh/jsy-css/components/field.css";
```

## Add icons

Five groups of icons come with the package: `core`, `desktop`, `website`, `saas` and `social`. Use the SVG file of a group in plain HTML.

```html
<svg class="jsy-icon" viewBox="0 0 24 24" aria-hidden="true">
  <use href="./jsy/icons/desktop.svg#backup"></use>
</svg>
```

A browser takes these files only from a server. On a page that you open from disk, put the drawing itself into the `svg`. The guide has the code of each icon.

With a build tool, import single icons. Your application then holds no others.

```js
import { backupIcon } from "@24vlh/jsy-css/icons/desktop.js";
```

States, messages and rejected fields draw their own sign. If your page has a content security policy, allow it with `img-src data:`.

## Build it

You need the versions of Node.js and pnpm named in `.node-version` and `package.json`. This starts the guide on your computer and shows each change that you make.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

Open <http://127.0.0.1:4201/>. `pnpm build:docs` writes the package to `dist/jsy-css/` and the guide to `dist/docs/`.

[Architecture](ARCHITECTURE.md) explains how the parts fit together, how to add one and how a release is checked. `pnpm check` runs every check. It needs Chromium, which `pnpm exec playwright install --only-shell chromium` downloads.

## Browsers

JSY CSS needs a browser from 2024 or later: Chrome and Edge 123, Firefox 125, Safari 17.5 or newer. Parts that use later features have a simpler form for the others. Every release is tested in Chromium. The same checks also ran in Firefox and in WebKit, the engine of Safari, on Linux. What is still open there stands in the [changelog](CHANGELOG.md). Nobody has tried Safari itself yet.

## Questions and faults

Open an [issue](https://github.com/24vlh/jsy-css/issues). Report a weakness that somebody could abuse [privately](SECURITY.md) instead.

## Licence

JSY CSS has the [MIT licence](LICENSE). The IBM Plex Sans fonts come under the [SIL Open Font License](assets/fonts/OFL.txt). Keep both notices when you pass the files on.
