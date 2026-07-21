# PinSpanish extension — Learn Spanish with Interactive YouTube Subtitles

PinSpanish is an open-source Chrome extension for learning Spanish with YouTube. It replaces YouTube's native captions with an interactive Spanish subtitle overlay where learners can translate individual words, request an English translation for the complete subtitle line, and save useful vocabulary without leaving the video.

PinSpanish extension is part of the **[PinSpanish.org](https://pinspanish.org)** brand.

The learning experience is designed around **Spanish first, English when needed**. PinSpanish keeps the original language prominent instead of automatically covering every subtitle with a translation.

> **Project status:** PinSpanish 1.0 is available for desktop Chrome. It currently supports Spanish subtitles with English translation.

## Screenshots

### Translate and save individual Spanish words

![PinSpanish interactive YouTube subtitles showing a saved Spanish word and its English meaning](screenshots/pinspanish-word-translation.png)

### Reveal an English translation for the complete subtitle line

![PinSpanish YouTube subtitle overlay showing Spanish original text with an on-demand English line translation](screenshots/pinspanish-line-translation.png)

## Why PinSpanish?

Watching native content is one of the best ways to encounter Spanish in context, but conventional subtitles often create two extremes: understand everything without help, or read a complete translation and stop paying attention to the Spanish.

PinSpanish provides a middle ground:

- watch YouTube with clear, interactive Spanish subtitles;
- click only the unfamiliar word when you need help;
- translate a complete line explicitly when the context is still unclear;
- save words and phrases together with the subtitle and source video;
- notice saved vocabulary again when it appears in later subtitles;
- keep translations and vocabulary on the device, without an account.

## Key features

### Interactive Spanish subtitles

Every Spanish word in the overlay is clickable. Selecting a word opens a compact translation popover above it, keeping the video and the original sentence visible.

Shift-click another word to select and translate a contiguous phrase.

### English support on demand

PinSpanish does not automatically translate every subtitle line. Use **Translate line** when the meaning of the complete sentence is needed. Full-line English support can also be hidden from the extension popup while word meanings remain available.

### Saved vocabulary in context

Save a selected word with **Save word** or a multi-word expression with **Save phrase**. Each entry can include:

- the selected Spanish word or phrase;
- its English meaning;
- the complete Spanish subtitle;
- the optional English line translation;
- the YouTube video title, URL, and timestamp;
- the date it was saved.

Saved words are highlighted in yellow when they appear in the subtitle overlay. Clicking one reuses its stored English meaning instead of translating it again.

### Movable, focused overlay

The subtitle card is centered over the video by default, uses a dark background for consistent contrast, and can be dragged to a different position inside the player.

### Local-first translation and storage

Translation runs through Chrome's built-in Translator API. PinSpanish does not send subtitle text to a third-party translation service. Vocabulary is stored in extension-owned IndexedDB, and preferences are stored in `chrome.storage.local`.

## How it works for learners

1. Open a YouTube video that provides Spanish captions, either authored or auto-generated.
2. Open PinSpanish from the Chrome toolbar and turn on **English support**.
3. If Chrome needs its Spanish–English language package, choose **Start translation** inside the video and wait for the one-time download.
4. Click an unfamiliar Spanish word to see its English meaning.
5. Optionally Shift-click another word to select a phrase.
6. Choose **Translate line** when you need English support for the entire subtitle.
7. Save useful words or phrases and review them later in **Saved Spanish**.

YouTube's caption button does not need to remain visible when a Spanish transcript is available. PinSpanish reads the available Spanish timed-text track and presents it through its own overlay.

## Requirements

- Desktop Google Chrome 138 or newer.
- A YouTube video with an authored or auto-generated Spanish caption track.
- Enough local storage for Chrome's Spanish–English language package.
- An internet connection for the initial language-package download.
- Chrome built-in AI enabled and not blocked by an enterprise policy.

The Translator API is not currently available in mobile Chrome. See Chrome's documentation for the [Translator API](https://developer.chrome.com/docs/ai/translator-api) and [built-in AI requirements](https://developer.chrome.com/docs/ai/get-started).

## Install from source

PinSpanish is currently installed as an unpacked Chrome extension.

### 1. Prepare the project

```bash
git clone <repository-url>
cd pinspanish-extension
npm install
npm run check
npm run build
```

Replace `<repository-url>` with this repository's clone URL. The production-ready extension is generated in `dist/`.

### 2. Load it in Chrome

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. Choose the generated `dist/` directory.
5. Open or reload a YouTube video page so Chrome can inject the content scripts.
6. Optionally pin PinSpanish to the browser toolbar.

After rebuilding, return to `chrome://extensions`, reload PinSpanish, and reload the YouTube tab you are using for testing.

## Development

### Main commands

| Command                 | Purpose                                                        |
| ----------------------- | -------------------------------------------------------------- |
| `npm run dev`           | Start Vite for local popup and vocabulary-page development.    |
| `npm run build`         | Create the unpacked production extension in `dist/`.           |
| `npm run check`         | Run formatting checks, ESLint, TypeScript, and the test suite. |
| `npm run format`        | Format the repository with Prettier.                           |
| `npm run lint`          | Run ESLint with zero warnings allowed.                         |
| `npm run package:store` | Build and create a Chrome Web Store ZIP in `artifacts/`.       |
| `npm run package:zip`   | Package the existing `dist/` directory without rebuilding.     |
| `npm run typecheck`     | Check TypeScript without emitting files.                       |
| `npm run test`          | Start Vitest in watch mode.                                    |
| `npm run test:run`      | Run all tests once.                                            |
| `npm run test:coverage` | Run tests and generate coverage.                               |

`npm run dev` previews the extension pages but does not reproduce the complete Chrome extension environment or YouTube content-script integration. Use a built unpacked extension for end-to-end checks.

### Create a Chrome Web Store package

Generate a fresh production build and package it with:

```bash
npm run package:store
```

The command creates `artifacts/pinspanish-extension-v<version>.zip`, using the version from the built manifest. The files from `dist/` are placed directly at the ZIP root, so `manifest.json` is in the location expected by Chrome Web Store.

To package an existing build without rebuilding it, run `npm run package:zip`.

## Technology stack

- [React](https://react.dev/) for the overlay, popup, and saved-vocabulary interface;
- [TypeScript](https://www.typescriptlang.org/) for application and message-contract safety;
- [Vite](https://vite.dev/) for development and production bundling;
- [CRXJS Vite Plugin](https://crxjs.dev/vite-plugin/) for Manifest V3 entry points;
- [IndexedDB](https://developer.mozilla.org/docs/Web/API/IndexedDB_API) through [`idb`](https://github.com/jakearchibald/idb) for vocabulary persistence;
- [Vitest](https://vitest.dev/) and Testing Library for automated tests;
- Chrome's built-in [Translator API](https://developer.chrome.com/docs/ai/translator-api) for Spanish-to-English translation.

Brand fonts and interface assets are bundled locally. The extension does not load remote JavaScript, CSS, fonts, or translation-service code.

## Project structure

```text
pinspanish-extension/
├── docs/
│   ├── manual-qa.md                 # Browser and interaction QA checklist
│   └── translator-api-spike.md      # Translator API research and decisions
├── public/
│   └── icons/                       # Extension icons and source artwork
├── src/
│   ├── background/                  # Service worker and storage messages
│   ├── components/                  # Shared brand components
│   ├── content/                     # YouTube overlay and content controller
│   ├── dev/                         # Development-only Chrome adapter
│   ├── lib/                         # Text parsing and normalization utilities
│   ├── messaging/                   # Typed runtime-message boundaries
│   ├── popup/                       # Toolbar popup and preferences
│   ├── settings/                    # Local settings repository
│   ├── storage/                     # IndexedDB schema and vocabulary repository
│   ├── translation/                 # Translator API adapter, queue, and cache
│   ├── vocabulary/                  # Saved Spanish page
│   ├── youtube/                     # Caption tracks, cues, and player integration
│   └── types.ts                     # Shared domain and message types
├── manifest.config.ts               # Typed Chrome extension manifest
├── popup.html                       # Popup entry document
├── vocabulary.html                  # Saved-vocabulary entry document
├── vite.config.ts                   # Vite and CRXJS configuration
└── vitest.config.ts                 # Test environment configuration
```

## Architecture

PinSpanish separates YouTube integration, translation, persistence, and presentation so that changes to one boundary do not spread across the extension.

```text
YouTube player (MAIN world)
        │ read-only caption metadata
        ▼
Validated window-message bridge
        ▼
Caption adapter (isolated content script)
        │ normalized Spanish cue
        ▼
React overlay inside Shadow DOM
        │
        ├── word or phrase click ──► translation queue ──► Chrome Translator
        ├── Translate line button ─► translation queue ──► Chrome Translator
        └── Save action ───────────► typed runtime message
                                             ▼
                                  MV3 service worker
                                             ▼
                              extension-owned IndexedDB
                                             ▼
                                  Saved Spanish page
```

### YouTube caption acquisition

The content scripts are declared for `https://www.youtube.com/*` so PinSpanish can respond to YouTube's client-side navigation without requiring a complete page reload. They remain dormant outside video watch pages.

For each video, PinSpanish:

- looks for Spanish variants such as `es`, `es-419`, and `es-MX`;
- prefers authored Spanish captions;
- falls back to Spanish auto-generated captions when available;
- reads timed JSON3 captions with SRV3, XML, and rendered-caption fallbacks;
- reconnects if YouTube recreates the player;
- invalidates stale cues after seeking, disabling the extension, or changing videos;
- restores YouTube's original caption presentation when PinSpanish is disabled.

A narrowly scoped MAIN-world bridge reads caption-track metadata that is unavailable to Chrome's isolated extension context. It does not modify video playback or expose a general page-control interface.

YouTube's caption DOM and player methods are not public APIs. Their selectors and access logic are centralized under `src/youtube/` to make breakage easier to diagnose and repair.

### Translation lifecycle

The Translator API runs in the isolated content-script window rather than the Manifest V3 service worker because the API is unavailable in Web Workers. This context also receives the learner's direct **Start translation** click when Chrome requires user activation to download a language package.

`TranslationQueue` processes one request at a time, shares identical in-flight requests, and maintains a bounded in-memory cache. Session tokens and abort signals prevent results from an old video, seek position, or disabled session from appearing later.

No subtitle line is translated automatically. Requests enter the queue only when the learner selects a word or phrase, or chooses **Translate line**. Saved single-word meanings are checked first and reused without making another translation request.

The architecture investigation and remaining browser-runtime notes are documented in [`docs/translator-api-spike.md`](docs/translator-api-spike.md).

### Vocabulary persistence

Vocabulary is owned by the extension service worker and stored under the extension origin rather than `youtube.com`.

```text
Database:     pinspanish-vocabulary
Version:      1
Object store: vocabulary
Indexes:      by-created-at
              by-dedupe-key (unique)
              by-normalized-spanish
              by-video-id
```

The normalized selection, video ID, and complete Spanish source line form the duplicate key. Saving the same selection in the same subtitle context is prevented, while the same term may be saved from another context or video.

Nothing is saved automatically. A vocabulary entry is created only after the learner explicitly chooses to save a word or phrase.

## Permissions and privacy

PinSpanish follows a narrow-permission, local-first model.

### Requested access

- `storage` stores the `enabled`, `showEnglish`, and `subtitleSize` preferences in `chrome.storage.local`.
- Access to `https://www.youtube.com/*` lets the content script display the overlay and retrieve YouTube's own timed-text tracks.

The extension does not request `tabs`, `scripting`, `offscreen`, clipboard, notifications, or access to unrelated websites.

### Data handling

- Spanish text is translated by Chrome's built-in on-device Translator API.
- PinSpanish does not call a remote translation provider.
- Caption requests go only to YouTube for the video's existing timed-text track.
- Vocabulary remains in extension-owned IndexedDB on the current browser profile.
- Preferences remain in local extension storage and are not synced.
- There are no accounts, analytics, advertisements, trackers, API keys, or cloud sync.

Removing the extension or clearing its extension storage also removes the saved vocabulary. Export and synchronization are not currently available.

## Testing and quality checks

The automated suite covers:

- Spanish caption and word normalization;
- caption-track selection, cue timing, and player reconnection;
- native-caption hiding and restoration;
- translation availability, download progress, queue ordering, caching, and stale-result safety;
- word, phrase, and full-line translation interactions;
- saved-word highlighting and stored-meaning reuse;
- IndexedDB creation, indexes, duplicate handling, deletion, and clearing;
- popup settings and connection states;
- saved-vocabulary empty, loading, error, context, and source-link states;
- typed communication between extension contexts.

Run the complete automated check:

```bash
npm run check
```

Browser behavior that cannot be reproduced faithfully in JSDOM is covered by the [`docs/manual-qa.md`](docs/manual-qa.md) checklist.

## Known limitations

- PinSpanish currently supports only Spanish source subtitles and English translations.
- A Spanish caption track must already exist; PinSpanish does not perform speech recognition.
- Chrome's translation output can vary and should be treated as learning support, not as the only correct translation.
- The first language-package download requires a direct click inside the video overlay.
- YouTube can change its undocumented player and caption internals, which may temporarily interrupt subtitle acquisition.
- Live auto-generated captions may require a short stabilization delay.
- HTML overlays cannot appear inside Chrome's picture-in-picture video surface.
- Saved vocabulary is local to one Chrome profile and is not currently exported or synchronized.

## Troubleshooting

### Chrome rejects the manifest

Confirm that you are loading the generated `dist/` directory, not the repository root, and that your desktop Chrome version is 138 or newer. Re-run `npm run build` after pulling changes.

### PinSpanish does not connect to YouTube

Reload YouTube tabs that were already open when the extension was installed or reloaded. Also confirm that the current page is a video watch page and that PinSpanish has access to `youtube.com`.

### No Spanish subtitle appears

Check whether YouTube offers an authored or auto-generated Spanish caption track for the video. PinSpanish cannot create captions when no Spanish track exists.

### Translation is unsupported or unavailable

Update desktop Chrome, verify that built-in AI is not disabled by an administrator, and check available storage. Chrome manages the initial language-package download; `chrome://on-device-internals` can provide additional model-download diagnostics.

### Saved Spanish cannot be opened

Inspect the extension service worker from `chrome://extensions` for an IndexedDB or runtime-message error. Reloading the vocabulary page is safe and does not require clearing YouTube data.

## Contributing

Contributions that improve subtitle reliability, accessibility, test coverage, privacy, documentation, or the Spanish-learning experience are welcome.

Before opening a pull request:

1. Create a focused branch from the current default branch.
2. Keep changes limited to one clear problem or feature.
3. Add or update tests for behavioral changes.
4. Run `npm run check`.
5. For YouTube or Translator API changes, complete the relevant checks in [`docs/manual-qa.md`](docs/manual-qa.md).
6. Explain the user-facing impact, technical approach, and manual verification in the pull request.

When reporting a bug, include the Chrome version, operating system, video URL, caption type when known, reproduction steps, and relevant extension console errors. Do not include private browsing data or unrelated account information.

## Project principles

- **Spanish stays primary.** English is support, not the default reading experience.
- **Learner intent matters.** Translation and saving happen only after an explicit action.
- **Context makes vocabulary useful.** Saved terms keep the sentence and video moment where they appeared.
- **Local by default.** Translation and vocabulary should stay on the learner's device whenever the platform allows it.
- **Playback comes first.** Extension failures should not interrupt the YouTube video.
- **Small permissions are a feature.** New browser access must have a clear, documented purpose.

---

PinSpanish is built for Spanish learners who want interactive YouTube subtitles, focused English support, and a private vocabulary workflow without leaving the video.
