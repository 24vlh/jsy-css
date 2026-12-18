# JSY CSS architecture

The [foundation](FOUNDATIONS.md) supports independently selectable components. The [HTML guide](README.md#run-the-html-guide) provides runnable examples and their markup.

## What belongs here

JSY CSS owns the visual behaviour of ordinary HTML. A page can adopt it in a single region by putting `.jsy` on a container. A full page can put it on the body. Base rules stay inside that scope. An adjacent unstyled form must keep its original appearance.

Use the native element that carries the meaning. A button performs an action and a link has a destination. CSS reflects states such as `:disabled`, `:focus-visible`, `[aria-expanded]` and `[aria-invalid]`. The browser or the page changes those states. Every component must be expressible in HTML without a framework selector, generated attribute or script dependency.

### Interaction and focus

The browser handles named groups of `details`, modal focus containment and native popover dismissal. A drawer shares its dialog’s semantics and styles. Its modifier changes placement and dimensions and follows the reading direction. Keep the title and close action near the start so the first focus target stays visible with large text.

The host chooses when to require a modal, whether to allow multiple open disclosures and how to activate tabs. In the [tabs example](docs/examples/tabs.js), the host keeps one tab in the focus order per list, updates `aria-selected` and hides inactive panels. The [tooltip example](docs/examples/tooltips.js) keeps hints available on hover or focus and dismisses them with Escape. Interactive content belongs in a popover or dialog. These examples remain outside the package.

## One package with two ways to load it

| Export from `@24vlh/jsy-css`    | Purpose                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------- |
| `all.css`                       | Foundation and all components                                                   |
| `foundation.css`                | Layer order, tokens, typography, base elements, layouts and accessibility rules |
| `components/button.css`         | Buttons and anchors with button styling, including busy and pressed states      |
| `components/link.css`           | Text, quiet, action and round links                                             |
| `components/icon.css`           | Inline SVG sizing and paint using the current text colour                       |
| `components/field.css`          | Labels, hints, errors, text inputs, textareas, selects and ranges               |
| `components/choice.css`         | Grouped choices, checkboxes, radios and selectable cards                        |
| `components/combobox.css`       | Editable selection, anchored or inline listbox and highlighted options          |
| `components/segmented.css`      | Wrapping groups of single-choice radio labels                                   |
| `components/chip.css`           | Fixed labels and removable selections                                           |
| `components/date-time.css`      | Responsive pairing of native date and time fields                               |
| `components/reorder.css`        | Ordered rows, drag handles, insertion marks and move actions                    |
| `components/toast.css`          | Bounded notification regions in the document or at a viewport edge              |
| `components/switch.css`         | On and off settings with native checkbox state and a moving thumb               |
| `components/quantity.css`       | Editable quantities and optional step buttons                                   |
| `components/file.css`           | Native file inputs, drop targets, selection lists, sizes and per-file errors    |
| `components/status.css`         | Status indicators and badges for categories or counts                           |
| `components/progress.css`       | Native progress bars, spinners and skeleton placeholders                        |
| `components/outcomes.css`       | Responsive lists of named results with optional progress indicators             |
| `components/notice.css`         | Inline information, success, warning and error messages                         |
| `components/disclosure.css`     | Native details and summaries, standalone or grouped into accordions             |
| `components/tabs.css`           | Horizontal and vertical tab lists, selection, disabled states and panels        |
| `components/dialog.css`         | Native dialogs, full-screen views, backdrops and drawers at either inline edge  |
| `components/tooltip.css`        | Inline descriptions and floating text hints                                     |
| `components/popover.css`        | Native popovers with anchor positioning and a centred fallback                  |
| `components/menu.css`           | Split buttons and command menus with nested and disabled actions                |
| `components/data.css`           | Metric cards and responsive term and value pairs                                |
| `components/table.css`          | Native tables, scroll areas, sticky headings, pinned row headers and selection  |
| `components/pagination.css`     | Page navigation, current page and page number controls                          |
| `components/navigation.css`     | Named destinations, labelled rails and breadcrumb trails                        |
| `components/toolbar.css`        | Wrapping groups of commands and contextual actions                              |
| `components/meter.css`          | Native capacity meters with optional warning and negative tones                 |
| `components/trend.css`          | SVG line charts, sparklines, external axis labels and an inspection marker      |
| `components/timeline.css`       | Ordered events with timestamps and an optional current step                     |
| `components/log.css`            | Scrollable log entries with time, source and wrapping messages                  |
| `components/comparison.css`     | Review changes and conflicts or compare two or three alternatives               |
| `components/dependencies.css`   | Providers and dependent items in nested lists                                   |
| `components/steps.css`          | Ordered stages with a numbered current step                                     |
| `components/collection.css`     | Nested lists with separate selection and inspection targets                     |
| `components/card.css`           | Content, media and action cards with optional horizontal layout                 |
| `components/figure.css`         | Responsive media frames, figures, captions, credits and enlargement links       |
| `components/video.css`          | Video headings, status, duration and timed transcript rows                      |
| `components/prose.css`          | Long-form text, quotes, credits, marked passages, citations and references      |
| `components/contents.css`       | Section links, heading anchors and previous or next documents                   |
| `components/code.css`           | Captioned code, filenames and wrapped or horizontally scrollable lines          |
| `components/identity.css`       | Site identity link with an optional mark                                        |
| `components/link-groups.css`    | Responsive groups of named destinations and optional featured illustrations     |
| `components/story.css`          | Story title, summary, optional media and publication metadata                   |
| `components/article-list.css`   | Summary lists with separators or responsive columns                             |
| `components/overview.css`       | Linked summaries with optional thumbnails and current page                      |
| `components/visits.css`         | Responsive list of dated links to individual entries                            |
| `components/actions.css`        | Primary and secondary links or buttons that wrap and stack in narrow spaces     |
| `components/features.css`       | Ordered feature descriptions with native numbering and separators               |
| `components/answer-card.css`    | Expandable tickets, immediate choice feedback and reversible two-sided cards    |
| `components/page-directory.css` | Grouped links with summaries, context and a visible current page                |
| `patterns/shell.css`            | Application header, optional sidebar, content and footer                        |
| `patterns/workspace.css`        | Responsive record list, properties pane and optional resize handle              |
| `patterns/project.css`          | Project header, section links, nested navigation, file rows and line changes    |
| `patterns/launcher.css`         | Labelled launch links, optional adjacent controls and a compact list            |
| `patterns/plan.css`             | Proposal, checks and actions arranged by available width                        |
| `patterns/directory.css`        | Wrapping filters and a list of results in columns or compact rows               |
| `patterns/carousel.css`         | Native horizontal list, snap positions and a header with optional controls      |
| `patterns/gallery.css`          | Responsive image groups, a featured layout and an optional dialog viewer        |
| `patterns/playlist.css`         | Responsive player and queue, poster links, duration badges and current item     |
| `patterns/document.css`         | Responsive contents, reading column, section marks and focus mode               |
| `patterns/manual.css`           | Example stages, implementation notes, reference tables and source dialogs       |
| `patterns/masthead.css`         | Site header, primary links, compact disclosure and grouped destinations         |
| `patterns/footer.css`           | Site introduction, grouped links and utility row                                |
| `patterns/cover.css`            | Split and panoramic publication covers                                          |
| `patterns/featured.css`         | Lead feature and supporting stories                                             |
| `patterns/place.css`            | Place name, introduction, optional media and structured details                 |
| `patterns/itinerary.css`        | Numbered stops, connecting line, stop details and fragment targets              |
| `patterns/invitation.css`       | Invitation copy with optional media, duration, image strip or adjacent actions  |
| `patterns/setup.css`            | Feature or selection area with an optional summary alongside or below it        |
| `patterns/question.css`         | Responsive prompts, choices, optional context and explicit result labels        |
| `fonts.css`                     | Optional local font faces, with relative asset URLs and the font licence        |

Use either the complete stylesheet or the selective route. Both come from the same sources. For a selective build, load the foundation once and add the components used in the markup. Font files remain optional for both routes. A system font stack keeps text usable without them.

Each public entry gets the same cascade order from [layers.css](src/layers.css). The build bundles it into the output so independent imports also establish the order when loaded first. Consumers need no separate layer file.

For a button with an inline SVG, a bundler can load these files from the installed package.

```css
@import "@24vlh/jsy-css/foundation.css";
@import "@24vlh/jsy-css/components/button.css";
@import "@24vlh/jsy-css/components/icon.css";
```

For plain HTML, copy the selected files from the installed package into the site's static assets, preserve relative paths and link them in the same order. No runtime package resolver is needed in the browser.

### Selection controls

The [station picker](docs/examples/station-picker.html) starts with a native select. The optional [example script](docs/examples/selection.js) keeps the submitted values in that select while the user searches. It uses a labelled combobox and a listbox with a single active suggestion. Anchor positioning lets the list open in a native popover. Where anchoring is unavailable the list stays in the flow. The application supplies the options, matching rules and acceptance policy.

Use native radios inside `.jsy-segmented` for one choice from a short list. Use a button with `.jsy-chip` and an accessible removal label for each removable value. A span with the same class represents a fixed label. After removal the example focuses the next chip, the previous chip or the search field, in that order.

The [control panel](docs/examples/panel.js) applies station filters to both the list and the comparison table. The status radios and table switch continue to work without scripts. The readings and totals stay independent of these local filters.

### Choosing stations and preparing reports

The [report desk](docs/examples/desk.html) composes three independent examples. Each uses native controls and the same [station readings](scripts/stations.mjs). Only the example scripts know how to select stations or prepare a report.

- Use `.jsy-split-button` for two adjacent buttons. The second opens a native `.jsy-popover.jsy-menu`. The [command example](docs/examples/menus.js) manages focus, typeahead and one submenu in the same popup. An unavailable command stays reachable with the arrow keys. The handler checks `aria-disabled` before dispatching an action. Use links for navigation.
- The [collection example](docs/examples/filters.js) keeps draft criteria separate from the last successful chips, order and page. Only the latest search can replace that result. Checkboxes keep their original identities across pages. A remote host can retain the same selection by storing stable IDs across responses.
- The [guided form](docs/examples/guided-forms.js) uses the existing steps, fields and buttons. Backward movement keeps native input values. The host chooses how to validate, when to retry and what a completed report contains. A change to the selected stations invalidates an unfinished review. A completed report remains a snapshot until the user starts another one.

### Planning a station round

The [round planner](docs/examples/rounds.html) combines three independent controls. Its [page script](docs/examples/rounds.js) previews the six stations in the chosen order. Editing the departure or moving a station invalidates the preview. Dismissing its notification leaves the preview available. Reloading restores the sample.

Pair native date and time inputs inside `.jsy-date-time`. The [date example](docs/examples/date-time.js) checks a visit date with an optional clock reading or a pair of dates. It uses UTC solely to format the calendar and clock fields without shifting their values. The host chooses the locale, time zone interpretation, scheduling limits and policy for unavailable times.

Use an ordered `.jsy-reorder` list with one handle and two named move buttons per row. The [example](docs/examples/reorder.js) offers a cancellable move before changing the document order. It updates positions, announces the result and keeps focus with the moved item. Only the handle captures pointer movement. The host decides whether to accept or persist a move.

Place notices in a `.jsy-toast-region__stack` inside a named `.jsy-toast-region`. The stack scrolls beyond `--jsy-toast-limit` and places actions beside the message from 36em. Add `.jsy-toast-region--viewport` for fixed placement. The optional `--top`, `--start` and `--center` modifiers change its edge or alignment. The [example queue](docs/examples/notifications.js) owns timing, overflow, announcements and dismissal. Critical problems stay available outside the queue.

### Cards and directories

Use an article for an independent story or a figure for a chart. The [card examples](docs/examples/cards.html) use an optional `.jsy-card__media` followed by a `.jsy-card__body`. Images keep their proportions. An action group at the end of the body aligns with its neighbours when space allows. Use separate links and buttons for separate actions. The soft variant uses the current surface colours. A direct fragment link highlights its target card.

Use `.jsy-directory__list` on a list of results. Set `--jsy-directory-column` to a CSS length on the list or its container for the preferred minimum column width, 18em by default. A column can shrink to the available space. For compact rows, add `.jsy-directory__list--rows` to the list and `.jsy-card--horizontal` to each card. Media and text wrap when their preferred widths of 12em and 22em plus spacing no longer fit.

The [directory script](docs/examples/directory.js) filters a local set of names and descriptions. Changing the layout preserves filters and order. The [gallery](docs/examples/gallery.html) and [tool directory](docs/examples/desktop.html) share this behaviour. A host owns the records, matching rules, navigation and any remote requests. A directory can link to independent destinations. Use a collection with checkboxes for batch selection.

### Card carousels

Place a labelled, keyboard-focusable list with `.jsy-carousel__track` inside `.jsy-carousel`. Use one list item per entry. A card is optional. The track fits one whole item, then two at 38em, three at 58em and four at 78em of container width. Set `--jsy-carousel-limit` to an integer from 1 to 4 on the carousel or track to lower the maximum. The default is 4. Native scrolling and snap positions work with no script.

The [optional controls](docs/examples/carousel.js) measure the visible entries from the start of the reading direction and update the range when the track scrolls or resizes. Previous and Next stay focusable at the ends. If all entries fit, the controls disappear and focus returns to the list when needed. The list handles arrow keys, Home and End only while it has focus. Links and buttons within a card retain their usual behaviour.

### Figures and image galleries

Use [a figure and caption](docs/examples/figures.html) to keep an illustration, its explanation and its credit together. Wrap an image, picture or video in `.jsy-media`. Supply intrinsic dimensions on the media. The default preserves the natural proportions. An optional `--jsy-media-ratio` accepts a positive CSS ratio such as `4 / 3` and fits the entire image into that frame. Use `.jsy-media--crop` for images that can lose an edge. Set `--jsy-media-position` to a CSS position to keep the subject visible. It defaults to `center`. Both values inherit from the frame or an enclosing group.

Use `.jsy-gallery` on a list of figures. Set `--jsy-gallery-column` on the list or an ancestor to a preferred minimum column width, a positive CSS length that defaults to 16em. Two entries share a row when both fit. Add `.jsy-gallery--featured` to give the first entry a full row. An image link can point to a larger source. Keep its description on the image and the action in the link name.

Place a named `.jsy-media__expand` link beside the image inside a `.jsy-media` frame. On a fine pointer with hover, omitting `data-jsy-expand` or setting it to `"false"` makes the whole image a zoom target. With `"true"` (hover or keyboard focus) or `"always"`, only the corner control opens the image. Touch-first devices always show that control. The SVG uses the `data-arrows` path by default. Set `data-jsy-expand-icon="magnifier"` on the link for the `data-magnifier` group. The glyph and visibility settings are independent.

The [optional viewer](docs/examples/images.js) enhances ordinary links in each `data-images` group. It uses [a native dialog](docs/examples/viewer.html) with the dialog, button and icon styles. Each link keeps its destination for modified clicks and for browsers without the script or modal support. The example announces the position and title, retains captions on load failure and offers a retry. Full detail displays the source at its intrinsic size and gives the scroll area focus for panning. Fitting the image restores directional browsing. Closing returns focus to the original link.

The guide generates its [six illustrations](scripts/scenes.mjs) locally. Their paths and SHA-256 digests are checked against [the reviewed prints](scripts/prints.json). Images and example scripts stay outside the package.

### Video and playlists

Wrap a native video in `.jsy-media` inside `.jsy-video`. Use the source dimensions, a matching poster and an accessible name. The browser owns playback and caption controls. A transcript remains available when the media cannot load. The [example script](docs/examples/video.js) turns timestamps into seek buttons and returns focus to the video. A seek preserves the paused or playing state. Retry reloads the same source and waits for the viewer to press Play.

The [playlist](docs/examples/tide-playlist.html) uses an ordered list of fragment links. Each points to its own video. The queue sits alongside the player at a container width of 52em and below it on narrower surfaces. At 18em or less the label moves below its thumbnail. Use `aria-current="true"` for the selected entry when displaying one video at a time. The example pauses the previous video and preserves its position while the page stays open. It leaves the next selection to the viewer. A product owns any playback policy, persistence and provider integration.

The three local WebM clips use VP9 video and Opus audio. The illustrations and tide curves show fictional stations. A synthesised chime marks each crest. [One cue list](scripts/lessons.mjs) supplies both the readable transcript and the short inline WebVTT track in each example. This lets captions work when opening the exported HTML from disk. Hosts using the inline tracks need to allow data URLs for media. The preview server supports single byte ranges for seeking. The [reviewed media digests](scripts/films.json) cover only the guide’s recordings and posters. The CSS package contains neither the clips nor any player script.

After initial selection the [gallery player](docs/examples/video.js) follows only links to films in its own queue. Other page fragments leave the current film, playhead and playback state alone.

Use the [film theatre](docs/examples/theatre.html) when a viewer can start from several places in a collection. The poster uses `.jsy-poster` in `components/video.css`. It keeps its shape when artwork is missing. Give the action an accessible name and keep the reading link outside it. Use `--jsy-media-ratio` on the poster for a different crop. The optional `.jsy-theatre` in `patterns/playlist.css` sizes a native dialog around an existing playlist and video.

The [search example](docs/examples/film-search.js) retains the displayed results during a pending request. The [theatre example](docs/examples/theatre.js) captures that list and the exact opening element. A change of film or a retry replaces the player and retires the previous listeners. Loading neighbouring entries and changing the window size preserve the player. A moment link opens paused. A user action can request playback. Native media events supply the observed position for chapter highlighting and retry. The product owns access, providers, permissions, history and any automatic continuation.

### Reading and document navigation

Start with `.jsy-reading` from the foundation. The column follows the text size up to `--jsy-reading-measure` (66ch by default). Apply `.jsy-prose` to each section for consistent spacing between its direct children. A chart or player inside that section keeps its own internal layout.

Use the [document pattern](docs/examples/document.html) when readers need to move between sections. At 56em of available space the contents panel sits beside the text and stays in view as the reader scrolls. A short viewport lets the panel scroll independently. Set `--jsy-document-offset` on the document to clear a fixed header. The same offset applies to section targets. Give each heading a stable ID and use ordinary fragment links in the contents and the heading itself. Use `rel="prev"` and `rel="next"` for links between documents.

The [article](docs/examples/article.html) gives each citation a unique address. A source may have multiple links back to passages. Use a focusable list entry for the source, a credit for attribution and `mark` for relevant phrases. The reference links work without scripts.

The [reading example](docs/examples/document.js) tracks location separately from explicit read marks and a single saved section. Resume is a fragment link. The `.jsy-document--focus` modifier centres the column and hides only designated `.jsy-document__extra` regions. Reset clears the controls and restores the default size and measure. All state belongs to this document. The host chooses document order, persistence and any synchronisation.

Use a figure with a caption and a preformatted code element for an [excerpt](docs/examples/code.html). Long lines wrap by default. With `.jsy-code__source--scroll` the source scrolls inside its own box and wraps again for print. The [example controls](docs/examples/code.js) copy only the source text or select it for manual copying when clipboard access fails.

Use `.jsy-manual` for a technical guide. Put working examples in `.jsy-manual__examples` and the implementation and reference in `.jsy-manual__body`. Each example has its own heading, stage and note. Put the source in a labelled dialog with `.jsy-manual__source`. The [Buttons guide](docs/pages/buttons.html) uses the same markup for the running example and its source.

For line numbers, add `.jsy-code__source--numbered` to the preformatted block. Wrap each line inside its code element in `.jsy-code__line`. Preserve the intervening newlines for copying. Numbers are generated by CSS. A code block placed as the only child of a manual’s tab panel shares its frame so the text has room on small screens.

The [two-file example](docs/examples/paired-code.html) starts with one labelled source block per file. The optional selector reveals one at a time. Full preview moves the figure into a native dialog and returns it on close. It never evaluates source or converts the snippets into live markup.

### Website navigation

The [gallery menu](docs/examples/gallery-menu.html) keeps shortcuts and a directory link in HTML. With dialog support it offers a full-screen guide through `.jsy-dialog--full`. A featured link spans the groups. Set `--jsy-feature-position` to frame the image and `--jsy-mark-width` on an identity for a wide mark. Loading and retry apply only to the illustration.

The [sharing example](docs/examples/sharing.js) sends only a supplied public link and title to the device on request. Only Copy link writes to the clipboard. If that fails the address stays selectable. Channels use ordinary links. The application owns the canonical address, channel selection and integrations.

The [field guide](docs/examples/site.html) shares a [header](docs/examples/site-header.html), an [identity](docs/examples/site-identity.html) and a [footer](docs/examples/site-footer.html) with the article, technical guide and gallery. The guide generator marks the current destination at build time. The host chooses the name, artwork, pages and labels. The CSS package contains no site identity or routing logic.

Keep the skip link first in keyboard order. Combine `.jsy-skip`, `.jsy-sr-only` and `.jsy-button` on a link to the main element with `tabindex="-1"`. Use the existing navigation stylesheet for the breadcrumb and give each navigation region a distinct name. Keep the primary links and native disclosure in the same order at all widths.

Place the initially hidden Menu button immediately before the links it controls. Below 52em of available header width the [optional script](docs/examples/masthead.js) reveals the button and lets it collapse the links. At wider sizes the links sit alongside the identity and the Explore panel opens beneath the bar. Escape dismisses the innermost open control and returns focus to its trigger. Without the script, all primary links stay visible and the disclosure opens in the page flow.

Use `.jsy-link-groups` for both a detailed set of destinations and a shorter footer list. Size columns with `--jsy-link-column`. The footer can also contain a single row of utility links. Keep the website structure separate from the application shell so reading pages can scroll naturally and retain ordinary browser navigation.

Use a [page directory](docs/examples/page-directory.html) for a curated list of destinations. Place one link per list item inside a named `nav`. Give each group a heading, reference the title with `aria-labelledby` and connect optional context and summary with `aria-describedby`. The host supplies the URLs, order and visible label for `aria-current="page"`. The list gains a second column at a directory width of 44em unless it has `.jsy-page-directory__list--single`. The [field guide directory](docs/examples/contents.html) demonstrates grouped navigation without scripts.

### Publication covers and content discovery

A cover introduces the page. Put its heading and introduction in `.jsy-cover__copy` and an optional illustration in `.jsy-cover__media`. At 48em of available space the default layout places the two side by side. The [illustrated essay](docs/examples/essay.html) keeps the complete image visible because the reader needs to inspect it. The [journal](docs/examples/journal.html) uses `.jsy-cover--panorama` with a decorative image. A solid surface behind the text keeps it readable across themes. On narrower surfaces the picture sits above the introduction.

Give each `.jsy-story` one heading link, an optional description and the metadata that helps a reader choose. Use a semantic `time` for publication dates. The [issue catalogue](scripts/publications.mjs) supplies the fictional dates, descriptions, media and destinations at build time. The page author chooses which stories to feature or recommend. The package does no ranking, tracking or data fetching.

Use `.jsy-story--row` inside an article list to place a thumbnail beside the summary when both fit. Omit the media wrapper for a text-only entry. The [featured selection](docs/examples/journal-selection.html) pairs one lead with a supporting list from 44em and stacks them below that width. For [related reading](docs/examples/related.html), use the same list with `.jsy-article-list--grid`. Set `--jsy-article-column` to change the preferred minimum column width. Keep related links separate from an ordered reading sequence.

### Places and collections

Use the [place summary](docs/pages/place.html) to introduce a destination. The optional media sits above the text until the container reaches 46em. Keep the full image when its edges matter. The example uses an explicit crop with a focal point and a link to the original print. A `.jsy-facts--grid` description list groups terms with values. Its preferred column width is `--jsy-fact-column`, initially 10em.

Use [at-a-glance navigation](docs/pages/overview.html) for a short set of destinations. The preferred minimum column width is `--jsy-overview-column`, initially 18em. Use a single link around the image and label. Mark the current page with a visible description and `aria-current="page"`. For a larger [collection](docs/pages/place-collections.html), use the existing directory and cards.

The [guide builder](scripts/places.mjs) joins fictional station readings, illustrations, charts and lessons at build time. It generates one static [profile](docs/examples/profile.html) per station. The page supplies related destinations and the reading order. Changing the directory sort only reorders the current view. With scripts disabled every destination remains a normal link.

### Routes and visits

The [route card](docs/examples/route-card.html) combines a horizontal card and a facts grid. The [full route](docs/examples/route.html) pairs a publication cover with a diagram and an ordered `.jsy-itinerary`. Put the number in the HTML and use a stable ID on each stop. A fragment target highlights its number. Only set `aria-current="step"` when the product has a current step. Set `--jsy-stop-size` on the list to adjust the space reserved for numbers.

The [illustration](docs/examples/coast-map.html) and [marker positioning](docs/examples/route.css) belong to the demonstration. The [guide builder](scripts/journeys.mjs) uses a single set of fictional points for the line, numbers and links. On narrow surfaces the diagram shows plain numbers so the controls cannot overlap. Every destination is also available in the ordered list, including when a reader skips the drawing.

Use `.jsy-visits` for dated entries. Each row links to one visit and includes a machine-readable date and time. The date moves above the title below 24em of list width. Use separate fragment IDs for the [logbook](docs/examples/logbook.html) and the stops so readers can follow a dated entry back to the route. The host supplies the sequence, times, destinations and media.

### Invitations and calls to action

Use `.jsy-actions` around native links and buttons in document order. The group wraps and stacks below 22em of its own width. The author chooses the primary action and supplies the destinations and labels. The group can stand alone or sit beside an [invitation](docs/examples/reading-room-invitation.html).

Inside `.jsy-invitation`, place a body in `.jsy-invitation__layout` with optional media or an aside. At 44em the media shares the width equally with the body. An aside receives more space for actions or a form. The [film invitation](docs/examples/film-invitation.html) links a still image and duration to a separate player through a labelled action. The [lesson data](scripts/lessons.mjs) supplies the same destinations and times for the invitation and playlist.

The [reading room](docs/examples/reading-room.html) combines the film, [reader options](docs/examples/reader-options.html) and a [writing exercise](docs/examples/note-exercise.html). Optional guide scripts preview a sample letter or plain text in memory. All links, sample letters and prompts work without scripts. Subscription, membership, payments, consent, storage and publication decisions belong to the host application.

### Product details and comparisons

The [field recording guide](docs/examples/equipment.html) uses a publication cover with a facts grid, actions and a self-contained [illustration](docs/examples/recorder.html). Use an ordered `.jsy-features` list for numbered descriptions. Place the main content first inside `.jsy-setup__layout`, with an optional `.jsy-setup__summary` after it. When the enclosing `.jsy-setup` reaches 46em, the two areas share the row. The same layout pairs choices with their resulting selection.

For two or three alternatives, add `.jsy-comparison--options` to `.jsy-comparison`. All values receive the same emphasis. Keep each label beside its value in the markup so it remains clear when the row wraps. Use `.jsy-comparison__values--pair` for two alternatives and a native table for larger matrices.

The [guide data](scripts/equipment.mjs) supplies the figures, equal rows and example choices. The [filter](docs/examples/comparisons.js) hides shared rows on request. The [kit example](docs/examples/kits.js) adds the selected weights. With scripts disabled, every specification and labelled choice remains available. The host decides equivalence, units, defaults, compatibility, suppliers and transactions.

### Questions and answer cards

Use native `details` and `summary` for an [answer card](docs/examples/review-cards.html). The prompt remains visible while the answer is open. The compact card moves the action to the side from 20em of card width. Both layouts keep the same focus target with and without scripts.

Each [A/B card](docs/examples/quick-choice.html) holds one fieldset with a prompt, diagram and two native radio buttons. Both examples reuse the single-choice layout and its correct and incorrect labels. The [example script](docs/examples/answer-cards.js) checks the selected answer immediately or after `.jsy-answer-card--flipping` finishes on the whole card. The same controls retain focus throughout. The answer key and timing choice belong to the host. A native disclosure supplies the explanation without scripts.

For a [mental recall card](docs/examples/quick-cards.html), place the front and back inside `.jsy-answer-card__turn` and set `aria-expanded` on the button. The faces share one grid cell sized to the taller side. Set `aria-hidden="true"` on the inactive face, keep both faces free of nested controls and announce the result in a status region. With reduced motion both types of card reveal the answer immediately.

Inside `.jsy-question`, the optional context and the form share a row at 46em. Each form adapts to its own width. Keep a fieldset and legend around related choices. Use radio buttons for one answer and checkboxes for a set. Pair the correct, incorrect and missed modifiers with explicit text inside the label. [The example](docs/examples/practice-question.html) also uses a status region to announce an explanation.

The [practice material](scripts/practice.mjs) uses the station gallery's curves and prints. The [example script](docs/examples/questions.js) checks a public answer key only when requested. An edit clears feedback for that question. A retry also clears its choices. Progress counts checked questions, regardless of outcome. The host owns validation, scoring, progression and persistence. Anyone with the HTML can inspect the practice answers.

### Data presentation

Use definition lists for single measures and descriptive details. Use a native table when the relationship between column and row headers matters. Place it in a named, keyboard-focusable `.jsy-table-scroll` region to contain horizontal scrolling. Set `--jsy-table-min` on the table to a CSS length when the content needs a minimum width. Its default is `auto`. The [table examples](docs/pages/tables.html) describe how the pinned column and sticky headings respond to available space.

The host provides labels, units and values. It orders and filters records, chooses how selection survives a page change, sets `aria-sort` on the sorted header and marks the current page with `aria-current="page"`. A checked `.jsy-table__select` checkbox highlights its row. A host should keep the selected records identifiable even when they are outside the visible page. The [local table example](docs/examples/records.js) demonstrates this with a small in-memory collection.

### Operational data

Compose a health summary from notices, named status indicators and facts. Keep the service state separate from connection status and the age of the last reading. The host supplies the state, the observation time and any threshold or reserve. For a known range, pair a labelled `meter.jsy-meter` with visible usage and units. Omit the meter for missing or inconsistent data.

The [trend example](scripts/trends.mjs) renders one series as a sparkline, a labelled figure and a numeric table. The host supplies paths and scale labels. Its example uses regular intervals and leaves gaps for missing samples. The optional [inspection script](docs/examples/trends.js) sets `aria-valuetext` on the range input and `aria-current="true"` on the matching table row. Chart drawing, aggregation and time conventions stay with the host.

Use an ordered `.jsy-timeline` for significant events and a named, focusable `.jsy-log` for individual messages. Set `--jsy-log-height` on the log to a CSS length for its maximum height, 18em by default. A `.jsy-log__entry` places the time, source and message on a single row when space permits. The example [filters](docs/examples/history.js) operate on a local snapshot. Applications own collection, retention, access and any live updates.

The [live log](docs/examples/live-logs.js) keeps the latest 60 messages in sequence order. A held view references a separate snapshot, including the end of its time range. Incoming messages cannot disturb a text selection. Copy uses the same filtered lines as the visible view. The example uses simulated time and starts a fresh stream on a machine switch. The host chooses the transport, scope, retention and clipboard policy.

### Reviewing changes

Use a `.jsy-comparison` to compare saved, current and proposed values for each field. Label differences explicitly and add `.jsy-comparison__row--conflict` when the host reports a conflict. The values stack below 22em. At 43em the field label moves alongside them. Nested `.jsy-dependencies__children` lists describe the items that need a provider.

A `.jsy-plan` groups the proposal and its prerequisites. At 48em of available space, `.jsy-plan__layout` places `.jsy-plan__checks` alongside the proposal. Actions follow both. Use `.jsy-steps` for the ordered stages and mark the active item with `aria-current="step"`. The list communicates progress. The host chooses how to move between stages.

The [optional example script](docs/examples/plan.js) reviews a single fictional setting. It rechecks the proposal at confirmation and keeps the simulated write separate from the last verified reading. A failed write preserves the proposal for another review. A lost response leaves the outcome unknown. The [session timeline](docs/examples/activity.js) records a pending attempt. Inspection reads the setting once and updates the same entry by review number, preserving its original time. The examples share [one template](docs/examples/operation.html) and store no changes beyond the document. Applications supply their own permission checks, dependency rules, revision checks, duplicate handling, execution and verification.

The [connection example](docs/examples/review-context.js) supplies one fictional machine, workspace and permission state to both review dialogs. A change expires every open review. Restoring access starts a new session. Pending inspections remain bound to the original target and attempt. These checks illustrate interface states. Real applications must enforce access and revisions at the point of execution.

### Exploring resources

Use a native `.jsy-collection` list. Place a `.jsy-collection--branch` list inside a disclosure for each folder. A `.jsy-collection__row` can contain a checkbox label with `.jsy-collection__mark` and a separate link with `.jsy-collection__item`. Mark the inspected link with `aria-current="true"`. Checking an item changes its background independently. A trailing `small` element can show the revision.

The [resource explorer](docs/examples/resources.html) places a collection beside a record in the existing split workspace. Use `.jsy-comparison__values--pair` with `.jsy-comparison__values` for two revisions. At 22em the two values sit side by side. Keep explicit labels for unknown values. The [example records](scripts/resources.mjs) describe an earlier capture and remain independent of live settings.

The [simulation](docs/examples/explorer.js) keeps the selection across filters and folded folders. Review includes hidden selections. It checks a draft against one destination and requires an explicit decision for a name conflict. The example compares trimmed, case-insensitive names in Unicode NFC form and records copies in memory until reload. These are sample choices. Applications supply their own naming, access, revision, conflict and storage rules. Verify those conditions at the point of writing.

### Transfer recovery

Use a list with `.jsy-outcomes` and an optional `.jsy-outcomes__progress` beside each message. At 29em of available space the message and indicator share a row. Include the outcome in text. A full batch progress bar counts processed items, including failures.

In the [example](docs/examples/explorer.js), each item is checked against the reviewed connection, revision and inventory before the simulated write. A lost response requires inspection by transfer ID, source, revision and destination name. Only a verified item leaves the source selection automatically. The retry list is independent of that selection. A retry reviews only the chosen failures against the same destination and references the earlier transfer. Activity updates the same entry during progress and inspection. The host owns the storage, retry policy and lifetime of the receipts.

### Icons and file inspection

The [guide drawings](scripts/icons.mjs) become inline SVGs at build time. Core preserves the original collection. [Desktop, Website, SaaS and Social](scripts/icon-contexts.mjs) add drawings and reuse common ones by name. Each set exports a static SVG sprite and a JSON map under `icons/` with identical lower camel case keys. The [shaded area](scripts/icon-surfaces.mjs) follows each object. Both formats supply it separately from the main path, so CSS can apply a visual class independently of the group, ink colour and size. Consumers load only the groups they need. Copy the desired paths with their view box. The icon stylesheet sets size, stroke and fill using the surrounding font and text colour. Leave the file type visible during a check and use separate text and status markers for its outcome.

Place a native file input inside a `label.jsy-file-drop`. The transparent input spans the target and the label shows keyboard focus. Expose the selection and any correction beside the target. A host handling drag events can set `data-dragging` on the label while a file is over it.

The [inspection example](docs/examples/inspection.js) uses fictional records. The guide owns selection, cancellation, stale response handling, policy changes and simulated output. The stylesheet accepts buttons as workspace rows when selecting a result updates a single view. Use links for separately addressable destinations.

### Developer tools

Use the [project pattern](src/patterns/project.css) inside a `.jsy` surface when readers need section links, a nested index and an article or file view. The optional rail in `.jsy-project__layout` stacks below 48em of container width. Place the toggle immediately before its panel. A host enhancing navigation supplies the expanded state, the controlled ID and a way to restore focus. Set `--jsy-project-rail` on the layout to change the 15em column. Use the existing split workspace when readers need a draggable divider.

Use ordinary links in `.jsy-project__tabs` for destinations and native details in `.jsy-project__tree` for branches. Set `aria-current` on the active destination. File tables with path, change and status columns can add `.jsy-project__files` inside `.jsy-table-scroll` to reflow each row below 32em. Give removed and added lines explicit signs and use `del` and `ins` inside `.jsy-project__diff`.

The [installation manual](docs/examples/installation.html) and independent [tool reference](docs/examples/tool-reference.html) share the same [articles](docs/examples/tool-browser.html). The generator assembles only the example scripts needed on each page. The [browser example](docs/examples/project.js) keeps filters and the return action local to the page. The [draft example](docs/examples/installation.js) owns route choices, sample imports and review expiry. Only the section ID is added to the address. A host application decides what can be retained, when a check expires and whether any operation is permitted. Opening a reference, copying a command and recording a review have no execution authority.

### Desktop tools

Use the [launcher pattern](src/patterns/launcher.css) for a collection of named destinations. Each list item contains a link and can have a separate bookmark button. Set `--jsy-launcher-min` to change the preferred tile width from 15em. The `jsy-launcher--list` modifier uses the same elements and reading order in one column. The optional [launcher script](docs/examples/launcher.js) arranges a draft inside a dialog with the existing reorder controls. It remembers only example tool IDs and their order in session storage.

The [record inspector](docs/examples/record-inspector.js) combines the resizable workspace and comparison rows. Treat the displayed record, filter, checked set and reviewed batch as separate state. The host chooses how to compare versions, verify a destination and retain originals. The [setup](docs/examples/setup-manager.js) and [disk](docs/examples/project-disks.js) examples keep practice results by target. A host must provide its own observations, validation and execution. All example behaviour lives in the guide.

### Administration

Use the [stacked table option](src/components/table.css) for short records whose fields make sense independently. On a table inside `.jsy-table-scroll`, add `.jsy-table--stacked`, keep the native headings and repeat each column label in a `.jsy-table__label` span with `aria-hidden="true"`. Below 34em of container width, the visible labels accompany each value. The [schedule table](docs/examples/schedule-table.html) demonstrates the markup. Keep the standard scrolling layout for cross-row comparisons and pinned columns.

The [administration example](docs/examples/administration.js) composes the existing plan, outcomes and timeline. Keep workspace selection, the reviewed set and each submitted attempt independent. A review names the original target and expires on context changes. A retry gets a separate receipt. The [activity report](docs/examples/activity-reports.js) keeps checked event IDs across refreshes and copies only a reviewed excerpt. These are in-memory simulations. A host supplies permissions, storage, authoritative revisions and execution.

### Device operations

The [control panel](docs/examples/panel.html) and [device example](docs/examples/device-operations.html) share a [view](docs/examples/gateway.html) and a [fictional device](docs/examples/gateway-model.js). A single receipt records each submission. Reconnection enables inspection. A completion report still needs an independent check. Local files, an external copy and acceptance of a restored service have separate evidence. The [view script](docs/examples/device-operations.js) updates the overview, details and receipt together. The panel links that receipt from session activity.

The observer snapshot is fixed. Changing practice role demonstrates which controls and reports belong together. A real application must send only authorised data, enforce permissions and review expiry on the device, retain attempt identities across sessions and verify each outcome against the original target.

### Application layout

The desktop and panel share a copy receipt between the explorer and session activity. Each line links the source record to its revision, destination name and outcome. Following a record fragment opens the containing view and folder, clearing a filter only when it hides the target. Opening a record never selects it for copying.

The pattern stylesheets use the foundation and can be loaded independently. Add only the components that the host places inside them. A shell does not require an account, connectivity state, router or command handler. The [desktop example](docs/examples/desktop.html) uses local page fragments and simulated state. The [control panel](docs/examples/panel.html) uses native links and a collapsible navigation rail. Both keep scrolling on the document.

The shell and the workspace respond to their own available widths. At 44em the sidebar sits beside the content. Set `--jsy-sidebar-size` on the sidebar to a CSS length, 14em by default. Within a workspace, the property pane sits next to the list from 42em. Set `--jsy-workspace-list` on the panes to a percentage, 36% by default. The [shared example handler](docs/examples/workspace-width.js) takes its limits from the range input and returns focus to the current record if the resizing controls disappear. The host chooses appropriate limits for its content.

Keep selection, keyboard handlers and navigation state in the host. A toolbar can arrange ordinary controls without changing how Tab works. A host adding `role="toolbar"` also supplies a name, a single Tab stop and keyboard movement between commands.

## Predictable appearance

Declare the same cascade order in each entry so the first loaded file establishes it.

```css
@layer jsy.tokens, jsy.base, jsy.layout, jsy.components, jsy.patterns, jsy.utilities;
```

Layout and pattern rules control placement, wrapping and gaps. Each component owns its internal spacing, size and interaction states. A toolbar must never resize all descendant buttons. Utilities apply only when explicitly selected. Keep selectors low in specificity and avoid global resets.

| Choice     | Public control                          | Effect                                                                    |
| ---------- | --------------------------------------- | ------------------------------------------------------------------------- |
| Appearance | `data-jsy-appearance`                   | `system` by default, with explicit `light`, `dark` and `contrast` options |
| Density    | `data-jsy-density`                      | `regular` by default or `compact` for closer spacing                      |
| Theme      | `data-jsy-theme`                        | Six named accent pairs or a custom pair supplied by the host              |
| Scale      | `data-jsy-scale`                        | Text size relative to the document root                                   |
| Motion     | `data-jsy-motion`                       | The host can request less motion in addition to the system preference     |
| Typography | `--jsy-font-body` and `--jsy-font-mono` | The host can select its own font families                                 |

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

`pnpm dev` serves the guide on loopback port 4201. [The generator](scripts/guide.mjs) combines the page, its example and the shared navigation into plain HTML. It also builds the same example as a standalone page. The static export uses that generator with the built CSS. Browser tests use the package installed from the checked archive.

The [guide header](docs/guide-header.html) follows the skip link on reference pages and full examples. Its [controls](docs/guide-header.js) share the validated preview settings in local links. The guide measures the bar for scroll offsets. The component page owns sample resets and source updates. Full examples retain their own state. Standalone samples and copied HTML omit the header.

The [catalogue](scripts/catalogue.mjs) supplies the order, sections, file names, titles, optional task labels and icons for the sidebar, the full directory and search. Every topic has a guide page and a separate `example-<name>.html` document. The generator keeps links between standalone simulations in that view. The sample’s own landmarks, skip link and controls stay independent of the guide. A fragment in the sample follows the standalone link when scripts are enabled.

The generator indexes guide text, example content and CSS class names in a relative script so [search](docs/guide-search.js) also works from disk. Search matches all query words and prioritises exact titles, labels and file names. A CSS selector such as `.jsy-answer-card` restricts results to examples using that class prefix. Queries stay in the open page. Without scripts the sidebar and directory still link to every destination.

[Guide navigation](docs/guide-navigation.js) uses native links and history. Each history entry remembers its open groups and sidebar scroll position. Session storage carries those settings and the method of activation across a page load. Keyboard activation moves focus to the new topic heading. Mouse and touch navigation leave the heading unfocused. When storage is unavailable, the current section opens from the generated HTML.

### Document a family of examples

Start with the decision the reader needs to make. Show when a simpler control is enough. Give each variant a heading, a specific action to try and the expected result. Compare the differences in place and link to full examples. Explain keyboard and touch behaviour, unavailable data, errors and recovery. Finish with the minimum imports in order, markup, assets, optional scripts, application responsibilities and a complete example.

Follow [Choices](docs/pages/choices.html) for independent controls and [Detail pages](docs/pages/detail-pages.html) for layouts that share content. Place a `<!-- demo choice-single -->` marker beside the corresponding instruction. Register the example name, title and required styles in [the generator](scripts/guide.mjs). Supply one root with class `jsy` in the matching example file or render it from shared data. Keep IDs and radio group names distinct across the document. Reserve `id="sample"` and the `<!-- example -->` marker for the final example.

The [demo template](docs/guide-demo.html) pairs each preview with a copyable document built from the same markup. Keep behaviour optional and link any extra files for download. The [browser checks](tests/guide-demos.browser.mjs) load each copy with selective imports and with the full stylesheet, verify accessible references and compare rendered styles. Extend these checks when adding a family.

### Add a guide page

1. Add the topic once to a reference group in `scripts/catalogue.mjs`. Keep its file name stable when changing its label. Add selective imports to `components` and `patterns` in `scripts/guide.mjs`.
2. Write `docs/pages/<name>.html` with a single `<!-- example -->` marker. Explain the contract, the states the page controls and a boundary case to try. Keep the explanation useful without scripts.
3. Write the runnable fragment in `docs/examples/<name>.html` with `id="sample"` and `class="jsy"` on its root. The generator includes the actual imports and markup in the source disclosure. The preview controls change the outer surface. A nested surface can hold a setting constant for comparison.
4. Keep navigation and control styling in `docs/guide.css`. Every example must work without that stylesheet. Include any example-specific presentation in the copyable source, as the overview does for its illustration. Shared visual rules belong in `src/`.
5. If an interaction requires a handler, register the page in `interactive` and supply an optional `docs/examples/<name>.js`. Link to the generated `example-<name>.js` with `download` in the notes. Leave the native example usable without it. Reveal extra buttons only after registering their handlers. The guide captures the initial markup before these scripts run, so local selections stay out of copies.
6. Run `pnpm check`. The [guide checks](tests/guide.browser.mjs) compare presentation across the three renderings for every registered page. Add interaction checks for new behaviour. Inspect the result in a full-page composition where neighbouring elements can affect it.

Guide scripts, charts and sample data stay outside the runtime archive. [The station fixture](scripts/stations.mjs) supplies the table, comparison, disclosures, station log and latest chart reading from one fictional snapshot. [The environment fixture](scripts/environments.mjs) supplies the desktop disk totals and latest usage reading. Each page contains the original data so the reports remain readable when scripts are disabled.

## Verification and releases

1. Build from the repository's own lockfile. Pack only the documented exports, assets, required metadata and notices. Inspect the archive for unintended files, paths and source maps.
2. Install the archive in a clean static site. Compare the full and selective versions of the same example. Verify computed styles and check requests for unrelated fonts, media or scripts.
3. Place identical buttons in a form and a dashboard. Reverse the order of the component and pattern stylesheets. At the same density, both buttons must retain their size. Change density in one region and verify the other region stays unchanged.
4. Test narrow and wide layouts, zoom, long labels, keyboard focus, contrast and motion preferences. Include an editorial page and a control panel at their actual page sizes.

Version the package independently. Use a patch for compatible fixes, a minor release for additions and a major release for breaking changes to documented selectors, markup, tokens or imports. Record migration guidance in the relevant release notes. Tag the reviewed commit and retain the exact tested archive and checksum. A consumer adopts a new version deliberately and can reinstall the previous one.
