# Manual QA checklist

Run `npm run check && npm run build`, load `dist/` unpacked in desktop Chrome 138+, and reload any YouTube tabs that were already open.

Record the Chrome version, operating system, video URLs, whether Spanish captions are authored or automatic, and the Spanish–English package’s initial availability state.

## Install and permissions

- [ ] `dist/` loads with no manifest error.
- [ ] Chrome shows only YouTube site access and the `storage` permission; there is no broad multi-site, tabs, scripting, or offscreen permission.
- [ ] The 16, 32, 48, and 128px Ñ icons are crisp at their intended sizes.
- [ ] Reloading the extension leaves no obvious service-worker console error.

## Translator API and package

- [ ] On a clean Chrome profile/package state, turn translation on from the popup.
- [ ] The player shows **Start translation** and does not start a download before that in-player action.
- [ ] Click **Start translation** and confirm `navigator.userActivation.isActive` is true during creation if inspecting the content script.
- [ ] `downloadable` and `downloading` show determinate percentage progress without blocking playback.
- [ ] `available` reaches “English translation is on.”
- [ ] When the package is already `available`, the popup switch starts translation without a second in-player click.
- [ ] Interrupt or simulate a package failure and confirm a calm retry state.
- [ ] In a browser without `Translator`, confirm the unsupported copy and no remote fallback request.
- [ ] Verify the content-script Network panel contains no translation API request; only Chrome’s browser-managed package activity may occur outside page requests.

## YouTube captions and playback

Use one video with Spanish authored captions, one with only Spanish automatic captions, and one without a Spanish track.

- [ ] PinSpanish remains dormant on the YouTube home/search pages.
- [ ] Enter a watch page through YouTube SPA navigation; the overlay connects without a full reload.
- [ ] With authored Spanish captions available, each Spanish cue gets one ordered English translation.
- [ ] While PinSpanish is on, native YouTube captions are hidden and only the PinSpanish subtitle component is visible.
- [ ] Turn PinSpanish off and confirm YouTube captions and their previous accessibility state are restored.
- [ ] Turn YouTube CC off; PinSpanish continues from the authored Spanish timed-text track.
- [ ] With only a Spanish automatic track, PinSpanish loads it and continues while CC remains off.
- [ ] Simulate an empty signed-track JSON3 response and confirm SRV3/XML and the direct `lang=es&kind=asr` endpoint are tried; if timed text still fails, confirm the player turns CC on and activates `Spanish (auto-generated)` behind the hidden native-caption layer.
- [ ] If PinSpanish turned CC on for the rendered-cue fallback, disable PinSpanish and confirm CC returns to its previous off state.
- [ ] When authored and automatic Spanish tracks both exist, the authored track is selected.
- [ ] With no Spanish track, the UI says YouTube has no Spanish transcript for the video.
- [ ] The Network panel shows only a same-origin YouTube `/api/timedtext` caption request and no remote translation-service request.
- [ ] Repeated identical cues use the cache and do not visibly flicker.
- [ ] Seek backward and forward while a translation is running; no pre-seek result appears afterward.
- [ ] Navigate to a second video without reloading; no first-video subtitle appears on the second.
- [ ] Turn translation off during work; the overlay disappears and stale work stays hidden.
- [ ] Turn translation on again and use the intentional Start action when Chrome requires activation.
- [ ] Normal, theater, and fullscreen layouts keep the overlay above controls and within the player.
- [ ] YouTube playback, Space/K shortcuts, caption controls, scrubbing, settings, and native captions still work.
- [ ] Enter picture-in-picture; playback continues and the HTML overlay correctly remains outside PiP.
- [ ] Navigate away from a watch page; the Shadow host/root is removed and no detached-player observer continues producing cues.
- [ ] Reload the extension and YouTube tab; no duplicate overlay root or observer appears.

## Selection and saving

- [ ] Click a Spanish word; only that word is selected.
- [ ] The selected word receives its English meaning without translating an unrelated fragment.
- [ ] Shift-click another Spanish word; the contiguous expression is selected including internal spacing.
- [ ] The selection tray updates to the English meaning of the complete expression.
- [ ] Tab to word controls, Save, and Close; visible focus is always present.
- [ ] Save and confirm “Saved in this browser.” without pausing the video.
- [ ] Save the same term from the same video/subtitle and confirm duplicate feedback.
- [ ] Save the same term from a different meaningful subtitle and confirm it is allowed.
- [ ] Inspect the stored entry: selected Spanish, English expression, both full subtitles, video ID/title/URL, timestamp, stable ID, normalized value, dedupe key, and date are present.
- [ ] Confirm no translation is saved without the learner selecting and confirming it.

## Saved Spanish page

- [ ] Empty database shows both empty-state guidance lines.
- [ ] Entries are newest first and display distinct English and Spanish roles without relying on color alone.
- [ ] “Watch from m:ss” opens the right video with a `t` parameter near the saved timestamp.
- [ ] Remove deletes only the chosen item and announces success.
- [ ] Clear all does nothing until the explicit second confirmation; Cancel is safe.
- [ ] Loading and simulated repository errors show understandable states.
- [ ] At 320–420px wide there is no horizontal overflow; context columns stack and controls remain usable.

## Persistence and origin ownership

- [ ] Save two entries, then reload YouTube, close/reopen the popup, navigate videos, and reload the extension; entries remain.
- [ ] Restart Chrome and confirm entries remain.
- [ ] Inspect the extension service worker or `vocabulary.html` under DevTools → Application → IndexedDB. Confirm `pinspanish-vocabulary` version 1 and the four documented indexes exist under `chrome-extension://<id>`.
- [ ] Inspect YouTube’s Application storage and confirm `pinspanish-vocabulary` does **not** exist under `https://www.youtube.com`.
- [ ] Clear all, save one item again, and confirm the database remains usable.

## Accessibility and visual states

- [ ] Zoom the popup and Saved Spanish page to 200%; content remains readable and operable.
- [ ] Small, medium, and large subtitle sizes apply live and persist after the popup closes.
- [ ] Toggle the English translation off/on; the original Spanish remains clearly labelled.
- [ ] Test keyboard-only use and a screen reader for switch state, status announcements, language labels, progress, save feedback, remove labels, and confirmation controls.
- [ ] Enable reduced motion at OS level; spinners/transitions become effectively instant.
- [ ] Check subtitle contrast over bright, dark, and visually busy frames.
- [ ] Confirm the overlay does not cover the transport controls, captions button, settings, or critical player UI.
