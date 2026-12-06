# Gmail Date Groups

Give your Gmail message list Outlook-style date separators. Gmail Date Groups adds a labeled, collapsible band to each consecutive group of messages, so you can scan your inbox by time period without leaving Gmail.

## Features

- Groups messages into **Today**, **Yesterday**, **This week**, **This month**, and **Older**.
- Shows the number of visible message rows in each consecutive group.
- Click a band to collapse or expand its group; your choices are saved locally.
- Updates as Gmail changes the list, when you return to the tab, and as dates change.
- Provides English and Italian labels, selected automatically from your browser's extension language, with English as the fallback.
- Lets you customize separator background and text colors, font family, bold text, and size, with a live preview.
- In the inbox, mark your place between conversations with a colored reading separator.

The week starts on Monday. Groups are assigned in the order above, so Yesterday takes precedence over This week, and This week can include days from the previous month. Counts refer to rows currently loaded in each group, not total messages across your mailbox. The extension does not reorder messages; if the same date group occurs in multiple consecutive runs, each run gets its own band. A collapsed group applies to all runs of that group.

## Installation

### Load from source

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome, or the extensions page in another Chromium-based browser (for example, `edge://extensions` in Edge).
3. Enable **Developer mode**, choose **Load unpacked**, and select the repository folder containing `manifest.json`.
4. Open or reload [Gmail](https://mail.google.com/).

Click a date band to collapse or expand it. Reload Gmail after updating or disabling the extension. You can remove the extension from your browser's extensions page.

### Customize the appearance

Open the extension's details on your browser's extensions page and select **Extension options**. Under **Separator appearance**, choose background and text colors and font settings. Choose a font from the list, or select **Other** to enter a custom font family or comma-separated fallback list. Fonts must be installed on your device. Each setting has a **Reset** button that restores its default in the preview; select **Save settings** to apply edits to open Gmail tabs. **Restore defaults** immediately saves all original settings. The hover color is derived from the background; choose text and background colors with sufficient contrast. Font size ranges from 10 to 28 pixels.

### Reading separators

In the inbox, move the pointer between two conversations near the left edge of the list, in the checkbox, star, or importance-marker columns. A dashed line previews the position. Click the **+** triangle at its left end to add the separator. Hover anywhere along a saved line and click **⋯** at its left end to choose a preset color, open the custom color picker, or delete it. Separators are saved locally and are shown only when the two original neighboring conversations are visible and adjacent. One separator is allowed per pair. The control is available only when Gmail exposes identifiers for both rows; it is not shown at the end of the currently loaded page.

In **Extension options → Reading separators**, you can disable the feature or customize its six preset colors. Color controls are disabled when the feature is unchecked, and their values are preserved. Save the settings to apply them to open Gmail tabs. Disabling hides the controls and lines without deleting saved separators; enabling it restores them. The first preset is used for new lines. Changing the presets does not change existing lines. Each setting can be reset individually before saving, or all reading-separator settings can be restored immediately.

Gmail does not reliably reveal whether an absent conversation was deleted or is merely on another page. Consequently, the extension retains the saved separator when either neighbor is absent; it does not automatically move it or delete it at an inbox boundary. The line reappears if the original pair becomes adjacent again.

This repository contains source for a Manifest V3 extension; it does not imply a Chrome Web Store release. Chromium-based browsers that support Manifest V3, content scripts, and the Chrome storage and internationalization APIs should be compatible.

## Privacy and permissions

The extension runs only on `https://mail.google.com/*`. It reads message-list date text in the page to calculate groups and modifies the list's presentation. It does not send message data to a server, use analytics, or access Gmail through an API. The **storage** permission saves collapsed group names, appearance and reading-separator settings, and reading separators (including neighboring conversation identifiers and inbox location) in your browser's local extension storage; they are not synchronized through extension sync storage. Removing the extension removes its local extension data.

## Limitations

- Gmail's internal page structure and date formats are not a public extension API. Changes to Gmail, unusual formats, or different Gmail views may prevent grouping or result in an incorrect group. Dates that cannot be parsed inherit the preceding row's group, or Today for the first row.
- The extension uses the Gmail page language, where available, to interpret ambiguous numeric dates; labels follow the browser extension language instead.
- Bands are mouse-operated, as in the original userscript; they are not currently keyboard-accessible controls.
- Collapse state is shared by group name across Gmail lists and accounts in the same browser profile. It is not imported from the userscript.
- Turn off any previous copy of the userscript to avoid duplicate behavior.

## Development

No build step or runtime dependencies are required. Edit the source, reload the extension on the browser extensions page, and reload Gmail. Run the automated date tests with Node.js 18 or later:

```sh
node --test tests/*.test.js
```

For manual verification, test Gmail inboxes and other message lists, navigation and pagination, changing the list, collapse and expand, reload persistence, midnight and month boundaries, English and Italian browser languages, and both light and dark Gmail themes. Check the options preview, saving, reset, invalid inputs, and updates in open Gmail tabs, including collapsed bands and large fonts. Check that normal message clicks and selection still work. Test in each target browser before release.

## Package for the Chrome Web Store

Run **Package Chrome extension** from the repository's **Actions** tab or push a `v*` tag. After the run succeeds, download the `gmail-date-groups` artifact and extract it. Upload the inner `gmail-date-groups.zip` in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole). Increase `version` in `manifest.json` before packaging an update; a Git tag does not change the manifest version.

If your listing uses [Verified CRX Uploads](https://developer.chrome.com/docs/webstore/update#protect-your-package-updates), store the corresponding RSA private key in PEM format as the GitHub Actions secret `CHROME_EXTENSION_PRIVATE_KEY`. The workflow will also include `gmail-date-groups.crx`; upload that file for verified updates. The workflow packages the extension for manual upload.

Gmail is a trademark of Google LLC. This independent project is not affiliated with or endorsed by Google.
