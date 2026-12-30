# Changelog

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
