# JSY CSS architecture

For people who change JSY CSS or want to know what they can rely on. To use it, start with the [README](README.md). [Foundations](FOUNDATIONS.md) explains colours, type and layout.

## What belongs here

JSY CSS decides how ordinary HTML looks. It works in every page and with every framework, because it only reads native elements, classes and standard attributes such as `:disabled`, `aria-current` and `aria-invalid`.

| JSY CSS                                          | The page or application                                          |
| ------------------------------------------------ | ---------------------------------------------------------------- |
| Colours, type, spacing, focus, states and layout | Content, data and decisions                                      |
| Signs for states, messages and errors            | When a state applies                                             |
| Look of a dialog, menu or tab list               | Opening, closing, keyboard and focus, unless the browser does it |

Everything stays inside elements with the class `jsy`. A neighbour outside keeps its own look.

## Files

Load `all.css`, or `foundation.css` first and then the parts in use. Both ways come from the same source and give the same result. The order of the parts makes no difference, because every file declares the same cascade order.

```css
@layer jsy.tokens, jsy.base, jsy.layout, jsy.components, jsy.patterns, jsy.joins, jsy.utilities;
```

Every selector weighs nothing, so the layer alone decides which rule wins. `jsy.joins` holds the rules for a part that stands on or inside another one, such as a button in a split button.

Styles of a page that are in no layer always win over JSY CSS.

| Export from `@24vlh/jsy-css`         | Purpose                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------- |
| `all.css`, or the package name alone | Foundation and every part                                                  |
| `foundation.css`                     | Layer order, colours, type, base elements, page layout and accessibility   |
| `components/NAME.css`                | One part, such as a button, a table or a dialog                            |
| `patterns/NAME.css`                  | A part that arranges others, such as an application frame or a site header |
| `fonts.css`                          | IBM Plex Sans in small files. A browser loads those that a page needs      |
| `developer.css`                      | Everything for a handbook with code, in one file                           |
| `icons/SET.svg`, `.json`, `.js`      | Icons as a sprite, as data and as single imports with types                |
| `parts.json`                         | The parts in their order and the file of each class                        |
| `values.json`                        | The colours, sizes and distances as numbers, for a program without CSS     |

The command `jsy-css FOLDER` writes the imports for the classes that a project uses. Each part has a page in the guide, which names its classes and its files.

The icon groups are `icons/core`, `icons/desktop`, `icons/website`, `icons/saas` and `icons/social`, each as `.svg` and `.json`.

## Names

- `.jsy-card` is a part, `.jsy-card__title` a piece of it and `.jsy-button--quiet` a variant of another part.
- `--jsy-` starts a public setting. `--_jsy-` is internal and can change at any time.
- Parts use roles such as `--jsy-color-action`, never a colour itself.

## Source

| Folder                                 | Content                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `src/tokens`, `src/base`, `src/layout` | Together `foundation.css`                                               |
| `src/components`                       | One file for each part                                                  |
| `src/patterns`                         | Parts that arrange other parts, such as an application shell            |
| `assets`                               | Fonts and their licence                                                 |
| `docs/pages`, `docs/examples`          | Text and working example of each guide page                             |
| `docs/frames`                          | Small pages that an example shows in a frame                            |
| `scripts`                              | Build, guide and checks                                                 |
| `tests`                                | Offline checks (`*.test.mjs`) and checks in a browser (`*.browser.mjs`) |

[values.json](values.json) holds the colours, sizes and distances that JSY CSS, JSY Angular and JSY Desktop share. A test fails when a token differs from it. It also fails when the colour of an application looks like a yes, a warning or a no, and when a second button does not stand out from its ground.

Each file of the package has a limit for its size in `scripts/build.mjs`, compressed as a server sends it. The build stops above it.

## Add a part

1. Write `src/components/NAME.css`. Wrap every selector in `:where()` below `.jsy`, so that a page can change it with one class. A rule that changes a part inside this one goes into the layer `jsy.joins`. `pnpm check` refuses a selector that weighs more. Use logical properties, so that it also works from right to left. Cover hover, pressed, focus, selected, disabled, invalid, empty and very long content where they apply.
2. Import it in `src/all.css`, the only list of parts. The guide and the command `jsy-css` use the same order.
3. Add the page to `scripts/catalogue.mjs`.
4. Write `docs/pages/NAME.html` with one `<!-- example -->` marker and `docs/examples/NAME.html` with `id="sample"` and `class="jsy"` on its root. Say when to use the part, what it does by itself and what the page has to do. An example works without the guide and has no styles of its own. The guide finds its stylesheets from the classes.
5. If it needs a script, write `docs/examples/NAME.js`. The guide loads it. The example must stay usable without it.
6. Write `tests/parts/NAME.browser.mjs` for what a person does with it, by keyboard and pointer, with and without the script. Break the part on purpose once and see the check fail for this reason. Then run `pnpm check`.

A list can hold thousands of rows, so a rule must not cost more on a long page. After every change a browser asks which elements the rules with `:has()` could reach, and it takes the answer for all of them together. `scripts/reach.mjs` names a rule that makes this expensive, and `pnpm test` refuses it.

