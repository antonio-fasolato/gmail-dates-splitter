# Project guide

## Purpose and structure

Gmail Date Groups is a dependency-free Chromium Manifest V3 extension adapted from a userscript. Keep source code, comments, and documentation in English. The extension adds date bands to Gmail message rows without moving or inserting rows.

- `manifest.json`: Gmail-only content scripts, local storage permission, default locale.
- `src/dates.js`: Gmail date parsing and local-calendar grouping; also exports a CommonJS API for tests.
- `src/content.js`: Gmail DOM integration, event handling, refresh, and persisted collapse state.
- `src/content.css`: row padding, bands, and collapsed-row styling.
- `_locales/en/messages.json`, `_locales/it/messages.json`: extension metadata and group labels.
- `tests/dates.test.js`: Node.js built-in tests.
- `README.md`: installation, usage, privacy, compatibility, and limitations.

## Behavior and constraints

Run only in the top frame of `https://mail.google.com/*`; avoid adding broad permissions, remote code, network requests, analytics, or message-data storage. `chrome.storage.local` stores only the `collapsed` array of group IDs. Its state applies across lists and accounts in a browser profile; it is not migrated from userscript storage.

Classify dates by local calendar day, with Monday starting the week and precedence Today, Yesterday, This week, This month, Older. Date parsing uses the Gmail document language for ambiguous numeric dates, not the extension UI language. A date that cannot be parsed inherits the previous row's group, defaulting to Today. Preserve the original ordering and show counts per contiguous run of currently loaded rows. Collapse is keyed by group ID, not individual runs.

Gmail's `tr.zA`, date-cell selectors, and layout are internal and may change. The bands are CSS pseudo-elements attached to rows; event interception must be restricted to the band so normal Gmail interaction continues. Avoid mutation-observer loops when changing attributes. Preserve recalibration, Gmail navigation updates, periodic refresh, and visibility refresh. The existing interaction is mouse-only; do not claim keyboard accessibility without implementing and testing it.

Use `chrome.i18n.getMessage` and add matching keys to both locale files for user-facing extension text. English is the default. Do not assume Gmail's language matches the extension language.

## Development and verification

No build or dependencies are needed. Load the repository as an unpacked extension, reload it after edits, and reload Gmail. Run `node --test tests/*.test.js` with Node.js 18+. Check `manifest.json` and locale JSON validity when changing them.

Automated tests cover date parsing and group boundaries, not Gmail's live DOM or storage. Manually test English and Italian labels, click/hover and regular Gmail controls, collapsed state after reload, changing views and pagination, message-list updates, day/week/month boundaries, and browser/theme compatibility. Test on real Gmail and target Chromium browsers; do not report those checks as passed unless actually performed.
