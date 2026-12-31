# Changelog

## 1.0.0-rc.5

31 December 2026. A note opens beside the area it is about, and long lists get their colour sooner. No class, value or function went or got another name.

**What looks or works better**

- The card of a note on a picture opens beside the marked area, on the right or else on the left, and below it on a phone. It had covered the area. Only when no side has room does it still lie over it. Write the area, the number and the card directly after each other for this, as the example does. With any other order, and in a browser without anchor positioning, the card opens at its number as before.
- The play sign of a film stands a little higher in a small picture with large text, and is smaller in the smallest, so the length in the corner stays free of it in pictures from 160 pixels on, also with a wide font. Before, this was so from about 320 pixels. With large text the length stands a few pixels nearer to the side of a picture under 300 pixels, so it keeps to one line.
- Ticking all rows of a list at once takes a quarter to a third less time in Chromium and a sixth to a quarter less in the engine of Safari. A browser had to compare several hundred rules with every element of a page, and the package now writes them so that it need not.

**How it was tested**

- On Linux, completely, in Chromium 161, Firefox 162 and WebKit 27, the engine of Safari. 2,724 checks passed in Chromium, 2,724 in Firefox and 2,719 in WebKit, and none failed. They open every example in each appearance, in four widths, from right to left, with text at 200 percent and as on paper, and go through each one with the keyboard. The numbers differ because some checks need what only one browser offers.
- On Windows Server 2025, with the letters and scroll bars of Windows, 2,724 checks passed in Chromium, and none failed.
- With styles, menus and movements that come 0.4 seconds late, 2,718 checks passed in Chromium. The six that measure time stayed out.
- In WebKit 17.4 and 18.0, Firefox 125 and Chromium 125 a page was changed in 86 ways, at three widths. Afterwards every part looked as on a page that is new. An empty list of contents is the one exception, and nobody sees it.
- Long lists with 1,000 rows, side by side with rc.4. Nothing became slower in Chromium, Firefox or WebKit.
- The README was followed in empty projects with pnpm, npm, Vite and Angular.
- Built twice, with the same files both times.

**What to know**

- The card of a note closes at once instead of fading out. While it faded, it had lain over the next card.
- The files of the package write `:where(.jsy :is(.a, .b))` as `:where(.jsy .a), :where(.jsy .b)`. Both choose the same elements with the same weight. A tool that searches these files for the text of a selector may have to look for the new form.
- In a picture under about 145 pixels with text at 200 percent, a length with hours can take two lines and cover the play sign.
- In Safari ticking all rows still takes about half a millisecond for each picture, so 2,000 pictures take a second or more.
- In Safari a wide table can keep the soft edge at its end after the window has grown and everything fits. It is gone when the page loads again.
- Not on Windows 11 yet: its desktop, its own high contrast and Edge. The first candidate ran there. What it shows goes into the next version.
- Not tried yet: Safari itself on a Mac or an iPhone, a person who works with a screen reader, a real phone and printing on real paper.
- Download the package from this repository. It is in no registry.

## 1.0.0-rc.4

31 December 2026. Quicker lists in Firefox and Safari, and small corrections of the look. No class, value or function went or got another name, so a page that works with rc.3 needs no change, except as “What to know” says.

**What looks or works better**

- In Safari the arrow keys move faster through a long list of pictures. Among 1,000 pictures a step takes about 0.02 seconds instead of 0.15, because the browser no longer lays out the whole list each time.
- In Firefox a tick in a long table, list of records or list of choices shows at once. Among 2,000 rows it had taken about 0.1 to 0.4 seconds, because the browser laid out or styled the whole list again. Ticking all of them at once is about twice as fast in a table and a list of records.
- In Firefox somebody can draw an area on a picture that is being marked. The browser had dragged the picture away instead. While `.jsy-spots__picture--marking` is there the picture itself takes no press, so listen on that element.
- With compact density a pressed quiet button stays inside its card. Its frame had stood 2 pixels over the edge.
- In a table of contents a marked first entry keeps clear of the words above the list, also when these are no heading.
- A long button after a name wraps its words before it leaves a narrow window.
- The play sign of a film is smaller in a small picture, so a length in the corner stays beside it with text at 200 percent and a wide font, in pictures from 320 pixels on.
- In Safari a page gets lower at once when the content beside its menu or its side panel gets shorter. A menu or panel had stayed as high as the window, so a page could be scrolled for no reason, and the buttons of a side panel stayed at the lower edge.
- The writing example of the guide lets the browser read an address before it becomes a link.

**How it was tested**