- **One element asks and others follow.** Let the one that asks set an internal value, and let the others read it in the layer `jsy.joins`, such as `display: var(--_jsy-word, revert-layer)`. A rule such as `.jsy-list:has(> li:nth-child(20)) > li` makes the browser style every row after each change. `.jsy-row:has(:checked) .jsy-row__name` does the same with the name of every row, because the browser remembers which names follow a question and not where they stand. `revert-layer` works like this only in an ordinary property. In a value of its own, such as `--_jsy-fill`, Firefox takes it for no value at all, so write the ordinary value there. `pnpm test` refuses the other.
- **A row asks about the rows after it.** Name the last one instead: `li:nth-last-child(1 of li:not([hidden]))`. With `:has(~ li)` a change in one row styles all rows before it. In a short group the question may stay, with the name of the part before it.
- **An element without a name stands before others,** as in `:has(.panel) ~ .jsy-shell__footer`. Everything that comes or goes then styles all its later neighbours. Let the parent ask: `:has(.panel) > .jsy-shell__footer`.
- **A neighbour can be anything,** as in `.jsy-text > * + *` or `.jsy-switch + *`. The browser then watches the neighbours in every list and styles all rows when one goes. Write `:not(:first-child)`, or put the parent first: `:where(.jsy-text > *):is(.jsy-word + *)`.
- **The whole page asks about one part,** as in `html:has(.jsy-selection__bar) { --_jsy-bars: 4.5rem }`. Everything on the page inherits the value, so the browser styles all of it when the bar comes. Give the value to the part that reads it: `html:has(.jsy-selection__bar) .jsy-toast-region--viewport`.
- **Room for a bar that stays in view.** The element around the bar sets one of the `--_jsy-room-` values and `src/base/elements.css` reads it for every control.

`tests/long-lists.browser.mjs` changes a word and chooses a row among 2,000, and counts how many elements the browser styles again. It does the same when a bar comes to the lower edge.

An application puts elements of its own between the parts, such as `<app-root>` around the whole page, a component for the menu or `<picture>` around an image. A part has to work with them.

- A part that holds to the window, such as the site header, looks for its page with `.jsy:has(.jsy-NAME)`, never with `:has(> .jsy-NAME)`.
- A part that has to be a direct child gets `display: contents` on an element around it, when that element has no class and holds nothing else. Rules for the part reach through this one element.
- A frame for a picture reaches the `img` through `<picture>` and through `.jsy-media`.

`tests/application.browser.mjs` adds such elements to every example and compares the place of everything before and after.

## Checks and releases

The package holds every rule of the source without spaces and comments. `scripts/compact.mjs` also writes `:where(.jsy :is(.a, .b))` as `:where(.jsy .a), :where(.jsy .b)`, because a browser compares a rule that ends in no single class with every element of a page. Both forms choose the same elements with the same weight. Each build compares source and package, declaration by declaration, and stops at a difference. It also stops at a value that an application would break by minifying the styles once more.

`pnpm check` looks for private content, formatting and selectors that leave the `jsy` area. It runs the offline tests, builds the package and installs it in an empty project. A browser then opens every guide page and example, with the complete stylesheet, with single parts and in reversed order. It checks contrast, keyboard, touch sizes, large text, forced colours and pages without scripts. `tests/looks.browser.mjs` opens every example again in each appearance, in four widths, from right to left, with text at 200 percent and as on paper. `tests/keyboard.browser.mjs` goes through each example with the Tab key, and `tests/stays.browser.mjs` scrolls everything that should stay in view. `tests/planted.browser.mjs` breaks pages on purpose, one fault for each of these checks, and fails when a check does not notice.

The browser checks run side by side, each in a page of its own. These settings help while you work on one part.

| Setting          | Effect                                                                        |
| ---------------- | ----------------------------------------------------------------------------- |
| `BROWSER=webkit` | Runs the checks in the engine of Safari, or in Firefox with `firefox`         |
| `ONLY=selection` | Runs only the checks with that word in their name. Commas separate several    |
| `WORKERS=2`      | Sets how many run at once, four by default                                    |
| `SHOTS=folder`   | Saves a picture of each page that failed. Choose a folder outside the project |
| `LATE=400`       | Lets styles, menus, the end of a dialog and movements come up to 400 ms late  |
| `SPLIT=2/4`      | Runs the second of four parts, each on another computer                       |

`LATE` makes a check fail every time when it reads a page too early. Without it such a check fails only on a busy computer. In WebKit it also keeps the page busy between the focus and the scroll to it.

On GitHub `Verify` runs everything in Chromium on Linux and Windows, and once with `LATE`. `Other browsers` runs everything in Firefox and WebKit when somebody starts it, with `late` as an input. Each run is divided among several computers, and its last job says whether every check passed in exactly one part.

A check that fails runs once more alone. When it passes then, it has given two answers for the same page. That counts as a failure of the check, and it has to be corrected before a release.

A release is one signed commit and tag with the tested package, the guide as a ZIP and `SHA256SUMS.txt`. A fix raises the last number, an addition the middle one and a change that breaks pages the first one. JSY Angular accepts exactly one version, so both are released together.
