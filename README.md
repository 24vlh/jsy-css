# JSY CSS

JSY CSS gives ordinary HTML a shared visual foundation for websites, control panels and desktop web views. It has no runtime dependencies.

The build includes typography, colour, density, responsive layouts and accessibility rules. Select individual styles for navigation, form controls, feedback, overlays and data displays, or use the complete stylesheet. The [export list](ARCHITECTURE.md#one-package-with-two-ways-to-load-it) describes every entry.

## Install the release candidate

Download `jsy-css-1.0.0-rc.3.tgz` and its `.sha256` file from [GitHub Releases](https://github.com/24vlh/jsy-css/releases/tag/v1.0.0-rc.3). Save both in your project root. Compare the archive’s SHA-256 digest with the checksum before installing it.

```sh
pnpm add ./jsy-css-1.0.0-rc.3.tgz
```

With a bundler, import the stylesheet once in your global CSS.

```css
@import "@24vlh/jsy-css/all.css";
```

For plain HTML, extract the archive and serve the contents of its `package/` folder under `jsy/`. Keep its subdirectories together. Place the link in the document head and the button inside a JSY container in the body.

```html
<link rel="stylesheet" href="./jsy/all.css">
```

```html
<main class="jsy">
  <button type="button" class="jsy-button jsy-button--primary">Save changes</button>
</main>
```

Keep the archive available to any build that uses the file dependency. This release uses GitHub downloads. Registry publishing remains disabled.

## Choose icons for your application

Open the [icon catalogue](http://127.0.0.1:4201/icons.html) in the local guide. Choose the visual class for the interface, then filter the available actions by group. The package exports Core, Desktop, Website, SaaS and Social as separate SVG sprites and JSON files. Use any group with any class. Stylesheets load no artwork.

For example, serve the Desktop sprite alongside your page and use its symbol inside a JSY container with `all.css` or `foundation.css` and `components/icon.css`.

```html
<svg class="jsy-icon jsy-icon--desktop" viewBox="0 0 24 24" aria-hidden="true">
  <use href="./jsy/icons/desktop.svg#backup"></use>
</svg>
Back up
```

Switch the SVG modifier to `jsy-icon--workstation` (crisp outline), `jsy-icon--saas` (fine tint), `jsy-icon--website` (soft, rounded) or `jsy-icon--social` (bold fill) without changing the sprite. Each drawing has its own shaded area.

For an offline bundle, import `@24vlh/jsy-css/icons/desktop.json`. Use `backup.d` for the first path and `backup.surface` for the second path with `class="jsy-icon__surface"`. Apply `jsy-icon--solid` for entries whose `solid` flag is true. The same keys work in both formats.

## Run the HTML guide

Use the Node.js version in `.node-version` and the pnpm version in `package.json`. From the repository root, run

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

Open [the local guide](http://127.0.0.1:4201/). The top bar keeps appearance, theme colour, density and example text size available as you scroll. On small screens, **Display** shows the current values and opens the controls. Settings travel in links, including search results and the JSY Design System logo that takes you home. **Reset** restores Light, Rust, Regular and 100% and resets the current component sample. Full examples keep their own form entries and selections.

Use the sidebar or **Browse** on small screens to choose a topic. [All pages](http://127.0.0.1:4201/index.html#catalogue) lists every destination by task. The section link above the workspace takes you to its group. The arrows move to neighbouring topics and **Variants** links related views. With scripts enabled the guide remembers open groups and the position in the sidebar for the current tab.

Choose **Code** beside a working example for its HTML, stylesheet links and any scripts it needs. Each listing has a **Copy** button. Expand **Complete HTML document** to copy a whole page. **Download files** lists its dependencies by type. Preserve the relative folders when saving them. Use **Open example** to test a complete sample on its own.

In [Choices](http://127.0.0.1:4201/choices.html), try copying a single radio group and then the whole form. The [website](http://127.0.0.1:4201/site.html), [desktop manager](http://127.0.0.1:4201/desktop.html) and [control panel](http://127.0.0.1:4201/panel.html) open inside the guide. Read **How it works** below the example for the patterns it uses. Choose **Code** to copy the application with your display settings. Choose **Standalone** for the [full-width control panel](http://127.0.0.1:4201/example-panel.html). Links to other full examples stay in that view. Use browser Back to retrace your steps.

Open **Search guide** or press **Ctrl+K** or **Cmd+K** outside a text field. Try `answer cards` or `.jsy-answer-card`. Filter by guide pages or examples. Use the arrow keys to move through results, Enter to open a page and Escape to close search. **Clear** resets the query and filter. Search runs locally, including from the exported guide.

Explore [page directories](http://127.0.0.1:4201/page-directory.html) and browse the [field guide directory](http://127.0.0.1:4201/contents.html) by topic. The directories and the guide menu work without scripts.

The server watches `src/`, `assets/` and `docs/`. Refresh after a successful rebuild. If a change fails, the server keeps the previous preview and prints the error. Restart after editing the build scripts. Set `PORT` to choose another loopback port.

Run `pnpm build:docs` for a standalone copy in `dist/docs/`. Keep its files together. Navigation, native controls and source dialogs work without JavaScript. The optional scripts control previews, carry settings between pages in the URL and enable copying.

Try [searchable selection](http://127.0.0.1:4201/searchable-selection.html), [segmented selection](http://127.0.0.1:4201/segmented.html) and [removable chips](http://127.0.0.1:4201/chips.html). In the [control panel](http://127.0.0.1:4201/panel.html#station-filters), add North basin and East channel. Choose **Delayed** to see East channel, then remove its chip to try the empty state. **Clear filters** restores all six stations.

Try [quantities](http://127.0.0.1:4201/quantities.html), [file selection](http://127.0.0.1:4201/files.html), [progress](http://127.0.0.1:4201/progress.html) and [notices](http://127.0.0.1:4201/notices.html). File names and contents stay local.

Choose a drawing in [Icons](http://127.0.0.1:4201/icons.html), change its size and copy the inline SVG. In [Document inspection](http://127.0.0.1:4201/inspection.html), compare the three signatures with the overall result. Drop a sample, cancel the check and retry. The simulation never reads file contents, verifies signatures or writes files.

In [Report desk](http://127.0.0.1:4201/desk.html), choose **Add by status** from the arrow beside **Select page**. Add the delayed stations, filter for online stations and select one more. Review the report to see all three readings. Try [command menus](http://127.0.0.1:4201/menus.html), [collection filters](http://127.0.0.1:4201/filters.html) and [guided forms](http://127.0.0.1:4201/guided-forms.html) separately in the guide.

Open [Station rounds](http://127.0.0.1:4201/rounds.html) from the control panel. Move Harbour entrance to the first position, enter a visit date and choose **Preview round**. Dismiss the message, then change the order to see the preview expire. The guide covers [date and time entry](http://127.0.0.1:4201/date-time.html), [reordering](http://127.0.0.1:4201/reorder.html) and [notifications](http://127.0.0.1:4201/notifications.html) separately.

Use the keyboard to explore [tabs](http://127.0.0.1:4201/tabs.html), [dialogs](http://127.0.0.1:4201/dialogs.html) and [tooltips](http://127.0.0.1:4201/tooltips.html). Without the example scripts, tab sections and hints are visible inline. The [control panel](http://127.0.0.1:4201/panel.html) combines disclosures, a drawer and a popover. Its buttons use native dialog commands and the Popover API. In a host without command support, call `showModal()` from the opening button.

Explore [metrics and details](http://127.0.0.1:4201/metrics.html), [tables](http://127.0.0.1:4201/tables.html), [sorting and paging](http://127.0.0.1:4201/records.html) and [data states](http://127.0.0.1:4201/data-states.html). In the control panel, choose **Delayed** and **Compare in a table**. The list and table share one fictional set of readings. The guide runs all filtering and sorting in the browser.

Try [application shells](http://127.0.0.1:4201/shells.html), [navigation and tools](http://127.0.0.1:4201/navigation.html) and the [split workspace](http://127.0.0.1:4201/workspace.html). Open the [desktop manager](http://127.0.0.1:4201/desktop.html), pick a stopped environment, select **Start sample** and follow **View activity**. The simulation changes only this page. Reloading restores the fictional records.

Open [Developer interfaces](http://127.0.0.1:4201/developer.html) to try the full handbook. Download the single HTML file to use it offline. For your own documentation, load `developer.css` and place `<div class="jsy-project jsy-developer">` inside a `.jsy` surface. The stylesheet includes its foundation and controls. Sites that already load `all.css` can use the same classes directly.

In [Project browser](http://127.0.0.1:4201/project.html), filter by folder, open a configuration file and compare the changed lines. The [installation manual](http://127.0.0.1:4201/installation.html) lets you compare two setup routes, preview sample files and return to the same draft after looking up a tool. Open [Tool reference](http://127.0.0.1:4201/tool-reference.html) directly for independent lookup. The entire project is fictional. No commands run and no software is installed.

Start with the [app launcher](http://127.0.0.1:4201/launcher.html) to find, bookmark and arrange tools. In the [record inspector](http://127.0.0.1:4201/record-inspector.html), compare two versions while keeping other logs checked for recovery. Try a missing confirmation in [setup and recovery](http://127.0.0.1:4201/setup-manager.html) or resume a partial connection in [project disks](http://127.0.0.1:4201/project-disks.html). These examples use fictional data and never operate on your machine.

Try [Workspace administration](http://127.0.0.1:4201/administration.html) to review report schedules across two pages. Change workspace during review, return and submit a fresh review. Follow the receipt from Activity to resolve a busy report and check a missing reply. In [Activity reports](http://127.0.0.1:4201/activity-reports.html), select an event, preview it and receive a newer report before copying.

Open the [Control panel](http://127.0.0.1:4201/panel.html) and follow the warning to the stopped relay. Review a start, simulate a lost reply and reconnect. Inspect the original receipt, then verify the service. In [Device operations](http://127.0.0.1:4201/device-operations.html), try the observer snapshot and compare a local backup, an external copy and an accepted restore. All operations use fictional data and reset on reload.

Compare [health and connection](http://127.0.0.1:4201/health.html) with the [capacity](http://127.0.0.1:4201/capacity.html) report. Open [trends and sparklines](http://127.0.0.1:4201/trends.html), inspect the missing 09:20 reading and choose **Show peak**. In [activity and logs](http://127.0.0.1:4201/history.html), search for **channel** and choose **Report** as the source. The [control panel history](http://127.0.0.1:4201/panel.html#report-history) shows the same events. In [desktop storage](http://127.0.0.1:4201/desktop.html#storage), compare the five virtual disks with their combined usage.

Explore [change comparison](http://127.0.0.1:4201/changes.html), [dependencies](http://127.0.0.1:4201/dependencies.html) and [guided operations](http://127.0.0.1:4201/plan.html). In the [memory plan](http://127.0.0.1:4201/desktop.html#memory), choose **Review change** and **Simulate external edit**. Return to the plan to see the conflicting values. In the [report schedule](http://127.0.0.1:4201/panel.html#schedule), open **Simulation options** and select **Fail the next write**. After the failure, review the proposal again. Reloading restores the original values.

Try **Lose the response** in either plan. After applying, follow **View activity** and open the pending attempt. **Inspect result** checks what happened and updates the same entry. The summary keeps the last verified value until that check finishes.

Browse [collections](http://127.0.0.1:4201/collection.html) and [version history](http://127.0.0.1:4201/versions.html). In the [resource explorer](http://127.0.0.1:4201/explorer.html), tick **Build runner**, search for **Documentation** and tick it too. Choose **Review destination** to see both records. Select **Keep both** and choose a different name for the new copy. In [desktop snapshots](http://127.0.0.1:4201/desktop.html#resource-docs) and the [report archive](http://127.0.0.1:4201/panel.html#reports), follow **View activity** to search for the copy by its new name and return to the source record. Copies exist only in the open page.

Compare [cards](http://127.0.0.1:4201/cards.html), the [searchable directory](http://127.0.0.1:4201/directory.html) and the [card carousel](http://127.0.0.1:4201/carousel.html). Select **Twin peaks** and switch to **List**. Follow a card from the [article](http://127.0.0.1:4201/article.html#related-title) to its plot in the [gallery](http://127.0.0.1:4201/gallery.html). In the [desktop tool directory](http://127.0.0.1:4201/desktop.html#tools), choose **Monitor** to find storage and activity.

Compare the [image enlargement settings](http://127.0.0.1:4201/figures.html#enlargement) with a mouse or keyboard. Click the image when the zoom cursor appears. With a visible icon, use its button. Touch-first devices always show a button with arrows by default or an optional magnifier. Open [Image galleries](http://127.0.0.1:4201/images.html), select a print and use the arrow keys or swipe to browse. Choose **Full detail** to pan, **Fit image** to resume browsing and Escape to return to the original link. Without JavaScript each link opens the image directly.

Play a [captioned video](http://127.0.0.1:4201/video.html) and select a transcript time to jump to a crest. Try **Simulate load failure** and **Retry video**. In the [playlist](http://127.0.0.1:4201/playlist.html), change stations, then go back to resume the first clip. The WebM videos, posters and English captions work locally. The guide makes no video provider requests.

Search for **crest** in the [Film theatre](http://127.0.0.1:4201/theatre.html). Open South quay at 0:13, load the earlier and later films and change the window size. Try an interrupted clip and a missing poster separately. Close the theatre to return to the same chapter in the results. A poster starts playback and a title opens the written station page.

Try [long-form reading](http://127.0.0.1:4201/reading.html), [document navigation](http://127.0.0.1:4201/document.html) and [code excerpts](http://127.0.0.1:4201/code.html). In the [article](http://127.0.0.1:4201/article.html), follow a citation back to its passage, mark a section read and save another for later in the same visit. Use **Focus mode** to centre the column. In the [technical guide](http://127.0.0.1:4201/technical.html#check), open **Full preview** and switch between the measurements and the calculation.

Try [full-screen navigation](http://127.0.0.1:4201/site-menu.html) in the [gallery](http://127.0.0.1:4201/gallery.html). Moving between **Films** and **Prints** keeps the selected film and playback state. The [sharing and channels](http://127.0.0.1:4201/sharing.html) example uses a fictional public address, device sharing where supported and a manual copy fallback.

Explore [site headers](http://127.0.0.1:4201/masthead.html), [breadcrumbs](http://127.0.0.1:4201/breadcrumbs.html) and [footers](http://127.0.0.1:4201/footer.html). From [Coastal field notes](http://127.0.0.1:4201/site.html), open **Explore** and choose **Find a missing reading**. On a narrow screen, open **Menu** first. Follow the breadcrumb home, then choose a station to jump to its chart. Use the footer to return to the CSS guide.

Browse [publication covers](http://127.0.0.1:4201/cover.html), [featured content](http://127.0.0.1:4201/featured.html), [article lists](http://127.0.0.1:4201/articles.html) and [related reading](http://127.0.0.1:4201/related.html). In the [Coastal journal](http://127.0.0.1:4201/journal.html), choose **In this issue** and open [How big is the bay?](http://127.0.0.1:4201/essay.html). Compare the three illustrations, then follow **Coastal studies** to the full collection. This reading path works with scripts disabled.

Explore [place summaries](http://127.0.0.1:4201/place.html), [at-a-glance navigation](http://127.0.0.1:4201/overview.html) and [place collections](http://127.0.0.1:4201/place-collections.html). In [Six stations along the coast](http://127.0.0.1:4201/coast.html), filter by **Waterfront** and open **Harbour entrance**. Compare its tide with the film at North basin or follow **Next station** to South quay. Each station has its own HTML page. The collection, profiles and media work from the exported guide with the network disconnected.

Try the [route card](http://127.0.0.1:4201/route-cards.html), [numbered stops](http://127.0.0.1:4201/itinerary.html) and [visit history](http://127.0.0.1:4201/visits.html). Open [From lighthouse to bridge](http://127.0.0.1:4201/route.html) and choose stop 4. Follow **Outer pier** to its profile, open the dated visit, then return to the same stop from the [logbook](http://127.0.0.1:4201/logbook.html). The illustrated route, station links and six entries work offline without scripts.

Open [the reading room](http://127.0.0.1:4201/reading-room.html) to watch a tide, preview a monthly letter and draft a field note. The guide covers [calls to action](http://127.0.0.1:4201/actions.html), [film invitations](http://127.0.0.1:4201/invitations.html), [subscriptions and membership](http://127.0.0.1:4201/subscriptions.html) and [contributions](http://127.0.0.1:4201/contributions.html). All previews run locally. Without scripts, both letters, the writing prompt and the film links remain available.

Try the [field recording kit](http://127.0.0.1:4201/equipment.html). Read the [product summary](http://127.0.0.1:4201/products.html) and [specifications](http://127.0.0.1:4201/specifications.html), [compare three fictional recorders](http://127.0.0.1:4201/comparisons.html), then [pack a kit](http://127.0.0.1:4201/kits.html). Choose a different recorder or add headphones to see the total weight change. The comparison and checklist work offline. Scripts add filtering and arithmetic.

Open [tide chart practice](http://127.0.0.1:4201/practice.html) and check an interval, compare two crests and describe a slope. Try the [single choice](http://127.0.0.1:4201/single-choice.html) and [multiple choice](http://127.0.0.1:4201/multiple-choice.html) questions. Each chart has a written description.

Try the [answer cards](http://127.0.0.1:4201/answer-cards.html). Choose A or B on each card. The first card highlights the answer immediately. The second flips as a whole before showing the same feedback. Answer the next question in your head, then flip the card to check. Without scripts, open the explanations to check your answers.

To reuse a scripted demonstration, save the scripts listed in **Download files** beside the HTML. For these examples, **Code** keeps the original markup with your preview settings. The CSS package contains no scripts.

## Try it in HTML

After building, copy `dist/jsy-css/all.css` beside your page. The outer region follows the system colour scheme. The form keeps the same theme and uses a compact dark layout. Type a search term and use the button to clear it.

```html
<link rel="stylesheet" href="./all.css">
<main class="jsy jsy-stack" data-jsy-theme="blue">
  <h1>Overview</h1>
  <form class="jsy jsy-stack" data-jsy-appearance="dark" data-jsy-density="compact">
    <div class="jsy-field">
      <label class="jsy-field__label" for="filter">Filter results</label>
      <input class="jsy-text-input" id="filter" type="search">
    </div>
    <button class="jsy-button" type="reset">Clear filter</button>
  </form>
</main>
```

To load only the styles this form needs, replace the link to `all.css` with links to `foundation.css`, `components/field.css` and `components/button.css`. Keep the same directory structure. Each example in the guide lists the stylesheets it uses.

By default the browser uses system fonts. To use IBM Plex Sans, copy `fonts.css` and the complete `assets/fonts/` directory from the build, including [the licence](assets/fonts/OFL.txt). Add a second stylesheet link to `./fonts.css`. The URLs are relative to that stylesheet.

See the [foundation reference](FOUNDATIONS.md) for surface controls and layout classes, and the [architecture](ARCHITECTURE.md) for package imports and boundaries.

## Try interrupted operations

In [Live logs](http://127.0.0.1:4201/live-logs.html), start the simulated feed, select a line, then filter and copy the paused messages. Resume to see what arrived. The [desktop manager](http://127.0.0.1:4201/desktop.html#live-log) and [control panel](http://127.0.0.1:4201/panel.html#live-log) also record session events on the first machine.

In [Transfer recovery](http://127.0.0.1:4201/transfers.html), confirm the four selected snapshots. Inspect the missing response and retry one of the two failed items. Try switching workspaces during a review. Restoring the connection requires a fresh review. All transfers stay in the page.

## Verify a checkout

After installing the locked tools, run the browser setup and checks from the repository root.

```sh
pnpm exec playwright install --only-shell chromium
pnpm check
```

You can skip the browser download if you set `CHROMIUM_PATH` to a compatible Chromium executable. Local checks also recognise `chromium-browser` on the search path.

`pnpm check` checks public files, runs Biome, checks CSS selectors and imports, runs tests and builds the stylesheets. It inspects `dist/jsy-css.tgz`, installs it in a temporary project offline and tests the installed files in Chromium. The browser checks include nested regions, contrast, keyboard focus, touch targets, text enlargement, forced colours and optional font requests.

The controls must keep the same size and appearance with complete, selective and reversed imports. The guide tests load that same installation and compare each embedded example with its standalone view and a page created from the copyable HTML. They also exercise the controls and all full-page examples with JavaScript enabled and disabled.

Use `pnpm format` to apply formatting, `pnpm lint` to check it, `pnpm test` for focused tests and `pnpm build` to rebuild the stylesheets. Run `pnpm run verify:package` after a build to repeat the archive and consumer checks.

Run `pnpm privacy` before pushing. It checks tracked and new non-ignored files for restricted paths, email addresses, credential patterns and unreviewed assets. Inspect staged changes and commit metadata yourself as well. The [verification workflow](.github/workflows/verify.yml) runs after a push and on pull requests. It has read-only access and never publishes a package.
