# Video formats

A format is a kind of video: what scenes it has, how it looks and sounds. All nine live in
`server/video/formats.js`; the composer (`server/video/compose.js`) renders any of them.

| id | Name | Scenes | Skin highlights |
| --- | --- | --- | --- |
| `prediction` | Call it | opening puzzle · optional pick · reveal · visual explanation · change one condition | Large answer reveal, Comic Pop captions, upbeat music, voice *nova* |
| `explain` | Explainer | hook · beats (teaching visual each) · quiz · reveal · outro | Montserrat 900, Karaoke captions, lo-fi piano, voice *marin* |
| `mythbust` | Myth vs fact | hook · MYTH stamp · FACT stamp · 2 beats (WHY / AND) · myth-or-fact quiz · outro | Anton uppercase with outline, Boxed Red captions, Moody grade, glitch cuts, suspense music, voice *ash* |
| `rapid` | 5 things | hook · items (numbered bar over footage) · silent recap · quiz · outro | Bungee, Comic Pop captions, Vivid grade, whip-pans, upbeat music, voice *nova* |
| `examdrill` | Exam drill | hook · question card (4 s pause) · worked steps · common mistake · marks tip | Oswald, Clean captions, cool-clean LUT, paper cards, calm piano, voice *cedar* |
| `story` | Story | hook · chapters with datelines · quiz · "why it matters" | DM Serif Display / Cinzel, Clean Subtitle captions, Cinematic grade, letterbox, orchestral music, voice *sage* |
| `flashcards` | Flash drill | hook · (question 2.5 s pause → answer) × 4 · score yourself | Permanent Marker, Handwritten captions, Fade grade, paper cards that flip to the accent, lo-fi beat, voice *marin* |
| `why` | Why? | hook (the question) · BECAUSE · WHICH MEANS · WHICH MEANS · quiz · SO | Archivo Black, Dark Pill captions, Teal grade, zoom cuts, ambient music, voice *echo* |
| `chat` | DM thread | hook · message bubbles (one per scene) · quiz · in one line | Inter, Minimal captions, Matte grade, push cuts, lo-fi, voice *coral* |

## The scene model

An individual beat or rapid-fire item can carry its own motion scene. The lesson writer chooses up to four shapes, labels or custom silhouettes and places each on a separate Vidmoat track. Each layer can have up to six keyframes for position, scale and opacity. Their times are fractions of the beat, so the same choreography follows the actual narration duration. Set the lesson's ambient query to `none` for a graphics-only background. A lesson can mix these scenes with photographs, footage and teaching cards.

The offline train-toss lesson demonstrates this with two versions of the same shot. Its `prediction` sample is available in the existing preview command, `npm run preview -- --format=prediction`.

`FORMATS[id].scenes(lesson)` returns an ordered list of scenes:

```js
{ id, kind, spoken, captions?, pauseAfter?, minDur?, ...data }
```

* `spoken` is what the narrator says (`''` for a silent scene such as the recap card).
* `pauseAfter` inserts silence after the scene: the narration audio is cut there and resumed
  later, so a question can be followed by thinking time and a flashcard by a beat to answer.
* `minDur` is the length of a silent scene, or the minimum for a spoken one.
* `kind` selects the renderer in `compose.js`: `hook beat stamp item recap question steps
  callout flashQ flashA chat quiz reveal outro`.

`compose.js planTimeline(scenes, voice)` places scenes on the timeline: with narration, each
spoken scene starts where its part starts in the audio (shifted by the pauses before it);
silent scenes sit inside the pauses; without narration, scenes follow reading pace.

## The skin

```js
skin: {
  hook: { fontFamily, fontWeight, fontSize, uppercase, animIn, animInDuration?, outline?, outlineWidth?, color? },
  term: { fontFamily, fontWeight, uppercase?, letterSpacing? },
  captions: { preset, y, maxWordsPerLine },
  filter: 'Moody' | 'Vivid' | 'cool-clean' | … | null,   // applyFilterPreset on footage
  transition: 'dissolve' | 'glitch' | 'whip-pan' | …,       // setTransition between shots
  music: ['suspense', 'tension'],                            // stock music moods (media.js)
  voice: 'ash',                                              // OpenAI voice via Vidmoat speech
  cards: 'dark' | 'paper',                                   // visuals.js theme
  scrim: 0.7, letterbox?: true, stampSfx?: true, countdown?: true,
}
```

Fonts and caption presets are from Vidmoat's catalogue (`searchCatalogue kind:fonts` /
`caption_styles`); filter presets and transitions from `GET /v1/schema/commands` enums.

## How formats are chosen

`pickFormats(topic, count, { recent, performance })` draws `count` distinct formats per
batch of episodes: weight = the format's topic weight × how it performs on that topic
(`events.js formatPerformance`) × a penalty for what the unit used most recently × noise.
`lessons/claude.js` then writes each episode to its format's `spec`, and `lessons/schema.js
sanitizeLesson` checks the format has what it needs (falling back to `explain` otherwise).

## Adding one

1. Add the entry to `FORMATS` (name, tag, blurb, spec, weights, skin, scenes).
2. New card? Add a renderer to `visuals.js` (take `{ id, start, duration, track, accent, theme }`
   and return commands via `html()`), and a `kind` branch in `compose.js`.
3. New lesson fields? Extend `LessonSchema` and `sanitizeLesson` with a fallback.
4. Add a sample to `lessons/samples.js` and preview it: `npm run preview -- --format=<id>`.
5. `npm test`: the format suite composes every sample, silent and narrated.
6. Add a row above and, if the app should show something special, a `SAMPLE_HOOKS` card on the
   landing page (`public/app.js`).
