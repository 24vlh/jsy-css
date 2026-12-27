# Using the foundation

Load `foundation.css` or `all.css`. Put `class="jsy"` on the body or a container. Put the following attributes on that same element. A nested `.jsy` starts with inherited choices, so a compact panel can keep the surrounding page's colour scheme and type size. A sibling outside the outermost surface keeps its own styles.

| Attribute             | Default                      | Other values                                                   |
| --------------------- | ---------------------------- | -------------------------------------------------------------- |
| `data-jsy-appearance` | `system` follows the browser | `light`, `dark`, `contrast`                                    |
| `data-jsy-theme`      | `rust`                       | `blue`, `green`, `teal`, `indigo`, `violet`, `slate`, `custom` |
| `data-jsy-density`    | `regular`                    | `compact`                                                      |
| `data-jsy-scale`      | `100`                        | `125`, `150`, `200` percent of the root text size              |
| `data-jsy-motion`     | Omit to follow the system    | `reduce` disables transitions, animations and smooth scrolling |

The page chooses and stores any preferences. The CSS requires support for cascade layers, `light-dark()` and `color-mix()`. Check the target engine before embedding it in a web view.

## Colour

Themes set the action colour and its label together. Use a custom pair on a `.jsy` surface with `data-jsy-theme="custom"`. Check the pair in both appearances, including hover and focus states.

```css
.jsy[data-jsy-theme="custom"] {
  --jsy-theme-action: light-dark(#4b2576, #ddc2ff);
  --jsy-theme-on-action: light-dark(white, #21183d);
}
```

Read the [palette and role defaults](src/tokens/colour.css) for the exact values. Use the following roles with the `--jsy-color-` prefix. For example, a control boundary uses `var(--jsy-color-border-strong)`. Properties beginning with `--_jsy-` are internal.

| Roles                                                   | Use                                                                                    |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `canvas`, `surface`, `surface-soft`                     | Page background, distinct regions and subtle regions                                   |
| `raised`                                                | Panels, dialogs, menus, cards and lists on any of those backgrounds                    |
| `text`, `text-muted`                                    | Body text and secondary information on those backgrounds                               |
| `border`, `border-strong`, `focus`                      | Decorative dividers, essential boundaries and keyboard focus                           |
| `action`, `action-hover`, `action-pressed`, `on-action` | Links, filled actions in each state and the label on a filled action                   |
| `hover`, `pressed`                                      | Translucent layer over any background under the pointer and while pressed              |
| `disabled`, `disabled-border`                           | Text and edge of a control that cannot be used                                         |
| `track`                                                 | Empty part of a progress bar, meter or switch                                          |
| `action-soft`, `backdrop`                               | Tinted area with ordinary text, and translucent overlay                                |
| `info`, `positive`, `warning`, `negative`               | Feedback text paired with the corresponding `-soft` background and an explicit message |
| `group`                                                 | Ground of a box or a card: soft on a page or a light part, light on something soft     |
| `ground`                                                | What a part stands on: the page, or the soft box around it                             |
| `button`, `button-line`, `frame`, `chosen`              | Fill and line of a second button, frames in high contrast, the current page of a menu  |
| `on-negative`                                           | Label on a filled `negative` button                                                    |
| `paper`, `on-paper`                                     | A field that stays white in every appearance, such as the one behind a QR code         |
| `mark`, `on-mark`                                       | A match that a search found. The `mark` element uses them by itself                    |
| `data-1` to `data-6`                                    | Series of a chart, always in this order. Name each series in words too                 |

The [value file](values.json) lists the colours, sizes and distances of the design system. `tests/values.test.mjs` fails when a token differs from it. Text keeps at least 4.5:1 and signs and required edges at least 3:1.

The palette of the series keeps neighbours apart for colour-blind people. Someone who asks the system for more contrast gets darker lines and secondary text in every appearance. Paper always gets the light colours.

Contrast mode uses yellow actions, black backgrounds and white text. It outlines the hovered or chosen item because it has no soft colours. Browser forced colours use system colours. Shadows disappear in both cases. Keep borders and labels meaningful without relying on colour or elevation alone.

## Type and layout

The [metric defaults](src/tokens/metrics.css) are inherited. Change family lists with `--jsy-font-body` (optional JSY Plex, then system sans serif) and `--jsy-font-mono` (system monospace). The optional `fonts.css` registers IBM Plex Sans at 400, 600 and 700. Headings use 600. The body line height is 1.5 and reading is 1.75.

| Property             | Size at 100%    | Line height | Use                                                                         |
| -------------------- | --------------- | ----------- | --------------------------------------------------------------------------- |
| `--jsy-type-small`   | 14px            | 20px        | Labels, hints and secondary text                                            |
| `--jsy-type-body`    | 16px            | 24px        | Text, controls and `h4`                                                     |
| `--jsy-type-lead`    | 18px            | 26px        | `h3` and an introduction                                                    |
| `--jsy-type-heading` | 22px            | 30px        | `h2`                                                                        |
| `--jsy-type-title`   | 28px            | 36px        | `h1`                                                                        |
| `--jsy-type-display` | 28px up to 44px | 1.2         | `h1` of a reading page or a cover. The only size that grows with the window |

The titles of three patterns follow the width of their own part instead, so they also fit a narrow column: `.jsy-cover__title` up to 72px, `.jsy-place__title` up to 56px and `.jsy-invitation__title` up to 40px.

