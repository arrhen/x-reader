# X Reader: Calm Feed

A browser extension that hides everything on X (formerly Twitter) except the main feed, so you can read posts without the noise around them. It works in Safari (macOS and iOS), Chrome, Edge and Firefox.

Not affiliated with X Corp.

## Features

All of these live in the toolbar popup. One switch (or <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd>) turns the whole thing off and restores X as it was.

- **Calm feed**: hides the left navigation, the right sidebar (search, trends, Who to follow), the Messages and Grok drawers and the floating Post button, and centers the feed.
- **Focus mode**: the post at the reading line stays fully visible while the others fade back, so you read one post at a time as you scroll.
- **Feed width**: a slider from 560 to 960 px. Posts widen with it.
- **Hide the For you / Following bar** on Home.
- **Hide the post composer** on Home.
- **Hide ads & suggestions**: promoted posts, Who to follow, topic pickers and Premium upsells inside the feed.
- **Hide like & view counts**.
- **Hide profile pictures** and **hide name badges** (checkmarks and other icons beside names).
- **Hide photos & videos**, or **fade photos & videos** until you hover over them.

Settings are kept in the browser's extension storage (`storage.sync`). The extension makes no network requests of its own and collects nothing.

## Install

### Chrome, Edge, Brave
1. Download or clone this repository.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `extension` folder.

### Firefox
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and choose `extension/manifest.json`. (Temporary add-ons are removed when Firefox quits.)

### Safari (macOS and iOS)
The `safari/` folder holds the Xcode project that wraps the extension in a small app, as Safari requires.
1. Open `safari/X Reader/X Reader.xcodeproj` in Xcode.
2. Choose your own team under Signing & Capabilities for all four targets (and change the bundle identifier if you are not the owner of `com.arrhen.xreader`).
3. Run the **X Reader (macOS)** scheme, then enable the extension in Safari → Settings → Extensions and allow it on x.com. For iOS, run **X Reader (iOS)** on a device and enable it in Settings → Apps → Safari → Extensions.

The Xcode project has its own copy of the extension files in `safari/X Reader/Shared (Extension)/Resources`. After changing `extension/`, copy the files there before building.

## How it works

- `calm.css` does the hiding. Every rule is scoped to `html:not(.xr-off)`, and each option adds or removes a class on the `<html>` element, so the page never flashes the full layout while settings load.
- Selectors use `data-testid` attributes and ARIA roles rather than X's generated class names, which change often.
- `content.js` tags the things CSS can't find alone: promoted posts (by their "Ad" label), the elements that cap post width, the composer, the Home tab bar and media blocks. It also tracks the current page, because X never reloads, and picks the post at the reading line for Focus mode.
- `popup.html` and `popup.js` are the settings popup. `background.js` handles the keyboard shortcut.

X changes its page structure from time to time. If something stops hiding, or hides too much, please open an issue with a screenshot.

## Tools

- `tools/make_icons.swift` draws the icons (macOS, `swift tools/make_icons.swift extension/icons`).
- `tools/asc_jwt.sh`, `tools/wait_and_upload.sh` and `tools/upload_after.sh` are the maintainer's App Store Connect upload helpers. They read an API key from `~/.appstoreconnect/` on the maintainer's Mac; none is included here.

## License

MIT. See [LICENSE](LICENSE). The software is provided as is, without warranty.
