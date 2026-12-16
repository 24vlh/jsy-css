# Using the foundation

Load `foundation.css` or `all.css`. Put `class="jsy"` on the body or a container. Put the following attributes on that same element. A nested `.jsy` starts with inherited choices, so a compact panel can keep the surrounding page's colour scheme and type size. A sibling outside the outermost surface keeps its own styles.

| Attribute             | Default                      | Other values                                                   |
| --------------------- | ---------------------------- | -------------------------------------------------------------- |
| `data-jsy-appearance` | `system` follows the browser | `light`, `dark`, `contrast`                                    |
| `data-jsy-theme`      | `rust`                       | `blue`, `green`, `teal`, `indigo`, `violet`, `custom`          |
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

| Roles                                     | Use                                                                                    |
| ----------------------------------------- | -------------------------------------------------------------------------------------- |
| `canvas`, `surface`, `surface-soft`       | Page background, distinct regions and subtle regions                                   |
| `text`, `text-muted`                      | Body text and secondary information on those backgrounds                               |
| `border`, `border-strong`, `focus`        | Decorative dividers, essential boundaries and keyboard focus                           |
| `action`, `action-hover`, `on-action`     | Links, filled actions and the label on a filled action                                 |
| `action-soft`, `backdrop`                 | Tinted area with ordinary text, and translucent overlay                                |
| `info`, `positive`, `warning`, `negative` | Feedback text paired with the corresponding `-soft` background and an explicit message |

Contrast mode uses yellow actions, black backgrounds and white text. Browser forced colours use system colours. Shadows disappear in both cases. Keep borders and labels meaningful without relying on colour or elevation alone.

## Type and layout

The [metric defaults](src/tokens/metrics.css) are inherited. Change family lists with `--jsy-font-body` (optional JSY Plex, then system sans serif) and `--jsy-font-mono` (system monospace). The optional `fonts.css` registers IBM Plex Sans at 400, 600 and 700. Headings use 600. The body line height is 1.55, reading is 1.8 and headings use 1.12.

| Class          | Layout and defaults                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------- |
| `.jsy-wrap`    | Centred container up to 82.5rem with a fluid 1–3rem gutter                                         |
| `.jsy-section` | Fluid 2–5.5rem vertical padding                                                                    |
| `.jsy-reading` | Reading measure of 66ch with relaxed leading                                                       |
| `.jsy-stack`   | One column with a gap between children                                                             |
| `.jsy-cluster` | Wrapping row with an inline gap                                                                    |
| `.jsy-grid`    | As many columns as fit. Set `--jsy-column-min` on the grid to change the preferred minimum of 18em |

Use these classes inside or on a `.jsy` surface. The stack, cluster and grid replace the block margins of their direct children with gaps.

The default grid minimum follows the grid’s text size. At a 16px root, increasing the local scale from 100% to 200% moves the preferred column width from 288px to 576px. A grid that needs a fixed threshold relative to the document root can set `--jsy-column-min: 18rem`. A column can always shrink to fit a narrower container.

Use `--jsy-line-height-heading` and `--jsy-tracking-heading` to adjust heading leading and letter spacing. Identity text shares the heading size and tracking. Large metric values use the same tracking.

The [layout examples](docs/pages/layout.html) compare one reading across six contexts. In the [desktop example](docs/examples/layout.html), the grid follows the outer density. The tools and the table use nested surfaces so each can keep its own spacing while the text scales throughout.

| Spacing property       | Regular   | Compact   |
| ---------------------- | --------- | --------- |
| `--jsy-gap-inline`     | 0.75rem   | 0.5rem    |
| `--jsy-gap`            | 1.375rem  | 0.875rem  |
| `--jsy-inset`          | 1.75rem   | 1.125rem  |
| `--jsy-row-padding`    | 0.9375rem | 0.5625rem |
| `--jsy-control-height` | 2.875rem  | 2.375rem  |

Use `--jsy-control-target` as a minimum, leaving room for enlarged text. It floors control size at 2.375rem, or 44px when a coarse pointer is available. Density leaves text size unchanged.

Keyboard focus uses a 3px outline with a 3px offset. Use `.jsy-sr-only` for text that should stay available to assistive technology. It becomes visible when it or a descendant receives focus. The native `hidden` attribute hides content even when a layout class sets its display.