A size follows the text scale of its region, never the text around it. Small text inside small text keeps its 14px.

| Class          | Layout and defaults                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------- |
| `.jsy-wrap`    | Centred container up to 82.5rem with a fluid 1–3rem gutter                                         |
| `.jsy-section` | Fluid 2–5.5rem vertical padding                                                                    |
| `.jsy-reading` | Reading measure of 66ch with relaxed leading                                                       |
| `.jsy-stack`   | One column with a gap between children                                                             |
| `.jsy-cluster` | Wrapping row with an inline gap                                                                    |
| `.jsy-grid`    | As many columns as fit. Set `--jsy-column-min` on the grid to change the preferred minimum of 18em |

Each of these has variants for less or more space and for the position of its items. The [layout page](docs/pages/layout.html) lists them. Use `.jsy-grow` for the part of a cluster that takes the free space and `.jsy-measure` to keep a form or a short text narrow.

Use these classes inside or on a `.jsy` surface. The stack, cluster and grid replace the block margins of their direct children with gaps.

In an application a component often puts an element of its own around a part. When that element has no class and holds nothing else, the site header, the consent notice, a row of pages, the pieces of a shell and a side panel behave as if it were not there. An element with a class keeps its place in the layout. Give it the class of the part instead.

The default grid minimum follows the grid’s text size. `.jsy-grid--short` lowers it to 9em for short fields and values. At a 16px root, increasing the local scale from 100% to 200% moves the preferred column width from 288px to 576px. A grid that needs a fixed threshold relative to the document root can set `--jsy-column-min: 18rem`. A column can always shrink to fit a narrower container.

Each size has a matching `--jsy-line-height-` property. Headings use no extra letter spacing. Set `--jsy-tracking-heading` to change that.

The [layout examples](docs/pages/layout.html) compare one reading across six contexts. In the [desktop example](docs/examples/layout.html), the grid follows the outer density. The tools and the table use nested surfaces so each can keep its own spacing while the text scales throughout.

| Spacing property       | Regular | Compact |
| ---------------------- | ------- | ------- |
| `--jsy-gap-inline`     | 0.75rem | 0.5rem  |
| `--jsy-gap`            | 1rem    | 0.75rem |
| `--jsy-inset`          | 1.5rem  | 1rem    |
| `--jsy-row-padding`    | 0.75rem | 0.5rem  |
| `--jsy-row-height`     | 4rem    | 3.25rem |
| `--jsy-control-height` | 2.75rem | 2.25rem |

Use `--jsy-control-target` as a minimum, leaving room for enlarged text. It floors control size at 2.25rem, or 44px when a coarse pointer is available. Density leaves text size unchanged.

Corners use `--jsy-radius-small` (0.25rem), `--jsy-radius-default` (0.5rem) and `--jsy-radius-panel` (0.75rem). Only menus and hints have a shadow, `--jsy-shadow-overlay`. A group has a soft fill and no line. A list needs no group around it.

An application stands on `surface-soft`: its header, tabs and menu, without lines between them. The work lies on one sheet in `canvas`. A strong line in `border-strong` says that something is typed or chosen. A second button has bold words in the middle and is quieter than that. In light it is white with a pale line, `--jsy-color-button-line`, of at least 1.9:1 against its ground. That is more than a line that only separates and less than the one of a field. In dark it has a soft fill of at least 1.3:1 and no line. A button that shows the chosen value, such as a question of the filter bar, has the strong line and words of normal weight like every other choice. High contrast has no fills and draws every frame, through `--jsy-color-frame` and `--jsy-color-button-line`.

The ordinary button is made for a page and is not bent for rare places. On a picture, a coloured section or a header with a colour of its own, a class says what lies behind the words: `jsy-buttons-solid`, `jsy-buttons-glass`, `jsy-buttons-soft` or `jsy-buttons-line`. It stands on the button or on the place around it, and says nothing about weight or colour. The last one draws a line in the colour of the words. Bold words in the middle still tell it from a field. On white, on black and on every coloured ground of the library the words of all four read 4.5:1 or better. A solid and a see-through one have an edge of at least 1.9:1 on any picture.

Movement follows what moves. A control answers in `--jsy-motion-duration` (120ms), a panel in `--jsy-motion-duration-panel` (180ms) and a whole page in `--jsy-motion-duration-page` (280ms). Something that arrives uses `--jsy-motion-enter`, something that leaves `--jsy-motion-leave`, and both travel at most `--jsy-motion-distance` (0.5rem). With reduced motion all of them are zero.

Three layers lie above the page: `--jsy-layer-sticky` for headers, `--jsy-layer-bar` for a bar at the edge of the window and `--jsy-layer-toast` for messages. Dialogs, menus and hints need no number, because the browser puts them on top. A message never covers a bar at the lower edge. `--jsy-bars-height` on `html` says how far such bars reach into the window, and without it one line of controls counts for a bar.

On paper the text is black on white, whatever the appearance on screen. Headings stay with their text, pictures and table rows are not cut in two and a long table repeats its headings on every sheet. A scrolling area prints in full, and `.jsy-reading` adds the address after each link to another site. Rows of pages, menus and controls of a pane stay out. A page needs no print style of its own.

Keyboard focus uses a 2px outline with a 2px offset. Use `.jsy-sr-only` for text that should stay available to assistive technology. It becomes visible when it or a descendant receives focus. The native `hidden` attribute hides content even when a layout class sets its display.
