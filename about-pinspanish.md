# About PinSpanish

This document provides brand and product context for anyone designing, writing, or building a PinSpanish product. It is intended to travel with related projects, including the PinSpanish browser extension.

## Brand overview

PinSpanish is a Spanish-learning project made for English-speaking learners. It helps people make Spanish feel less distant and more usable through clear explanations, contextual learning, and practical resources.

The project comes from a native Spanish speaker who cares about language learning. It is not presented from a corporate or academic pedestal. PinSpanish should feel like thoughtful guidance from someone who understands Spanish deeply and wants learners to make steady, realistic progress.

The core idea is simple:

> Help English speakers understand the Spanish in front of them and keep moving.

PinSpanish currently includes a beginner course, CEFR-graded stories, interactive reading support, vocabulary resources, saved words, and practical study notes. The official website is [pinspanish.org](https://pinspanish.org).

## Purpose

PinSpanish exists to help English speakers:

- understand natural Spanish in context;
- learn useful words and patterns instead of isolated facts;
- practice without unnecessary friction;
- build confidence little by little;
- return to Spanish consistently without needing everything to be perfect.

Every feature should have a clear learning purpose. Technology should support the learner's attention, not compete for it.

## Audience

The primary audience is English-speaking adults learning Spanish. It includes complete beginners as well as independent learners who want more exposure to natural Spanish.

Learners may:

- understand English more comfortably than Spanish;
- use videos, readings, vocabulary lists, and short lessons as part of a self-directed routine;
- want quick help without leaving the content they are enjoying;
- feel overwhelmed by dense grammar explanations or interfaces with too many controls;
- value practical examples and native-speaker context.

Never assume advanced linguistic knowledge. Explain useful distinctions in plain English and show Spanish in realistic context.

## Brand principles

### Useful first

Every resource or feature should solve a real learning need: understanding a subtitle, noticing a phrase, learning a word, or continuing a study routine.

### Context matters

Spanish is easier to understand and remember when it appears inside a story, sentence, conversation, or real situation. Avoid treating translation as a collection of disconnected word replacements.

### Clarity over cleverness

Instructions, labels, translations, and explanations should be immediately understandable. Do not use playful wording when it makes an action less clear.

### Practice stays simple

Small, focused interactions are better than a crowded learning dashboard. Let learners do one useful thing and return to the content.

### Progress without pressure

Encourage curiosity and consistency. Avoid guilt, artificial urgency, streak anxiety, competitive rankings, or claims that promise fluency quickly.

### Respect the learner

Do not speak down to beginners. A learner may be new to Spanish without being new to language, culture, or complex ideas.

## Voice and tone

PinSpanish sounds clear, warm, calm, practical, and encouraging. The voice is knowledgeable but never showy. It should feel human and grounded rather than corporate, academic, or overly enthusiastic.

Write in concise, natural English for the interface and supporting explanations. Use Spanish where it is the object of learning.

Prefer:

- “Use the English translation when you need it”
- “Keep watching”
- “Spanish, in context”
- “Choose what helps you follow the video”
- “This phrase is commonly used when…”

Avoid:

- “Master Spanish instantly”
- “Become fluent while you watch”
- “Crush your daily goal”
- “Unlock the magic of language”
- unnecessary slang, exclamation marks, or marketing hype

When a translation can vary by register or context, say so briefly and honestly. Do not present one possible English rendering as the only correct interpretation of the Spanish.

## Visual identity

The PinSpanish visual style is warm, editorial, and focused. It combines the calm feeling of a reading environment with a small number of vivid learning accents.

### Logo

The wordmark is **PinSpanish**, with “Pin” highlighted in red. The brand mark is a red speech-bubble shape containing the letter **Ñ**. Preserve the capitalization exactly as `PinSpanish`.

Do not recreate, distort, rotate, recolor, or crowd the logo unless an approved extension-specific icon system is created. The small Chrome toolbar icon will need a simplified, legible treatment derived from the brand mark rather than the full wordmark.

### Core colors

| Role | Color | Hex |
| --- | --- | --- |
| Primary dark / navy | Headings, strong contrast, dark surfaces | `#0D1B33` |
| Body text | Main reading text | `#18243A` |
| Brand red | Primary accent and emphasis | `#FF3434` |
| Dark red | Buttons, links, accessible accent text | `#D9232E` |
| Warm orange | Occasional highlight or learning cue | `#FFAE18` |
| Soft blue | Quiet section or panel background | `#EEF7FF` |
| Ice | Secondary background | `#F5F9FC` |
| Paper | Main light background | `#FCFCFA` |
| Border | Dividers and controls | `#DCE4EA` |
| Footer navy | Deep dark surface | `#071D34` |

Red is an accent, not a large background color. Use it for primary actions, important words, and small moments of emphasis. Favor paper, white, soft blue, and navy surfaces.

### Typography

- **DM Sans** is the primary interface and body typeface.
- **Fraunces** is the editorial display typeface for selected headings and expressive brand moments.
- Use a system sans-serif fallback in constrained extension surfaces if loading brand fonts would add latency or unnecessary permissions.
- Subtitle translations must prioritize legibility over brand expression. Use a clean sans-serif, sufficient weight, high contrast, and comfortable line spacing.

### Shape and motion

- Use modest corner radii, usually around `4px` to `9px`.
- Prefer thin borders and soft shadows over heavy floating-card effects.
- Keep motion short and purposeful, generally around `160ms` to `200ms`.
- Respect `prefers-reduced-motion`.
- Avoid bubbly, cartoonish, or game-like visual language.

## Product context: Chrome extension

The extension brings the PinSpanish learning approach to YouTube. Its narrow initial purpose is to help English-speaking learners understand Spanish videos by showing **English translations of Spanish YouTube transcripts**.

The translation direction must remain unambiguous:

- **Source transcript:** Spanish, authored when available and automatic when necessary
- **Translation shown by the extension:** English
- **Primary learner:** an English speaker learning Spanish

This is not an extension for translating English subtitles into Spanish. Labels, onboarding, store copy, and settings should always make the direction clear.

### Product promise

A useful working promise is:

> Watch YouTube in Spanish and use English support when you need it, without leaving the video.

This wording is guidance, not a final slogan.

### Desired experience

The extension should:

- stay visually secondary to the video;
- replace YouTube's native caption presentation while enabled, then restore it cleanly when disabled;
- make the Spanish-to-English relationship easy to scan;
- preserve the learner's place and attention;
- let the learner click a Spanish word or expression to see its English meaning in place;
- use natural English translations that reflect the full Spanish context;
- allow the learner to enable, disable, or adjust translations easily;
- explain unavailable subtitles or translation errors in plain language;
- work well with keyboard navigation and common video controls;
- store as little user data as possible and explain storage behavior clearly.

When both subtitle lines are visible, the source and translation need consistent visual roles. Do not rely on color alone to distinguish Spanish from English. The original Spanish should appear first and remain visually primary; the English translation should appear second as optional support.

### Initial scope

The first version is focused on one job: translating available Spanish YouTube transcripts into English. It should prefer authored Spanish captions and use YouTube's automatic Spanish transcript when authored captions are unavailable.

Potentially useful supporting controls include:

- translation on/off;
- English translation on/off;
- subtitle size and contrast;
- a clear status for a missing Spanish transcript;
- a link to PinSpanish for further learning.

### Non-goals for the initial version

Unless the product scope changes explicitly, do not assume support for:

- English-to-Spanish translation;
- translation between arbitrary language pairs;
- video dubbing or voice replacement;
- a complete Spanish course inside the extension;
- social feeds, leaderboards, streaks, or competitive features;
- intrusive pop-ups that interrupt playback;
- claims that translations are perfect or universally applicable.

## Translation quality

Translations should express the meaning of the Spanish source line in natural English. They should not read like mechanical, word-for-word substitutions, and they must never replace or obscure the original Spanish.

Priorities, in order:

1. Preserve meaning and intent.
2. Produce natural, grammatically sound English.
3. Fit the timing and limited space of subtitles.
4. Preserve tone and register when context makes them clear.
5. Keep the English concise enough to support rather than dominate the Spanish.

The Spanish source may reflect any region or register. The English translation should preserve that meaning without implying that one Spanish variety is more correct than another.

Names, technical terms, jokes, idioms, and incomplete caption fragments require context-sensitive handling. If the system is uncertain, a faithful and readable translation is better than an elaborate guess.

## UX writing for extension states

Examples of brand-aligned interface copy:

- **Ready:** “English translation is on.”
- **No Spanish transcript:** “YouTube does not have a Spanish transcript for this video.”
- **Loading transcript:** “Preparing this video’s Spanish transcript…”
- **Loading translation:** “Preparing the English translation…”
- **Temporary error:** “The translation is not available right now. Try again in a moment.”
- **Setting:** “Show English translation”
- **Action:** “Open PinSpanish”

Do not blame the learner for missing captions, unsupported videos, or technical failures.

## Accessibility and privacy

Accessibility and privacy are part of the product quality, not optional finishing touches.

- Maintain readable contrast over varied video content, potentially with a configurable opaque or translucent background.
- Support keyboard use and visible focus states.
- Do not communicate language roles or status through color alone.
- Avoid covering essential YouTube controls or important parts of the video.
- Allow users to increase subtitle size.
- Respect reduced-motion preferences.
- Request only the browser permissions required for the extension to work.
- Keep settings local when practical.
- Clearly disclose any subtitle text sent to an external translation service.
- Never claim that data stays on the device if translation requires a remote service.
- Do not add analytics, accounts, or tracking without a clear product reason and an accurate disclosure.

## Brand guardrails

The extension should feel recognizably connected to PinSpanish, but it should not force the website layout into a small browser surface. Reuse the identity, principles, typography, colors, and tone while adapting interaction patterns to YouTube and Chrome.

Before shipping copy or design, check that it:

- clearly describes Spanish-to-English transcript translation;
- helps the learner continue watching;
- feels calm and useful rather than promotional;
- treats Spanish variation honestly;
- avoids exaggerated learning claims;
- meets accessibility requirements;
- makes privacy behavior understandable;
- uses `PinSpanish` consistently.

## Short reusable description

PinSpanish is a practical Spanish-learning project for English speakers. It helps learners understand natural Spanish in context through clear explanations, graded readings, useful vocabulary, and focused interactive tools. Its voice is warm, calm, and encouraging; its products favor clarity, privacy, and steady progress over gamification or hype. The PinSpanish Chrome extension applies the same approach to YouTube by keeping the Spanish transcript primary and adding a natural English translation without pulling the learner away from the video.
