# Changelog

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
