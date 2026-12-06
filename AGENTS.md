# Project guide

## Purpose and structure

Gmail Date Groups is a dependency-free Chromium Manifest V3 extension adapted from a userscript. Keep source code, comments, and documentation in English. The extension adds date bands to Gmail message rows without moving or inserting rows.

- `manifest.json`: Gmail-only content scripts, local storage permission, default locale.
- `src/dates.js`: Gmail date parsing and local-calendar grouping; also exports a CommonJS API for tests.
- `src/content.js`: Gmail DOM integration, event handling, refresh, and persisted collapse state.
- `src/content.css`: row padding, bands, and collapsed-row styling.
- `src/reading-separators.js`: inbox-only reading separator controls and local persistence.
- `src/reading-settings.js`: shared reading-separator settings defaults and validation.
- `src/appearance.js`: shared appearance defaults, validation, color derivation, and CSS variables.
- `src/options.html`, `src/options.css`, `src/options.js`: localized options page and live preview.
- `_locales/en/messages.json`, `_locales/it/messages.json`: extension metadata and group labels.
- `tests/*.test.js`: Node.js built-in tests for dates and appearance.
- `README.md`: installation, usage, privacy, compatibility, and limitations.

## Behavior and constraints

Run only in the top frame of `https://mail.google.com/*`; avoid adding broad permissions, remote code, network requests, analytics, or message-content storage. `chrome.storage.local` stores the `collapsed` array, `appearance` and `readingSettings` objects, and reading separators with neighboring conversation identifiers and inbox location. Its state is not migrated from userscript storage.

Reading separators are shown only between adjacent identifiable inbox rows. Gmail's visible page does not establish whether an absent conversation was deleted or whether an inbox boundary is real. Preserve saved separators in uncertain cases; do not infer deletion or remove separators simply because rows disappear. The current implementation does not move separators after a deletion or automatically clean up at inbox boundaries.

Reading separators default to enabled with six configurable preset colors. Disabling hides lines and controls but preserves the saved separators. New lines use the first preset; changing presets does not change existing lines. Validate stored settings using `src/reading-settings.js`; open Gmail tabs listen for setting changes. The reading options form saves independently of the appearance form, and its per-option and all-default reset behaviors match the appearance form.

Classify dates by local calendar day, with Monday starting the week and precedence Today, Yesterday, This week, This month, Older. Date parsing uses the Gmail document language for ambiguous numeric dates, not the extension UI language. A date that cannot be parsed inherits the previous row's group, defaulting to Today. Preserve the original ordering and show counts per contiguous run of currently loaded rows. Collapse is keyed by group ID, not individual runs.

Gmail's `tr.zA`, date-cell selectors, and layout are internal and may change. The bands are CSS pseudo-elements attached to rows; event interception must be restricted to the band so normal Gmail interaction continues. Avoid mutation-observer loops when changing attributes. Preserve recalibration, Gmail navigation updates, periodic refresh, and visibility refresh. The existing interaction is mouse-only; do not claim keyboard accessibility without implementing and testing it.

The options page previews edits but saves only on submit; per-option reset edits the preview, while restore defaults immediately saves all defaults. Validate settings via `src/appearance.js` both when saving and when consuming storage. Font sizes are 10–28 px, bold maps to weight 700 and non-bold to the original weight 500, and colors are six-digit hex. Legacy weights of 600 or greater map to bold, lower weights to non-bold. Custom font families must not include CSS declaration separators. Header height, calibration, and click hit testing must stay in sync as the font size changes. Open Gmail tabs listen for appearance changes.

Use `chrome.i18n.getMessage` and add matching keys to both locale files for user-facing extension text. English is the default. Do not assume Gmail's language matches the extension language.

## Development and verification

No build or dependencies are needed. Load the repository as an unpacked extension, reload it after edits, and reload Gmail. Run `node --test tests/*.test.js` with Node.js 18+. Check `manifest.json` and locale JSON validity when changing them.

Automated tests cover date parsing, group boundaries, and appearance validation, not Gmail's live DOM or storage. Manually test English and Italian labels, options preview/save/reset and open-tab updates, large fonts and collapsed bands, click/hover and regular Gmail controls, collapsed state after reload, changing views and pagination, message-list updates, day/week/month boundaries, and browser/theme compatibility. Test on real Gmail and target Chromium browsers; do not report those checks as passed unless actually performed.
