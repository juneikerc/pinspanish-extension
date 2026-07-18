# Translator API execution-context spike

Date checked: 2026-07-18

## Questions

1. What is Chrome’s current stable Translator API shape and minimum version?
2. Which Manifest V3 context can create and retain the Spanish–English translator?
3. How is the required user activation preserved?
4. Where should vocabulary IndexedDB live?

## Verified documentation findings

- Chrome lists Translator as stable on desktop from Chrome 138.
- Feature detection is `"Translator" in self`.
- Availability returns `available`, `downloadable`, `downloading`, or `unavailable` for `{ sourceLanguage, targetLanguage }`.
- `Translator.create()` accepts a `monitor`; its `downloadprogress` event exposes fractional `loaded` progress.
- `translator.translate(text)` is asynchronous and translation work is processed sequentially.
- Chrome requires meaningful user activation before session creation when resources need downloading and recommends checking `navigator.userActivation.isActive`.
- Translator is available to Chrome extensions but is not available in Web Workers.
- Translator is available by default to top-level windows and same-origin frames; cross-origin frames require an explicit Permissions Policy delegation.

Sources:

- [Translation with built-in AI](https://developer.chrome.com/docs/ai/translator-api)
- [Get started with built-in AI](https://developer.chrome.com/docs/ai/get-started)
- [Built-in AI API status](https://developer.chrome.com/docs/ai/built-in-apis)
- [Chrome offscreen documents](https://developer.chrome.com/docs/extensions/reference/api/offscreen)

## Context comparison

| Context                          | Window | Can receive the in-player click     | Persistent enough         | Result                                                                         |
| -------------------------------- | ------ | ----------------------------------- | ------------------------- | ------------------------------------------------------------------------------ |
| MV3 service worker               | No     | No                                  | Event-driven              | Rejected: Translator is unavailable in Web Workers.                            |
| Popup document                   | Yes    | Yes                                 | No; closes with popup     | Rejected: the session would be lost when the popup closes.                     |
| Offscreen extension document     | Yes    | Cannot be focused                   | Yes                       | Rejected: adds permission/lifecycle work and does not solve direct activation. |
| Injected cross-origin iframe     | Yes    | Possible                            | Yes                       | Rejected: depends on YouTube delegating the `translator` Permissions Policy.   |
| Isolated content-script document | Yes    | Yes, through the Shadow DOM overlay | Lives with the video page | Selected.                                                                      |

## Selected architecture

The isolated content script checks availability after the learner enables PinSpanish. It shows **Start translation** inside the player and calls `Translator.create()` directly from that click handler. The same document owns the sequential translator queue and temporary cache. It destroys the translator and invalidates work when translation is disabled, the content script unloads, or the route leaves a video.

The service worker owns IndexedDB and accepts typed vocabulary requests. This was verified structurally: no production content-script module imports the repository, and all overlay saves cross `chrome.runtime` first. Therefore the database origin is the extension origin.

## Environment result

The API contract, build contexts, user-activation route, mock flows, and unsupported/download/error states were verified. The available in-app browser rendered the local extension pages but cannot install unpacked Manifest V3 packages. A separate isolated headless Chrome 149 profile was attempted with `--load-extension`; current branded Chrome did not register the unpacked package in that automated profile, so the unrelated built-in extension targets were not counted as success. The temporary profile was discarded.

A final smoke test of `Translator.create({ es → en })` on a manually loaded real YouTube content script therefore remains a manual Chrome 138+ check; the exact procedure is in `manual-qa.md`. This limitation is explicit so local UI/test results are not presented as real model verification.