- On Linux, completely, in Chromium 161, Firefox 162 and WebKit 27, the engine of Safari. 2,719 checks passed in Chromium, 2,720 in Firefox and 2,715 in WebKit, and none failed. They open every example in each appearance, in four widths, from right to left, with text at 200 percent and as on paper, and go through each one with the keyboard. The numbers differ because some checks need what only one browser offers.
- On Windows Server 2025, with the letters and scroll bars of Windows, 2,719 checks passed in Chromium, and none failed.
- With styles, menus and movements that come 0.4 seconds late, 2,713 checks passed in Chromium. The six that measure time stayed out.
- In WebKit 17.4 and 18.0, Firefox 125 and Chromium 125 a page was changed in 86 ways, at three widths. Afterwards every part looked as on a page that is new. An empty list of contents is the one exception, and nobody sees it.
- Long lists with 1,000 rows, side by side with rc.3. Nothing became slower in Chromium or WebKit. For Firefox see below.
- Built twice, with the same files both times.

**What to know**

- Every row in the body of a `.jsy-table` is now the anchor for what stands in it with `position: absolute`. Before, only a ticked or open row was.
- The larger space after a `.jsy-steps--list` in a stack now belongs to the list itself and no longer to what follows it.
- In Firefox 1,000 rows with a box need up to 0.04 seconds longer to appear, and 1,000 records need 0.15 seconds longer to leave one by one, because each row has its sign and its colour ready. In return a tick shows at once.
- In Safari ticking all rows of a list at once still takes about 0.001 seconds for each, so 2,000 pictures take 2 to 5 seconds. The next version takes this up.
- In a picture narrower than 320 pixels, with text at 200 percent and a wide font, the length of a film still reaches over its play sign. The next version takes this up.
- Not on Windows 11 yet: its desktop, its own high contrast and Edge. The first candidate ran there. What it shows goes into the next version.
- In Safari a wide table can keep the soft edge at its end after the window has grown and everything fits. It is gone when the page loads again.
- Not tried yet: Safari itself on a Mac or an iPhone, a person who works with a screen reader, a real phone and printing on real paper.
- Download the package from this repository. It is in no registry.

## 1.0.0-rc.3

30 December 2026. Corrections for Safari, above all for versions 17 and 18.0, and for long lists. No class, value or function changed, so a page that works with rc.2 needs no change.

**What looks or works better**

- In Safari 17 and 18.0 a page that added its first message, such as “Draft saved”, showed nothing. Messages appear now, and so do the buttons of a comment that arrive later. The columns of a list, the lines of a group, the sign of a state and the colour of a button that gets a sign follow at once as well.
- In Safari 17 the picture before a film fills its frame. It had been a low strip at the top.
- In Safari many rows of a table leave sooner when a page takes them out one by one. For 4,000 of them it needs about 0.1 seconds instead of 1.3.
- In Firefox a tick in a long list of pictures, folders or chips shows at once. Among 2,000 pictures it had taken about 0.2 seconds, because six rules for the colours of a bar made the browser style the whole list again.
- In the guide the word “Copied” beside a listing stays. It could vanish at once when somebody opened a section and copied its text without a pause.
- In the guide an example that you open alone has its own colour up to the edge of the window, and the colour page names the right colours, also in Safari on a slow connection. There a script starts before the styles have arrived, and it had read them too early.

**How it was tested**

- On Linux, completely, in Chromium 161, Firefox 162 and WebKit 27, the engine of Safari. 2,710 checks passed in Chromium, 2,707 in Firefox and 2,703 in WebKit, and none failed. They open every example in each appearance, in four widths, from right to left, with text at 200 percent and as on paper, and go through each one with the keyboard. The numbers differ because some checks need what only one browser offers.
- On Windows Server 2025, with the letters and scroll bars of Windows, 2,710 checks passed in Chromium, and none failed.
- With styles, menus and movements that come 0.4 seconds late, 2,704 checks passed in Chromium. The six that measure time stayed out.
- In WebKit 17.4 and 18.0, Firefox 125 and Chromium 125 a page was changed in 86 ways, at three widths. Afterwards every part looked as on a page that is new. An empty list of contents is the one exception, and nobody sees it.
- Eight kinds of lists with 1,000 rows, side by side with rc.2. Nothing became slower in Chromium, Firefox or WebKit.
- Built twice, with the same files both times.

**What to know**

- Not on Windows 11 yet: its desktop, its own high contrast and Edge. The first candidate ran there. This one follows, and what it shows goes into the next version.
- In Firefox a tick in a table, a list of records or a list of choices with 2,000 rows still takes about 0.1 seconds, and in Safari ticking 2,000 pictures at once takes some seconds. The next version takes this up.
- In Safari a wide table can keep the soft edge at its end after the window has grown and everything fits. It is gone when the page loads again.
- On a computer whose only font is very wide, such as a bare Linux, two things can be a few pixels too large with text at 200 percent: “Change picture” in a row of people in a window of 320 pixels while our font is missing, and the length of a film beside its play sign. The next version takes this up.
- Not tried yet: Safari itself on a Mac or an iPhone, a person who works with a screen reader, a real phone and printing on real paper.
- Download the package from this repository. It is in no registry.

