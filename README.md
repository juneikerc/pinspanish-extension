# PinSpanish Chrome Extension

PinSpanish helps English-speaking learners understand Spanish YouTube videos without leaving the video. It keeps the original Spanish prominent, adds an English translation for support, and processes translation through Chrome’s built-in Translator API. Learners can choose useful Spanish words or expressions and save them with the complete bilingual subtitle context.

This repository contains a production-ready Manifest V3 MVP built with React and TypeScript.

## Requirements

- Desktop Google Chrome 138 or newer. The Translator API is not available on mobile Chrome.
- A YouTube video with a Spanish caption track, either authored or generated automatically by YouTube.
- Enough local storage and an unmetered connection for Chrome’s first Spanish–English language-package download.
- Built-in AI must not be disabled by an enterprise policy.

Chrome’s current documentation: [Translator API](https://developer.chrome.com/docs/ai/translator-api), [built-in AI setup and requirements](https://developer.chrome.com/docs/ai/get-started).

## Setup

```bash
npm install
npm run check
npm run build
```

`npm run check` runs the formatting check, ESLint, TypeScript, and all tests. `npm run build` creates the unpacked extension in `dist/`.

### Load the extension unpacked

1. Run `npm run build`.
2. Open `chrome://extensions` in desktop Chrome.
3. Turn on **Developer mode**.
4. Choose **Load unpacked** and select this repository’s `dist` directory.
5. Pin PinSpanish to the toolbar if desired.
6. Open or reload a YouTube video page after installing the extension.

For local UI work, `npm run dev` serves `popup.html` and `vocabulary.html`. The dev-only Chrome adapter accepts preview parameters such as `?state=ready&enabled=1&seed=1`; it is removed from the production bundle by Vite.

## How to use it

1. Open a Spanish-language YouTube video. You do not need to turn CC on if YouTube provides a Spanish transcript.
2. Open the PinSpanish popup and turn on **English translation**.
3. If Chrome already has the Spanish–English package, translation starts immediately. Otherwise, click **Start translation** over the video so Chrome can download it with the required user activation.
4. Keep watching while Spanish transcript cues are translated sequentially into English.
5. Click a Spanish word to see its English meaning. Shift-click another word to translate a complete expression.
6. Choose **Save phrase**. PinSpanish stores the selected Spanish, its English meaning, and both complete subtitle lines.
7. Open **Saved Spanish** from the popup to review, remove, or revisit the source near its timestamp.

## Toolchain choice

Vite is retained from the original starter because it is fast and small. `@crxjs/vite-plugin` turns the typed manifest into valid Manifest V3 entry points for the popup, options page, service worker, isolated content script, and MAIN-world YouTube metadata bridge. This avoids a larger extension framework while correctly bundling content-script module dependencies. Vitest and Testing Library reuse the same TypeScript/React pipeline. `idb` provides a small, typed wrapper over the real IndexedDB API; production storage is not replaced by an in-memory collection.

Brand fonts are bundled as local assets. The extension loads no remote code, styles, fonts, or translation service.

## Architecture

```text
YouTube MAIN-world read-only bridge
        ↓ validated window message
YouTube caption adapter (isolated content script)
        ↓ Spanish CaptionCue (authored track preferred; automatic fallback)
caption stabilizer → sequential translation queue → memory cache
        ↓ current-session result only
React overlay in Shadow DOM
        ↓ original Spanish + English support; intentional Spanish selection
typed chrome.runtime message
        ↓
Manifest V3 service worker → extension-owned IndexedDB
        ↓
React Saved Spanish page
```

Responsibilities are separated into:

- `src/youtube`: centralized selectors, read-only player metadata, cue observation, caption normalization, SPA navigation, seek invalidation, and observer cleanup;
- `src/translation`: Translator API lifecycle, progress monitoring, sequential queue, duplicate suppression, LRU-style memory cache, AbortSignal cancellation, and session invalidation;
- `src/content`: Shadow DOM mounting, native-caption replacement/restoration, UI state orchestration, bilingual overlay, selection translation, and save confirmation;
- `src/storage`: versioned IndexedDB schema and repository;
- `src/messaging`: typed Chrome request boundaries;
- `src/background`: extension-origin storage message handler;
- `src/popup` and `src/vocabulary`: React extension pages with no direct DOM-caption or IndexedDB logic.

The in-memory translation cache is intentionally separate from saved vocabulary and is discarded when the content script ends.

## Translator API execution context

The Translator API runs in the isolated YouTube content-script document context. This is a `Window` context close to the cue stream and can receive the learner’s direct click on **Start translation** when Chrome needs to download a language package. An already available package is created automatically after the popup switch is enabled. It uses the documented API shape:

```ts
"Translator" in globalThis;
await Translator.availability({ sourceLanguage: "es", targetLanguage: "en" });
await Translator.create({
  sourceLanguage: "es",
  targetLanguage: "en",
  monitor,
});
await translator.translate(text);
```

It does **not** run in the Manifest V3 service worker because the Translator API is unavailable in Web Workers. An offscreen document was considered and rejected: it would add the `offscreen` permission and lifecycle coordination but cannot be focused to receive the required user activation. The popup is also unsuitable because it closes and would destroy the translator session.

The exact findings and remaining browser-runtime verification are recorded in [docs/translator-api-spike.md](docs/translator-api-spike.md).

## YouTube caption acquisition

PinSpanish reads the Spanish timed-text track already exposed by YouTube for the current video. It prefers an authored Spanish track and falls back to YouTube’s Spanish automatic-speech-recognition (`asr`) track. This allows the extension to work when CC is hidden. A small MAIN-world bridge reads only the current player’s caption-track metadata and timed-text URL, video identity, title, and time because YouTube’s player methods are not visible in Chrome’s isolated extension world. Its control commands are narrowly validated: if direct JSON3 and XML acquisition both fail, it can turn CC on and activate an existing Spanish player track—including `Spanish (auto-generated)`—so the isolated adapter can read YouTube’s rendered cues behind PinSpanish’s hidden native-caption layer. If PinSpanish turned CC on, it restores the previous off state when disabled, unloaded, or navigating away.

While PinSpanish is enabled on a watch page, YouTube’s native caption container is made transparent, non-interactive, and marked inaccessible so the PinSpanish overlay becomes the single visible subtitle presentation while rendered cues remain readable by the fallback adapter. The original Spanish remains visible and clickable in PinSpanish even before English translation is ready. Disabling PinSpanish, leaving the video, or unloading the content script restores YouTube’s caption styling and prior `aria-hidden` state.

The content scripts are declared for `youtube.com/*` so they are present when YouTube moves from its home page to a watch page without loading a new document. They remain dormant off watch pages. On watch pages, the adapter:

- recognizes Spanish variants such as `es`, `es-419`, and `es-MX`;
- prefers authored Spanish captions and falls back to YouTube’s automatic Spanish transcript;
- reads timed JSON3 cues even when native captions are off, with rendered Spanish caption fragments as a fallback;
- retries JSON3/SRV3/XML, falls back to a direct same-origin `/api/timedtext?v=…&lang=es&kind=asr` request, and finally activates the existing Spanish/ASR player track invisibly if timed text is still empty;
- repeats transcript discovery up to three times during YouTube's delayed SPA/player initialization and also reads `ytInitialPlayerResponse` when the player method has not exposed tracks yet;
- centralizes all fragile selectors in `src/youtube/selectors.ts`;
- reconnects when YouTube recreates the player;
- invalidates queued work after a seek, video change, disable, or route change;
- removes observers/listeners and the React root when leaving a video or unloading the page.

YouTube’s player methods and caption DOM are undocumented and may change. Failures are surfaced as calm caption or translation states rather than breaking playback.

## Translation ordering and stale-result safety

Chrome processes Translator requests sequentially. `TranslationQueue` enforces one request at a time, normalizes cache keys, shares duplicate in-flight requests, and keeps a bounded 240-entry memory cache. Each video/seek/enable lifecycle has a generation token plus an `AbortController`. A result is rendered only if both its generation and session still match after translation completes. A failed request resolves to a typed error and does not poison the rest of the queue.

## Saved vocabulary and IndexedDB

Vocabulary is stored by the extension service worker, so the database origin is `chrome-extension://<extension-id>`, never `youtube.com`.

- Database: `pinspanish-vocabulary`
- Version: `1`
- Object store: `vocabulary`
- Primary key: stable UUID in `id`
- Indexes: `by-created-at`, `by-dedupe-key` (unique), `by-normalized-spanish`, `by-video-id`

The versioned `upgrade()` callback creates version 1 and is ready for ordered future migrations using `oldVersion` guards. Repository operations await both requests and transaction completion; errors propagate through a typed error response so UI state remains recoverable.

Duplicate policy: the normalized Spanish selection, video ID, and normalized complete Spanish source line form the unique `dedupeKey`. Re-saving the same selection in the same source line is prevented. The same Spanish term can be deliberately saved from a different context or video because meaning and use may differ.

No vocabulary is saved automatically. PinSpanish translates the learner’s exact Spanish selection and saves that English meaning with both complete subtitle lines after explicit confirmation.

## Permissions

The production manifest requests one Chrome API permission:

- `storage`: stores the small `enabled`, `showEnglish`, and `subtitleSize` preferences in `chrome.storage.local`.

The declarative content-script match and host permission are both limited to `https://www.youtube.com/*`. The host permission allows the isolated content script to retrieve YouTube's own timed-text tracks without adding a remote translation service. There is no `tabs`, `scripting`, `offscreen`, clipboard, notification, or broad multi-site permission. Links use ordinary extension-page anchors, and the popup can message the active injected tab without a `tabs` permission.

## Privacy and local data

- Spanish transcript text is sent only to Chrome’s built-in Translator API. Chrome documents Translator as client-side translation; PinSpanish performs no request to a translation service.
- Caption acquisition requests only the selected timed-text track from YouTube’s own same-origin `/api/timedtext` endpoint.
- The initial language-package download is managed by Chrome. PinSpanish receives progress events but does not receive or transmit the model.
- Saved vocabulary and its YouTube title/URL/timestamp context remain in extension-owned IndexedDB.
- Preferences remain in `chrome.storage.local`; sync storage is not used.
- There are no accounts, analytics, ads, tracking, API keys, cloud sync, or remote fallback provider.

## Testing

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test:run
npm run test:coverage
npm run build
```

Tests cover caption and term normalization, native-caption replacement/restoration, transcript selection and timing, track states, queue ordering/cache/duplicate suppression/stale invalidation/failure recovery, settings defaults, Translator availability/download progress/failures, real IndexedDB creation/indexes/save/order/duplicates/delete/clear/failures through `fake-indexeddb`, typed message routing, popup activation when the tab URL is hidden, bilingual overlay selection/translation/save/duplicate feedback, vocabulary empty/context/remove/clear states, and timestamped source URLs.

`MockTranslatorApi` in `src/translation/mock-translator.ts` is a development/test adapter for deterministic flows when Chrome’s package is unavailable. Production constructs only `ChromeTranslator`.

The complete manual matrix is in [docs/manual-qa.md](docs/manual-qa.md).

## Known limitations

- Chrome’s Spanish–English output can vary and should not be treated as the only correct English rendering.
- YouTube’s caption DOM and player metadata methods are not public contracts. Selectors and access are isolated for quick repair, but a YouTube change can temporarily stop cue acquisition.
- A Spanish caption track must exist. PinSpanish uses YouTube’s automatic Spanish transcript when available, but it does not perform speech recognition itself when YouTube provides no Spanish track.
- Live auto-captions may keep changing; PinSpanish waits briefly for a stable cue, which adds a small intentional delay.
- The first downloadable language-package installation still needs an in-player click because popup user activation cannot be transferred reliably into the content document. Once the package is available, the popup switch starts translation directly.
- Picture-in-picture does not display arbitrary HTML overlays; PinSpanish does not alter the PiP video surface.
- Vocabulary is local to one installed browser profile and is removed if extension storage is cleared or the extension is uninstalled.

## Troubleshooting

- **“Translation is not supported”**: update desktop Chrome to 138 or later and confirm built-in AI is not disabled by policy.
- **Package download does not finish**: keep the video tab open, use an unmetered connection, check disk space, and inspect `chrome://on-device-internals` for model errors.
- **No translated subtitle**: confirm that YouTube offers either authored or automatic Spanish captions, then wait for the next transcript cue.
- **PinSpanish does not connect after installation**: reload the open YouTube tab so Chrome injects the new content scripts.
- **YouTube navigation looks stale**: reload the tab; if the issue persists, record the video URL, Chrome version, and any PinSpanish content-script console error.
- **Saved Spanish will not open**: inspect the extension service worker from `chrome://extensions`; the IndexedDB error is reported there and no YouTube data needs to be cleared.