## 1.0.0-rc.2

30 December 2026. Corrections for Firefox and Safari, and for long or deeply nested pages. No class, value or function changed, so a page that works with rc.1 needs no change.

**What looks or works better**

- In Firefox the second buttons in a row with a warning, a fault or a question have their own colours and edge again. They had lost them.
- A date or time field shows the line of the focus wherever the keyboard stands in it. In Safari it had none, and in Chrome and Edge it was missing when somebody came from behind with Shift and Tab.
- In Safari a field that the keyboard reaches stays above a menu, a bar or a question at the lower edge. The line around a control in a long list, in a strip or in a part that loads late is no longer cut off.
- In Safari the QR code is square, and a strip of days keeps room for the words below it.
- In Safari a wide table shows no soft edge for a single pixel, and the complete edge as soon as some of a column is hidden.
- A chosen or open row no longer changes the columns of a table whose first column stays in view. They had become up to a third narrower.
- A row that is one button opens also when somebody presses the sign of its state.
- In Firefox a tick in a list of 500 pictures shows about five times sooner. One rule had made the browser style every later picture again.
- On a page with 2,000 pictures the bar for the chosen ones comes at once. The browser styles 13 elements again instead of all.
- The example of a long document no longer makes Safari report a loop when its size changes.
- In Safari a page with stacks inside stacks no longer stands still. Each further level had made it about eight times slower: the example with a report desk took three seconds after every change and takes less than 40 milliseconds now.
- In Safari a page with a hint, a menu or another small window no longer hangs while it loads.
- Many rows that a page adds at once appear sooner. For 8,000 of them Firefox needs about 0.1 seconds instead of 8, and Safari 0.3 instead of 2.6.
- In Safari the parts of a list row stay in place when the pointer reaches the row, or when it is chosen or opened. They had jumped out of their columns.
- In Safari the message about a film that is blocked or missing keeps its room in the frame and no longer lies on the text below.
- In Safari the button that pins an application keeps its full width with large text.
- In Safari the tables of a manual keep short words whole on a phone.

**How it was tested**

- In Chromium 161, Firefox 162 and WebKit 27, the engine of Safari, each with the package that you download. 2,710 checks passed in Chromium, 2,707 in Firefox and 2,703 in WebKit. They open every example in each appearance, in four widths, from right to left, with text at 200 percent and as on paper, and go through each one with the keyboard. The numbers differ because some checks need what only one browser offers. Three checks were wrong themselves. They were corrected and then passed on the same package.
- In seven kinds of lists with 2,000 rows each, a changed word styles fewer than 400 elements again. The pages have between 78,000 and 130,000.
- Built twice, with the same files both times.

**What to know**

- All of these runs were on Linux. The first candidate also ran on Windows 11, this one has not yet.
- In Safari a wide table can keep the soft edge at its end after the window has grown and everything fits. It is gone when the page loads again.
- Not tried yet: Safari itself on a Mac or an iPhone, a person who works with a screen reader, a real phone and printing on real paper.
- Download the package from this repository. It is in no registry.

## 1.0.0-rc.1

27 December 2026. The first release candidate.

**What it is**

- A complete look for plain HTML: buttons, forms, tables, dialogs, lists, charts, application frames, reading pages and media. It is only stylesheets, icons and an optional font. A page needs no script and no framework for it.
- Light, dark and high contrast, or the choice of the system. Seven theme colours or your own, two densities and four text sizes, for the whole page or for one region.
- Built on native HTML for keyboard, touch and screen readers. It follows large text, reduced motion, forced colours and languages from right to left.
- Every file for one part, or everything in one. A command writes the imports for the parts that a project uses.
- Five groups of icons as SVG files, as data and as single imports with types.
- A guide with a working example of every part. It opens from disk.

**How it was tested**

- In Chromium 161 on Windows 11, with the package that you download. 2,707 checks passed and none failed. They open every example in each appearance, in four widths, from right to left, with text at 200 percent and as on paper, and go through each one with the keyboard.
- In seven kinds of lists with 2,000 rows each, a changed word styles fewer than 400 elements again. The pages have between 78,000 and 130,000.
- Built twice, with the same files both times.

**What to know**

- Firefox 162 had its last complete run on an earlier build, where 2,617 of 2,655 checks passed. The 38 others came from the checks and from scripts of the guide, and no style failed. They were corrected and pass there now, but the complete run was not repeated.
- Not tried yet: Safari, a person who works with a screen reader, a real phone and printing on real paper.
- Download the package from this repository. It is in no registry.
