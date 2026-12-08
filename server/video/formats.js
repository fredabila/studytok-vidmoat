// Video formats. Each format is a different kind of video: its own structure (the scenes),
// pacing, typography, captions, colour grade, transitions, music mood and narrator voice.
// A lesson carries `format`; `scenesFor()` turns it into the scene list the composer renders.
//
// Scene: { id, kind, spoken, captions?, pauseAfter?, minDur?, ...data }
//   spoken      what the narrator says in this scene ('' = silent scene)
//   captions    show the spoken words as captions
//   pauseAfter  seconds of silence inserted after the scene (the narration is cut there)
//   minDur      duration of a silent scene, or the minimum for a spoken one

const sentence = (s) => { s = String(s || '').trim(); return s && !/[.!?…]$/.test(s) ? `${s}.` : s; };
const question = (s) => { s = String(s || '').trim(); return s && !/[?]$/.test(s) ? `${s.replace(/[.!…]+$/, '')}?` : s; };
const ABC = 'ABC';

const quizScenes = (lesson, lead = 'Quick check.') => {
  const q = lesson.quiz;
  if (!q) return [];
  return [
    // The app holds the video at the end of the question until the viewer answers (or skips), so
    // the answer is never spoken before they have had the chance; pauseAfter is the silent-video think time.
    // The options are on screen and are not read out: reading three options aloud took a quarter of
    // a lesson and was the point where viewers switched off.
    { id: 'quizQ', kind: 'quiz', spoken: `${lead} ${question(q.question)}`, pauseAfter: 3, minDur: 4 },
    { id: 'reveal', kind: 'reveal', spoken: `It's ${ABC[q.answerIndex]}: ${sentence(q.options[q.answerIndex])} ${sentence(q.explanation)}`.trim(), short: `It's ${ABC[q.answerIndex]}: ${sentence(q.options[q.answerIndex])}`, minDur: 3, captions: false },
  ];
};
const outro = (lesson, label = 'Remember') => ({ id: 'outro', kind: 'outro', spoken: sentence(lesson.takeaway), minDur: 3, label });

export const FORMATS = {
  explain: {
    name: 'Explainer', tag: 'Explainer',
    blurb: 'A hook, 3-4 beats that each teach one thing with a diagram or visual, a quick check, a takeaway.',
    spec: 'beats: 3-4 (text = one spoken sentence, keyTerm, visual). quiz required. Leave myth, fact, items, cards, exam.question and chat empty.',
    weights: { default: 3 },
    skin: {
      hook: { fontFamily: 'Montserrat', fontWeight: 900, fontSize: 168, uppercase: false, animIn: 'word-pop' },
      term: { fontFamily: 'Montserrat', fontWeight: 900 },
      captions: { preset: 'Karaoke', y: 430, maxWordsPerLine: 4 },
      filter: null, transition: 'dissolve', music: ['lofi piano', 'calm piano'], voice: 'marin', cards: 'dark', scrim: 0.62,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 3.2 },
      ...l.beats.map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b })),
      ...quizScenes(l), outro(l),
    ],
  },

  prediction: {
    name: 'Call it', tag: 'Call it',
    blurb: 'Show a tiny experiment or dilemma. Let the viewer bet on the outcome, reveal it, then replay the clue that explains it.',
    spec: 'quiz.question opens the video: a self-contained what-happens-next puzzle under 80 characters. Give three distinct short outcomes (max 20 characters), answerIndex, and a one-line explanation. hook = the same puzzle. Keep the answer out of the title, hook and subtopic. beats: exactly two, first show the mechanism, then change one condition and show how the result changes. takeaway: a short callback to the opening.',
    weights: { default: 2, physics: 4, math: 4, chemistry: 3, psychology: 3 },
    skin: {
      hook: { fontFamily: 'Archivo Black', fontSize: 154, animIn: 'word-pop' },
      term: { fontFamily: 'Barlow Condensed', fontWeight: 800 },
      captions: { preset: 'Comic Pop', y: 450, maxWordsPerLine: 4 },
      transition: 'whip-pan', music: ['funky', 'upbeat'], voice: 'nova', cards: 'dark', scrim: 0.55,
    },
    scenes: (l) => [
      { id: 'quizQ', kind: 'quiz', spoken: question(l.quiz.question), minDur: 3, pauseAfter: 2 },
      { id: 'reveal', kind: 'reveal', spoken: '', minDur: 3 },
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b })),
    ],
  },

  mythbust: {
    name: 'Myth or fact', tag: 'Myth vs fact',
    blurb: 'A common belief stamped MYTH, the truth stamped FACT, two reasons why, a myth-or-fact check.',
    spec: 'myth: the common wrong belief (max 70 chars). fact: the correct statement (max 80 chars). hook: a one-line teaser. beats: exactly 2 reasons the fact is true (text, keyTerm, visual). quiz: a different myth-or-fact statement with options ["Myth","Fact","Depends"] and the explanation. Leave items, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 3, health: 3, psychology: 3, physics: 2, history: 2 },
    skin: {
      hook: { fontFamily: 'Anton', fontWeight: 400, fontSize: 176, uppercase: true, animIn: 'word-slam', outline: '#000000', outlineWidth: 6 },
      term: { fontFamily: 'Anton', fontWeight: 400, uppercase: true },
      captions: { preset: 'Boxed Red', y: 430, maxWordsPerLine: 3 },
      filter: 'Moody', transition: 'glitch', music: ['dramatic', 'tension', 'suspense'], voice: 'ash', cards: 'dark', scrim: 0.7, stampSfx: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      { id: 'myth', kind: 'stamp', spoken: `Everyone says: ${sentence(l.myth)}`, label: 'MYTH', text: l.myth, color: '#e5484d', minDur: 3.5 },
      { id: 'fact', kind: 'stamp', spoken: `Actually, ${sentence(l.fact)}`, label: 'FACT', text: l.fact, color: '#2bbf6a', minDur: 3.5 },
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'WHY' : 'AND' })),
      ...quizScenes(l, 'Your turn. Myth or fact?'), outro(l, 'The truth'),
    ],
  },

  rapid: {
    name: 'Rapid fire', tag: '5 things',
    blurb: 'N things you need to know, one punchy line each, big numbers, fast cuts, a recap, a quick check.',
    spec: 'items: 4-5 punchy facts in order (title max 28 chars, text = one spoken sentence of 8-16 words, visual = a teaching visual, a custom motion scene or a stock search query). hook: "N things about X…" style. quiz required. Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, 'computer-science': 3, economics: 2, earth: 3, space: 3, business: 3 },
    skin: {
      hook: { fontFamily: 'Bungee', fontWeight: 400, fontSize: 150, uppercase: true, animIn: 'bounce', color: '#ffd93d' },
      term: { fontFamily: 'Bungee', fontWeight: 400 },
      captions: { preset: 'Comic Pop', y: 420, maxWordsPerLine: 3 },
      filter: 'Vivid', transition: 'whip-pan', music: ['upbeat', 'funky', 'energetic'], voice: 'nova', cards: 'dark', scrim: 0.55, countdown: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.items.map((it, i) => ({ id: `item${i}`, kind: 'item', index: i, total: l.items.length, spoken: sentence(it.text), captions: true, item: it })),
      { id: 'recap', kind: 'recap', spoken: '', items: l.items.map((it) => it.title), minDur: 3.2 },
      ...quizScenes(l, 'Did you catch it?'), outro(l, 'Takeaway'),
    ],
  },

  examdrill: {
    name: 'Exam drill', tag: 'Exam drill',
    blurb: 'A real exam-style question, a pause to try it, the worked solution step by step, the common mistake, a marking tip.',
    spec: 'exam.question: an exam-style question (max 120 chars) with exam.options (exactly 3, max 28 chars) and exam.answerIndex; exam.steps: 3-4 solution steps (each one spoken sentence, max 90 chars); exam.mistake: the common wrong move (max 90 chars); exam.tip: what earns the marks (max 90 chars). hook: a one-line framing ("This one costs students marks every year"). Leave beats, items, myth, fact, cards, chat and quiz empty.',
    weights: { default: 1, math: 4, physics: 4, chemistry: 3, economics: 2, 'computer-science': 2, law: 2, health: 2 },
    skin: {
      hook: { fontFamily: 'Oswald', fontWeight: 700, fontSize: 150, uppercase: true, animIn: 'slide-up' },
      term: { fontFamily: 'Oswald', fontWeight: 700 },
      captions: { preset: 'Clean', y: 540, maxWordsPerLine: 4 },
      filter: 'cool-clean', transition: 'fade', music: ['calm piano', 'soft piano'], voice: 'cedar', cards: 'paper', scrim: 0.75,
    },
    scenes: (l) => {
      const e = l.exam;
      return [
        { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
        { id: 'question', kind: 'question', spoken: `Try this. ${question(e.question)}`, pauseAfter: 3, minDur: 4, exam: e },
        ...e.steps.map((s, i) => ({ id: `step${i}`, kind: 'steps', index: i, spoken: sentence(s), captions: true, steps: e.steps, answer: i === 0 ? e : null })),
        { id: 'mistake', kind: 'callout', spoken: `Common mistake: ${sentence(e.mistake)}`, label: 'COMMON MISTAKE', text: e.mistake, color: '#e5484d', captions: false, minDur: 3 },
        { id: 'outro', kind: 'outro', spoken: `Marks tip: ${sentence(e.tip)}`, minDur: 3, label: 'Marks tip', text: e.tip },
      ];
    },
  },

  story: {
    name: 'Story', tag: 'Story',
    blurb: 'A narrative told in chapters with datelines and real photos: what happened, the turning point, why it still matters.',
    spec: 'beats: 3-4 chapters in time order; each keyTerm is a short dateline or chapter label (e.g. "1455" or "The turning point"), text = one spoken narrative sentence, visual = photo or footage of the real thing (or a timeline for the last chapter). hook: a dramatic opening line. quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 1, history: 5, space: 2, biology: 2, earth: 2, economics: 2, law: 2, language: 3 },
    skin: {
      hook: { fontFamily: 'DM Serif Display', fontWeight: 400, fontSize: 160, uppercase: false, animIn: 'fade-in', animInDuration: 1 },
      term: { fontFamily: 'Cinzel', fontWeight: 700, uppercase: true, letterSpacing: 6 },
      captions: { preset: 'Clean Subtitle', y: 500, maxWordsLine: 6, maxWordsPerLine: 6 },
      filter: 'Cinematic', transition: 'dissolve', music: ['cinematic', 'orchestral', 'epic'], voice: 'sage', cards: 'dark', scrim: 0.45, letterbox: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 3.4 },
      ...l.beats.map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, chapter: i + 1 })),
      ...quizScenes(l, 'One question.'), outro(l, 'Why it matters'),
    ],
  },

  flashcards: {
    name: 'Flashcards', tag: 'Flash drill',
    blurb: 'Four rapid question-and-answer cards with a beat to answer each: revision, not explanation.',
    spec: 'cards: exactly 4 { q: a short recall question (max 70 chars), a: the answer (max 60 chars) } on this unit. hook: "Rapid revision: say it before it appears" style. takeaway: one line. Leave beats, items, myth, fact, exam.question, chat and quiz empty.',
    weights: { default: 2, biology: 3, chemistry: 3, law: 3, health: 3, language: 3 },
    skin: {
      hook: { fontFamily: 'Permanent Marker', fontWeight: 400, fontSize: 150, uppercase: false, animIn: 'write-on' },
      term: { fontFamily: 'Permanent Marker', fontWeight: 400 },
      captions: { preset: 'Handwritten', y: 480, maxWordsPerLine: 5 },
      filter: 'Fade', transition: 'slide', music: ['lofi', 'lofi beat'], voice: 'marin', cards: 'paper', scrim: 0.7, countdown: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.cards.flatMap((c, i) => [
        { id: `q${i}`, kind: 'flashQ', index: i, total: l.cards.length, spoken: question(c.q), pauseAfter: 2.5, minDur: 3.2, card: c },
        { id: `a${i}`, kind: 'flashA', index: i, total: l.cards.length, spoken: sentence(c.a), minDur: 2.2, card: c },
      ]),
      { id: 'outro', kind: 'outro', spoken: `How many did you get? ${sentence(l.takeaway)}`, minDur: 3, label: 'Score yourself' },
    ],
  },

  why: {
    name: 'Why?', tag: 'Why?',
    blurb: 'One big "why" question answered as a chain of "because" steps that each lead to the next, ending in "so".',
    spec: 'hook: the "Why does/why is…" question itself (max 70 chars). beats: 3 "because" steps that chain (each text starts the causal link, keyTerm = the 1-3 word idea, visual). takeaway: the "So…" conclusion. quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, physics: 3, chemistry: 3, earth: 3, biology: 2, economics: 3, psychology: 3 },
    skin: {
      hook: { fontFamily: 'Archivo Black', fontWeight: 400, fontSize: 156, uppercase: false, animIn: 'zoom-blur' },
      term: { fontFamily: 'Archivo Black', fontWeight: 400 },
      captions: { preset: 'Dark Pill', y: 440, maxWordsPerLine: 4 },
      filter: 'Teal', transition: 'zoom', music: ['ambient', 'chill'], voice: 'echo', cards: 'dark', scrim: 0.6, chain: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: question(l.hook), minDur: 3 },
      ...l.beats.slice(0, 3).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'BECAUSE' : 'WHICH MEANS' })),
      ...quizScenes(l, 'Got it?'), outro(l, 'So…'),
    ],
  },

  chat: {
    name: 'Chat', tag: 'DM thread',
    blurb: 'A student messages a tutor; the answer unfolds bubble by bubble, like a group chat.',
    spec: 'chat.contact: who the student is texting (e.g. "Tutor Ama"). chat.messages: 5-6 messages alternating student (first) and tutor, each 6-22 words, conversational, the tutor explaining the idea; the last message is the student summing it up. hook: the student\'s opening problem in one line. quiz required. Leave beats, items, myth, fact, cards and exam.question empty.',
    weights: { default: 2, 'computer-science': 3, business: 3, psychology: 2, language: 3, math: 2 },
    skin: {
      hook: { fontFamily: 'Inter', fontWeight: 800, fontSize: 140, uppercase: false, animIn: 'slide-up' },
      term: { fontFamily: 'Inter', fontWeight: 800 },
      captions: { preset: 'Minimal', y: 520, maxWordsPerLine: 6 },
      filter: 'Matte', transition: 'push', music: ['lofi', 'chill beat'], voice: 'coral', cards: 'dark', scrim: 0.7,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.chat.messages.map((m, i) => ({ id: `msg${i}`, kind: 'chat', index: i, spoken: sentence(m), contact: l.chat.contact, messages: l.chat.messages.slice(0, i + 1), captions: false, minDur: 2.4 })),
      ...quizScenes(l, 'Quick check.'), outro(l, 'In one line'),
    ],
  },

  // ---- Second wave: formats built on the hooks short video uses to keep people watching ----
  // (curiosity gaps, "wait for the last one", challenges you answer before the reveal, rankings
  // you want to argue with, first-person immersion, hot takes). The learning is the same; the
  // packaging is what keeps a tired student on the next swipe.

  levels: {
    name: '3 levels', tag: 'Kid → expert',
    blurb: 'The same idea explained three times: to a kid, to a student, to an expert. Viewers stay to see how far they can follow.',
    spec: 'beats: exactly 3, in order: LEVEL 1 (a kid: one everyday analogy, no jargon), LEVEL 2 (a student at their level: the proper terms), LEVEL 3 (an expert: the mechanism, edge case or formula). keyTerm = the idea at that level. hook: "Explain X to a 5-year-old, a student and a professor" style. quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, physics: 3, chemistry: 3, biology: 3, 'computer-science': 3, economics: 2, math: 2 },
    skin: {
      hook: { fontFamily: 'Montserrat', fontWeight: 900, fontSize: 150, uppercase: false, animIn: 'slide-up' },
      term: { fontFamily: 'Montserrat', fontWeight: 900 },
      captions: { preset: 'Karaoke', y: 430, maxWordsPerLine: 4 },
      filter: 'Warm', transition: 'push', music: ['lofi piano', 'chill beat'], voice: 'marin', cards: 'dark', scrim: 0.62,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 3 },
      ...l.beats.slice(0, 3).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: ['LEVEL 1 · KID', 'LEVEL 2 · STUDENT', 'LEVEL 3 · EXPERT'][i] })),
      ...quizScenes(l, 'Which level are you?'), outro(l, 'All three'),
    ],
  },

  spotmistake: {
    name: 'Spot the mistake', tag: 'Spot it',
    blurb: 'A worked answer with one deliberate error. The video holds while the viewer hunts for it, then the wrong step turns red and gets fixed.',
    spec: 'exam.question: the problem (max 120 chars). exam.steps: 3-4 worked steps, exactly one of them wrong in a way students really make (a sign error, a skipped unit conversion, a wrong formula); exam.answerIndex = the 0-based index of the wrong step. exam.mistake: why that step is wrong (max 90 chars). exam.tip: the corrected step (max 90 chars). exam.options: leave []. hook: "Can you spot the mistake?" style. Leave beats, items, myth, fact, cards, chat and quiz empty.',
    weights: { default: 1, math: 4, physics: 3, chemistry: 3, economics: 2, 'computer-science': 3, law: 1 },
    skin: {
      hook: { fontFamily: 'Oswald', fontWeight: 700, fontSize: 150, uppercase: true, animIn: 'shake' },
      term: { fontFamily: 'Oswald', fontWeight: 700 },
      captions: { preset: 'Clean', y: 540, maxWordsPerLine: 4 },
      filter: 'cool-clean', transition: 'fade', music: ['tension', 'calm piano'], voice: 'cedar', cards: 'paper', scrim: 0.75,
    },
    scenes: (l) => {
      const e = l.exam;
      return [
        { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
        { id: 'question', kind: 'stepsAll', spoken: `Here is a worked answer to: ${sentence(e.question)} One step is wrong. Which one?`, pauseAfter: 5, minDur: 7, exam: e, steps: e.steps },
        { id: 'reveal', kind: 'stepsWrong', spoken: `Step ${e.answerIndex + 1}. ${sentence(e.mistake)}`, minDur: 3.5, exam: e, steps: e.steps, wrong: e.answerIndex, captions: false },
        { id: 'fix', kind: 'callout', spoken: `The fix: ${sentence(e.tip)}`, label: 'THE FIX', text: e.tip, color: '#2bbf6a', captions: false, minDur: 3 },
        outro(l, 'Watch for it'),
      ];
    },
  },

  tierlist: {
    name: 'Tier list', tag: 'Tier list',
    blurb: 'Four or five things ranked S to C with one line of reasoning each. Rankings invite disagreement, and disagreement keeps people watching.',
    spec: 'items: 4-5 things from the unit to rank (title max 28 chars, tier one of S, A, B, C, text = one spoken sentence justifying the rank, visual query). Rank them by a criterion stated in the hook (most exam-relevant, most misunderstood, most important…). Put the S-tier item LAST so the video builds to it. quiz required. Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, history: 3, biology: 2, economics: 3, business: 3, law: 2, health: 2, space: 2, psychology: 3 },
    skin: {
      hook: { fontFamily: 'Bungee', fontWeight: 400, fontSize: 140, uppercase: true, animIn: 'bounce', color: '#ffd93d' },
      term: { fontFamily: 'Bungee', fontWeight: 400 },
      captions: { preset: 'Comic Pop', y: 480, maxWordsPerLine: 3 },
      filter: 'Vivid', transition: 'slide', music: ['upbeat', 'funky'], voice: 'nova', cards: 'dark', scrim: 0.65,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.items.map((it, i) => ({ id: `tier${i}`, kind: 'tier', index: i, spoken: `${it.tier || 'B'} tier: ${it.title}. ${sentence(it.text)}`, captions: true, items: l.items.slice(0, i + 1), item: it })),
      ...quizScenes(l, 'Agree?'), outro(l, 'The list'),
    ],
  },

  thisorthat: {
    name: 'This or that', tag: 'This or that',
    blurb: 'Four quick pairs that students mix up, each a "which one?" the viewer answers in their head before the answer lands.',
    spec: 'items: exactly 4 pairs, title = "Left|Right" (two things students confuse, max 28 chars total), text = one spoken sentence that says which is which and the one difference that matters (8-18 words), visual query. hook: "Do you know the difference?" style. quiz: one more pair as the check. Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 3, chemistry: 3, language: 4, law: 3, health: 3, 'computer-science': 2, economics: 2 },
    skin: {
      hook: { fontFamily: 'Archivo Black', fontWeight: 400, fontSize: 150, uppercase: false, animIn: 'zoom-blur' },
      term: { fontFamily: 'Archivo Black', fontWeight: 400 },
      captions: { preset: 'Dark Pill', y: 440, maxWordsPerLine: 4 },
      filter: 'Teal', transition: 'whip-pan', music: ['funky', 'chill beat'], voice: 'echo', cards: 'dark', scrim: 0.6,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.items.map((it, i) => ({ id: `pair${i}`, kind: 'beat', index: i, spoken: sentence(it.text), captions: true, kicker: 'THIS OR THAT',
        beat: { text: it.text, keyTerm: it.title.replace('|', ' vs '), visual: { kind: 'compare', title: it.title, items: [], query: it.visual, value: 0, unit: '', svg: '' } } })),
      ...quizScenes(l, 'Last one.'), outro(l, 'The difference'),
    ],
  },

  pov: {
    name: 'POV', tag: 'POV',
    blurb: 'First person: you are the electron, the red blood cell, the bill going through parliament. Immersion makes the process stick.',
    spec: 'hook: "POV: you are a …" (max 70 chars). beats: 3-4 steps of the process told in second person, present tense ("You squeeze through the capillary wall…"), keyTerm = where you are / what is happening (1-3 words), visual = footage or a diagram of that stage. quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 4, chemistry: 3, physics: 3, earth: 3, health: 3, 'computer-science': 2, law: 2, economics: 2 },
    skin: {
      hook: { fontFamily: 'Permanent Marker', fontWeight: 400, fontSize: 150, uppercase: false, animIn: 'write-on' },
      term: { fontFamily: 'Permanent Marker', fontWeight: 400 },
      captions: { preset: 'Handwritten', y: 440, maxWordsPerLine: 4 },
      filter: 'golden-hour', transition: 'zoom', music: ['ambient', 'cinematic'], voice: 'coral', cards: 'dark', scrim: 0.55,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 3 },
      ...l.beats.map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'YOU ARE HERE' : `STEP ${i + 1}` })),
      ...quizScenes(l, 'Still with me?'), outro(l, 'And that is'),
    ],
  },

  hottake: {
    name: 'Hot take', tag: 'Hot take',
    blurb: 'An opinion about the topic that sounds wrong, two reasons it is defensible, and a check. People watch to argue.',
    spec: 'myth: the hot take itself, phrased as an opinion that makes students stop ("Mitosis is the most overrated topic in biology"; max 70 chars). fact: the real point behind it (max 80 chars). beats: exactly 2 reasons that teach the actual content (text, keyTerm, visual). quiz: a question on the content, not the opinion. Leave items, cards, exam.question and chat empty.',
    weights: { default: 1, history: 3, economics: 3, psychology: 3, business: 3, law: 2, language: 2 },
    skin: {
      hook: { fontFamily: 'Anton', fontWeight: 400, fontSize: 170, uppercase: true, animIn: 'word-slam', outline: '#000000', outlineWidth: 6 },
      term: { fontFamily: 'Anton', fontWeight: 400, uppercase: true },
      captions: { preset: 'Boxed Red', y: 430, maxWordsPerLine: 3 },
      filter: 'punch', transition: 'glitch', music: ['dramatic', 'energetic'], voice: 'ash', cards: 'dark', scrim: 0.7, stampSfx: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.4 },
      { id: 'take', kind: 'stamp', spoken: `Hot take: ${sentence(l.myth)}`, label: 'HOT TAKE', text: l.myth, color: '#ff6b2c', minDur: 3.5 },
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'HEAR ME OUT' : 'AND' })),
      { id: 'point', kind: 'stamp', spoken: `The real point: ${sentence(l.fact)}`, label: 'THE POINT', text: l.fact, color: '#2bbf6a', minDur: 3.5 },
      ...quizScenes(l, 'Now the check.'), outro(l, 'Agree or not'),
    ],
  },

  countdown: {
    name: 'Countdown', tag: 'Top 3',
    blurb: 'Counts down to number one with "wait for it" energy: the thing most likely on the exam, the most common mistake, the fact nobody expects.',
    spec: 'items: exactly 3 ranked things, listed from number 3 down to number 1 (the best, most surprising or most examined one LAST). title max 28 chars, text = one spoken sentence of 10-18 words with a reason, visual query. hook: "The 3 things that will be on your exam" style. quiz required. Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, math: 3, physics: 2, chemistry: 2, biology: 2, history: 3, economics: 2, health: 3, space: 3 },
    skin: {
      hook: { fontFamily: 'Bebas Neue', fontWeight: 400, fontSize: 176, uppercase: true, animIn: 'slide-up' },
      term: { fontFamily: 'Bebas Neue', fontWeight: 400 },
      captions: { preset: 'Hormozi', y: 440, maxWordsPerLine: 3 },
      filter: 'Blockbuster', transition: 'zoom-blur', music: ['epic', 'energetic'], voice: 'onyx', cards: 'dark', scrim: 0.6, countdown: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.items.slice(0, 3).map((it, i) => ({ id: `item${i}`, kind: 'item', index: i, total: 3, number: 3 - i, spoken: `Number ${3 - i}: ${it.title}. ${sentence(it.text)}`, captions: true, item: it })),
      ...quizScenes(l, 'Did you get it?'), outro(l, 'Number one'),
    ],
  },

  speedrun: {
    name: 'Speedrun', tag: 'Speedrun',
    blurb: 'The whole unit in 30 seconds: six facts at full pace with a running timer. For revision night.',
    spec: 'items: exactly 6 facts that together cover the unit, in a logical order (title max 24 chars, text = one spoken sentence of at most 12 words, visual query). hook: "<Unit> in 30 seconds. Go." style. quiz required. Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 3, chemistry: 3, history: 3, law: 3, health: 2, language: 2 },
    skin: {
      hook: { fontFamily: 'Bungee', fontWeight: 400, fontSize: 150, uppercase: true, animIn: 'bounce', color: '#ffd93d' },
      term: { fontFamily: 'Bungee', fontWeight: 400 },
      captions: { preset: 'Comic Pop', y: 420, maxWordsPerLine: 3 },
      filter: 'Vivid', transition: 'whip-pan', music: ['energetic', 'upbeat'], voice: 'nova', cards: 'dark', scrim: 0.55, countdown: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.2 },
      ...l.items.slice(0, 6).map((it, i) => ({ id: `item${i}`, kind: 'item', index: i, total: Math.min(6, l.items.length), spoken: sentence(it.text), captions: true, item: it, minDur: 2.4 })),
      { id: 'recap', kind: 'recap', spoken: '', items: l.items.slice(0, 6).map((it) => it.title), minDur: 3.2, title: 'Done. 30 seconds.' },
      ...quizScenes(l, 'Prove it.'), outro(l, 'Speedrun'),
    ],
  },

  guess: {
    name: 'Guess first', tag: 'Guess first',
    blurb: 'The question comes first, before any teaching. The viewer commits to an answer, then the explanation lands on a mind that wants to know.',
    spec: 'exam.question: a surprising, concrete question about the unit with exactly 3 exam.options (max 28 chars) and exam.answerIndex; the wrong options must be what most people guess. beats: exactly 2 that explain the answer (text, keyTerm, visual). exam.steps: []. exam.mistake: "". exam.tip: the one-line takeaway. hook: a one-line setup ("Most students get this wrong"). Leave items, myth, fact, cards, chat and quiz empty.',
    weights: { default: 3, physics: 3, biology: 3, earth: 3, space: 3, health: 3, psychology: 3, history: 2, economics: 3 },
    skin: {
      hook: { fontFamily: 'Montserrat', fontWeight: 900, fontSize: 156, uppercase: false, animIn: 'pop' },
      term: { fontFamily: 'Montserrat', fontWeight: 900 },
      captions: { preset: 'Karaoke', y: 430, maxWordsPerLine: 4 },
      filter: 'Cinematic', transition: 'dissolve', music: ['suspense', 'ambient'], voice: 'sage', cards: 'dark', scrim: 0.62,
    },
    scenes: (l) => {
      const e = l.exam;
      return [
        { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.4 },
        { id: 'question', kind: 'question', spoken: `${question(e.question)} Lock in your answer.`, pauseAfter: 3, minDur: 4, exam: e, label: 'Guess first' },
        { id: 'answer', kind: 'reveal', spoken: `It's ${ABC[e.answerIndex]}: ${sentence(e.options[e.answerIndex])}`, minDur: 2.5, captions: false, exam: e },
        ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'BECAUSE' : 'AND' })),
        { id: 'outro', kind: 'outro', spoken: sentence(e.tip || l.takeaway), minDur: 3, label: 'Remember', text: e.tip || l.takeaway },
      ];
    },
  },

  wyr: {
    name: 'Would you rather', tag: 'Would you rather',
    blurb: 'A dilemma from the unit with two defensible sides; the viewer picks, then learns what actually decides it.',
    spec: 'quiz.question: a "Would you rather…" dilemma grounded in the unit (max 70 chars) with quiz.options = exactly 3 (the two sides, max 28 chars each, plus "Depends on the case"); quiz.answerIndex = the option the content supports; quiz.explanation = the deciding factor. beats: exactly 2 that teach what decides it (text, keyTerm, visual). hook: the dilemma in one line. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, economics: 4, business: 4, health: 3, law: 4, psychology: 3, earth: 2, 'computer-science': 2 },
    skin: {
      hook: { fontFamily: 'DM Serif Display', fontWeight: 400, fontSize: 156, uppercase: false, animIn: 'fade-in', animInDuration: 0.8 },
      term: { fontFamily: 'DM Serif Display', fontWeight: 400 },
      captions: { preset: 'Clean Subtitle', y: 460, maxWordsPerLine: 5 },
      filter: 'Matte', transition: 'push', music: ['chill', 'lofi'], voice: 'fable', cards: 'paper', scrim: 0.6,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 3 },
      ...quizScenes(l, 'Would you rather?'),
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'WHAT DECIDES IT' : 'AND' })),
      outro(l, 'So'),
    ],
  },

  // ---- Third wave: formats shaped by what the events show keeps people watching ----
  // Very short videos are rarely skipped, cards that fill in hold attention, a prediction
  // before footage makes people wait for it, analogies make hard ideas feel owned, and a list
  // of mistakes is the thing students screenshot.

  onething: {
    name: 'One thing', tag: '15 sec',
    blurb: 'One idea, one visual, fifteen seconds. The palate cleanser the feed drops between heavier videos.',
    spec: 'beats: exactly 1 (text = one memorable spoken sentence of at most 22 words, keyTerm, a teaching visual or striking footage). hook: a 3-6 word setup ("One thing about enzymes"). takeaway: a 5-8 word line. quiz required but tiny (max 50 chars, options max 16 chars). Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2 },
    skin: {
      hook: { fontFamily: 'Montserrat', fontWeight: 900, fontSize: 176, uppercase: false, animIn: 'pop' },
      term: { fontFamily: 'Montserrat', fontWeight: 900 },
      captions: { preset: 'Karaoke', y: 430, maxWordsPerLine: 4 },
      filter: null, transition: 'dissolve', music: ['lofi piano', 'chill'], voice: 'marin', cards: 'dark', scrim: 0.6,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2 },
      { id: 'beat0', kind: 'beat', index: 0, spoken: sentence(l.beats[0].text), captions: true, beat: l.beats[0], kicker: 'ONE THING' },
      ...quizScenes(l, 'Quick.'), outro(l, 'That is it'),
    ],
  },

  cheatsheet: {
    name: 'Cheat sheet', tag: 'Cheat sheet',
    blurb: 'A revision card that fills in line by line as the narrator says each one. The thing students screenshot before an exam.',
    spec: 'items: 4-6 lines of a cheat sheet for the unit (title = the term or formula, max 24 chars; text = one spoken sentence of 8-16 words saying what it is or when to use it; visual query). Ordered as they would appear on a revision card. hook: "<Unit> on one card" style. quiz required. Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, math: 3, physics: 3, chemistry: 3, biology: 3, law: 3, economics: 2, 'computer-science': 3 },
    skin: {
      hook: { fontFamily: 'Oswald', fontWeight: 700, fontSize: 150, uppercase: true, animIn: 'slide-up' },
      term: { fontFamily: 'Oswald', fontWeight: 700 },
      captions: { preset: 'Clean', y: 660, maxWordsPerLine: 4 },
      filter: 'Fade', transition: 'fade', music: ['calm piano', 'lofi piano'], voice: 'cedar', cards: 'paper', scrim: 0.7,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.4 },
      ...l.items.slice(0, 6).map((it, i) => ({ id: `line${i}`, kind: 'sheet', index: i, spoken: `${it.title}. ${sentence(it.text)}`, captions: true, items: l.items.slice(0, 6), item: it })),
      ...quizScenes(l, 'Cover the card.'), outro(l, 'Screenshot this'),
    ],
  },

  predict: {
    name: 'Predict', tag: 'What happens?',
    blurb: 'Footage of something about to happen, a "what happens next?" with three options, a hold, then the reveal and why. People wait for the payoff.',
    spec: 'exam.question: "What happens next?" about a concrete physical or real-world situation in the unit (max 100 chars) with exactly 3 exam.options (max 24 chars) and exam.answerIndex. ambient: the footage of that situation (a concrete, filmable query). beats: exactly 2 explaining why (text, keyTerm, visual). exam.steps: []. exam.mistake: "". exam.tip: the principle in one line. hook: a 4-8 word setup ("Watch the glass"). Leave items, myth, fact, cards, chat and quiz empty.',
    weights: { default: 1, physics: 4, chemistry: 4, biology: 3, earth: 4, space: 2, psychology: 2, economics: 2 },
    skin: {
      hook: { fontFamily: 'Archivo Black', fontWeight: 400, fontSize: 156, uppercase: false, animIn: 'zoom-blur' },
      term: { fontFamily: 'Archivo Black', fontWeight: 400 },
      captions: { preset: 'Dark Pill', y: 440, maxWordsPerLine: 4 },
      filter: 'Cinematic', transition: 'zoom', music: ['suspense', 'tension'], voice: 'echo', cards: 'dark', scrim: 0.4,
    },
    scenes: (l) => {
      const e = l.exam;
      return [
        { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.4 },
        { id: 'question', kind: 'question', spoken: `${question(e.question)} Make your call.`, pauseAfter: 3, minDur: 4, exam: e, label: 'What happens next?' },
        { id: 'answer', kind: 'reveal', spoken: `${ABC[e.answerIndex]}: ${sentence(e.options[e.answerIndex])}`, minDur: 2.5, captions: false, exam: e },
        ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'BECAUSE' : 'WHICH MEANS' })),
        { id: 'outro', kind: 'outro', spoken: sentence(e.tip || l.takeaway), minDur: 3, label: 'The principle', text: e.tip || l.takeaway },
      ];
    },
  },

  analogy: {
    name: 'Analogy', tag: 'It is like…',
    blurb: '"X is like Y": one everyday comparison carried through three beats, then where it breaks. Hard ideas feel owned.',
    spec: 'hook: "<Concept> is like <everyday thing>" (max 70 chars). beats: exactly 3: (1) the analogy set up with the everyday thing, (2) the mapping (what in the analogy stands for what in the concept; visual = compare with title "Analogy|Real thing"), (3) where the analogy breaks and the real detail that matters. quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, physics: 3, chemistry: 3, biology: 3, 'computer-science': 4, economics: 3, psychology: 2 },
    skin: {
      hook: { fontFamily: 'DM Serif Display', fontWeight: 400, fontSize: 156, uppercase: false, animIn: 'fade-in', animInDuration: 0.8 },
      term: { fontFamily: 'DM Serif Display', fontWeight: 400 },
      captions: { preset: 'Clean Subtitle', y: 460, maxWordsPerLine: 5 },
      filter: 'Warm', transition: 'push', music: ['acoustic guitar loop', 'chill'], voice: 'fable', cards: 'paper', scrim: 0.6,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 3 },
      ...l.beats.slice(0, 3).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: ['IMAGINE', 'SO', 'BUT'][i] })),
      ...quizScenes(l, 'Got it?'), outro(l, 'Remember it as'),
    ],
  },

  mistakes: {
    name: 'Mistakes', tag: 'Don\'t do this',
    blurb: 'Three mistakes students make on this unit, each stamped ✗ then fixed. Loss aversion: nobody wants to be the one.',
    spec: 'items: exactly 3 mistakes (title = the mistake in 2-5 words, max 28 chars; text = one spoken sentence: what goes wrong and the fix, 12-20 words; visual query). Order them from common to costly. hook: "3 mistakes that cost marks in <unit>" style. quiz: a question where one option is one of the mistakes. Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, math: 4, physics: 3, chemistry: 3, 'computer-science': 3, law: 3, economics: 2, language: 3 },
    skin: {
      hook: { fontFamily: 'Anton', fontWeight: 400, fontSize: 170, uppercase: true, animIn: 'word-slam', outline: '#000000', outlineWidth: 6 },
      term: { fontFamily: 'Anton', fontWeight: 400, uppercase: true },
      captions: { preset: 'Boxed Red', y: 430, maxWordsPerLine: 3 },
      filter: 'Moody', transition: 'glitch', music: ['tension', 'dramatic'], voice: 'ash', cards: 'dark', scrim: 0.7, stampSfx: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.4 },
      ...l.items.slice(0, 3).map((it, i) => ({ id: `mistake${i}`, kind: 'stamp', spoken: `Mistake ${i + 1}: ${it.title}. ${sentence(it.text)}`, label: `✗ ${i + 1}`, text: it.title, color: '#e5484d', minDur: 4, captions: true })),
      ...quizScenes(l, 'Which one is the trap?'), outro(l, 'Not you'),
    ],
  },

  history: {
    name: 'Timeline', tag: 'Timeline',
    blurb: 'Four or five dated moments that build a timeline card as the narrator moves along it; the last date is the twist.',
    spec: 'items: 4-5 dated moments in time order (title = "YEAR|what happened", max 28 chars; text = one spoken sentence of 10-18 words; visual query for footage or a photo of the real thing). The last one is the surprising or most consequential. hook: "How we got from X to Y" style. quiz required. Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 1, history: 5, space: 3, biology: 2, earth: 2, economics: 3, law: 3, 'computer-science': 2 },
    skin: {
      hook: { fontFamily: 'Cinzel', fontWeight: 700, fontSize: 140, uppercase: true, animIn: 'fade-in', animInDuration: 1 },
      term: { fontFamily: 'Cinzel', fontWeight: 700, uppercase: true, letterSpacing: 6 },
      captions: { preset: 'Clean Subtitle', y: 500, maxWordsPerLine: 6 },
      filter: 'warm-film', transition: 'dissolve', music: ['cinematic', 'orchestral'], voice: 'sage', cards: 'dark', scrim: 0.5, letterbox: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 3 },
      ...l.items.slice(0, 5).map((it, i) => ({ id: `t${i}`, kind: 'beat', index: i, spoken: sentence(it.text), captions: true, chapter: i + 1,
        beat: { text: it.text, keyTerm: it.title.split('|')[0].trim(), visual: { kind: 'timeline', title: '', items: l.items.slice(0, i + 1).map((x) => x.title), query: it.visual, value: 0, unit: '', svg: '' } } })),
      ...quizScenes(l, 'One date.'), outro(l, 'Why it matters'),
    ],
  },

  challenge: {
    name: 'Challenge', tag: '10 seconds',
    blurb: 'A problem you can do in your head, a ten-second countdown, the answer, the trick. Competitive and fast.',
    spec: 'exam.question: a problem solvable mentally in ten seconds (max 100 chars) with exactly 3 exam.options (max 20 chars) and exam.answerIndex. exam.steps: exactly 2 short worked steps. exam.mistake: "". exam.tip: the mental trick in one line. hook: "Ten seconds. Go." style. Leave beats, items, myth, fact, cards, chat and quiz empty.',
    weights: { default: 1, math: 5, physics: 3, chemistry: 3, 'computer-science': 3, economics: 2, language: 3 },
    skin: {
      hook: { fontFamily: 'Bebas Neue', fontWeight: 400, fontSize: 180, uppercase: true, animIn: 'bounce' },
      term: { fontFamily: 'Bebas Neue', fontWeight: 400 },
      captions: { preset: 'Hormozi', y: 460, maxWordsPerLine: 3 },
      filter: 'punch', transition: 'flash', music: ['energetic', 'upbeat'], voice: 'onyx', cards: 'paper', scrim: 0.65, countdown: true,
    },
    scenes: (l) => {
      const e = l.exam;
      return [
        { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2 },
        { id: 'question', kind: 'question', spoken: `${question(e.question)} Ten seconds.`, pauseAfter: 10, minDur: 12, exam: e, label: '10 seconds' },
        ...e.steps.slice(0, 2).map((s, i) => ({ id: `step${i}`, kind: 'steps', index: i, spoken: sentence(s), captions: true, steps: e.steps.slice(0, 2), answer: e })),
        { id: 'outro', kind: 'outro', spoken: `The trick: ${sentence(e.tip)}`, minDur: 3, label: 'The trick', text: e.tip },
      ];
    },
  },

  // ---- Fourth wave: formats for tired brains and curious ones ----
  // Explain-like-I'm-five jumps, mnemonics, "where you'll meet this", counterfactuals, one wow
  // fact, before/after, true-or-false. Several of these double as "breathers": the light, fun,
  // still-accurate videos the feed drops in when the events say a student is about to leave
  // (feed/breathers.js).

  eli5: {
    name: 'Like I am five', tag: 'ELI5',
    blurb: 'The idea explained to a five-year-old, then the real version at the student\'s level. The jump between the two is the lesson.',
    spec: 'beats: exactly 2: (1) the five-year-old version: one everyday picture, no jargon, playful (text 12-22 words, keyTerm = the picture, visual = footage or photo of it); (2) the real version at the student\'s level with the proper terms (keyTerm = the term, a teaching visual). hook: "<Concept>, like you are five" style (max 60 chars). quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, physics: 3, chemistry: 3, biology: 3, economics: 3, 'computer-science': 3, math: 2, psychology: 2 },
    skin: {
      hook: { fontFamily: 'Permanent Marker', fontWeight: 400, fontSize: 156, uppercase: false, animIn: 'bounce' },
      term: { fontFamily: 'Permanent Marker', fontWeight: 400 },
      captions: { preset: 'Comic Pop', y: 440, maxWordsPerLine: 4 },
      filter: 'Warm', transition: 'push', music: ['playful', 'ukulele'], voice: 'coral', cards: 'paper', scrim: 0.6,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'LIKE YOU ARE FIVE' : 'NOW FOR REAL' })),
      ...quizScenes(l, 'Got both?'), outro(l, 'Both are true'),
    ],
  },

  mnemonic: {
    name: 'Mnemonic', tag: 'Remember it',
    blurb: 'A memory hook: the words of a mnemonic fill a card one by one, each unlocking the real term. The thing students screenshot before an exam.',
    spec: 'fact: the mnemonic phrase itself (max 70 chars, e.g. "King Philip Came Over For Good Soup"). items: 3-7 in order, title = "Word|Term" (the mnemonic word and the real term it stands for, max 28 chars together), text = one spoken sentence linking them (8-16 words), visual query. hook: "Never forget <thing> again" style. quiz required. Leave beats, myth, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 4, chemistry: 3, health: 4, history: 2, language: 3, law: 2, math: 2, earth: 2, space: 3 },
    skin: {
      hook: { fontFamily: 'Oswald', fontWeight: 700, fontSize: 150, uppercase: true, animIn: 'slide-up' },
      term: { fontFamily: 'Oswald', fontWeight: 700 },
      captions: { preset: 'Handwritten', y: 660, maxWordsPerLine: 4 },
      filter: 'Fade', transition: 'fade', music: ['lofi piano', 'calm piano'], voice: 'cedar', cards: 'paper', scrim: 0.7,
    },
    scenes: (l) => {
      const items = l.items.slice(0, 7).map((it) => ({ ...it, title: it.title.replace('|', ' → ') }));
      return [
        { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
        { id: 'phrase', kind: 'stamp', spoken: `Say it with me: ${sentence(l.fact)}`, label: 'REMEMBER', text: l.fact, color: '#ffd93d', minDur: 3.5 },
        ...items.map((it, i) => ({ id: `line${i}`, kind: 'sheet', index: i, spoken: `${it.title.split(' → ')[0]}, for ${it.title.split(' → ')[1] || it.title}. ${sentence(it.text)}`, captions: true, items, item: it, title: 'Remember it' })),
        ...quizScenes(l, 'Cover the card.'), outro(l, 'Say it back'),
      ];
    },
  },

  realworld: {
    name: 'In real life', tag: 'Real life',
    blurb: 'Three places the student will meet this idea outside the classroom, with footage of each. "Why am I learning this?", answered.',
    spec: 'items: exactly 3 real places or moments where the unit\'s idea shows up (title = the place or moment, max 28 chars; text = one spoken sentence of 10-18 words saying what the idea does there; visual = a query for that real scene). Order from everyday to surprising. hook: "You will meet this on the way home" style. quiz: which situation the idea applies to. Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, physics: 3, chemistry: 3, biology: 2, economics: 4, math: 3, 'computer-science': 3, health: 3, law: 3, business: 3, earth: 3, psychology: 3 },
    skin: {
      hook: { fontFamily: 'Montserrat', fontWeight: 900, fontSize: 150, uppercase: false, animIn: 'slide-up' },
      term: { fontFamily: 'Montserrat', fontWeight: 900 },
      captions: { preset: 'Karaoke', y: 430, maxWordsPerLine: 4 },
      filter: 'golden-hour', transition: 'dissolve', music: ['acoustic guitar loop', 'chill'], voice: 'marin', cards: 'dark', scrim: 0.5,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.items.slice(0, 3).map((it, i) => ({ id: `item${i}`, kind: 'item', index: i, total: Math.min(3, l.items.length), spoken: `${it.title}. ${sentence(it.text)}`, captions: true, item: it })),
      ...quizScenes(l, 'Spot it?'), outro(l, 'Look for it'),
    ],
  },

  whatif: {
    name: 'What if', tag: 'What if…',
    blurb: 'A counterfactual: what if this thing did not exist, or went the other way? Three consequences in a chain that teach what it really does.',
    spec: 'hook: the "What if …?" question itself (max 70 chars). beats: exactly 3 consequences in a chain (text 10-20 words, keyTerm, visual), the last the most striking. takeaway: what the idea actually does, in one line. quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, history: 4, economics: 3, physics: 3, biology: 3, earth: 3, space: 3, law: 3, psychology: 2 },
    skin: {
      hook: { fontFamily: 'DM Serif Display', fontWeight: 400, fontSize: 156, uppercase: false, animIn: 'fade-in', animInDuration: 0.9 },
      term: { fontFamily: 'DM Serif Display', fontWeight: 400 },
      captions: { preset: 'Clean Subtitle', y: 580, maxWordsPerLine: 5 },
      filter: 'Cinematic', transition: 'dissolve', music: ['suspense', 'ambient'], voice: 'fable', cards: 'dark', scrim: 0.55, letterbox: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: question(l.hook), minDur: 3 },
      ...l.beats.slice(0, 3).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: ['THEN', 'AND THEN', 'WHICH IS WHY'][i] })),
      ...quizScenes(l, 'Back to reality.'), outro(l, 'So, in reality'),
    ],
  },

  wow: {
    name: 'Wait, what?', tag: 'Wait, what?',
    blurb: 'One astonishing, true fact next door to the unit, stamped WAIT, WHAT?, then two beats on why it is true. Pure delight, still accurate.',
    spec: 'fact: the astonishing true fact in one line (max 80 chars; a real, well-established fact, never invented or exaggerated). hook: a 4-8 word setup ("Your bones are wetter than you think"). beats: exactly 2 explaining why it is true (text, keyTerm, visual). quiz: easy and playful (question max 60 chars, options max 20 chars). Leave items, myth, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 3, space: 4, earth: 3, physics: 3, chemistry: 3, history: 3, health: 3, psychology: 3 },
    skin: {
      hook: { fontFamily: 'Bungee', fontWeight: 400, fontSize: 150, uppercase: true, animIn: 'bounce', color: '#ffd93d' },
      term: { fontFamily: 'Bungee', fontWeight: 400 },
      captions: { preset: 'Comic Pop', y: 420, maxWordsPerLine: 3 },
      filter: 'Vivid', transition: 'zoom', music: ['quirky', 'upbeat'], voice: 'nova', cards: 'dark', scrim: 0.55, stampSfx: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.4 },
      { id: 'fact', kind: 'stamp', spoken: `Wait, what? ${sentence(l.fact)}`, label: 'WAIT, WHAT?', text: l.fact, color: '#ffd93d', minDur: 3.5 },
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'HERE IS WHY' : 'AND' })),
      ...quizScenes(l, 'Quick one.'), outro(l, 'Tell someone'),
    ],
  },

  beforeafter: {
    name: 'Before and after', tag: 'Before / after',
    blurb: 'How things were before the idea, then after it. A compare card makes the change visible.',
    spec: 'beats: exactly 2: (1) BEFORE: how things were, or how the problem looked, without the idea (keyTerm = the old way or the problem in 1-3 words, e.g. "Aristotle\'s physics"; visual = compare with title "Before|After" and 3 rows "before|after"); (2) AFTER: what the idea changed and why (keyTerm = the idea, a teaching visual or footage). hook: "Before <idea>, …" (max 70 chars). quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, history: 4, 'computer-science': 3, economics: 3, health: 3, biology: 2, physics: 2, chemistry: 2, business: 3, law: 3 },
    skin: {
      hook: { fontFamily: 'Archivo Black', fontWeight: 400, fontSize: 150, uppercase: false, animIn: 'zoom-blur' },
      term: { fontFamily: 'Archivo Black', fontWeight: 400 },
      captions: { preset: 'Dark Pill', y: 600, maxWordsPerLine: 4 },
      filter: 'Teal', transition: 'whip-pan', music: ['chill beat', 'funky'], voice: 'echo', cards: 'dark', scrim: 0.6,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.8 },
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'BEFORE' : 'AFTER' })),
      ...quizScenes(l, 'Which side?'), outro(l, 'The change'),
    ],
  },

  truefalse: {
    name: 'True or false', tag: 'True / false',
    blurb: 'Four statements, each held for a beat while the viewer decides, then answered TRUE or FALSE with the reason. Fast and a little competitive.',
    spec: 'cards: exactly 4 { q: a statement about the unit a student might believe either way (max 70 chars), a: "True: <reason>" or "False: <reason>" (max 60 chars) }; mix true and false, at least one of each, the spiciest last. hook: "True or false: <the spiciest one>" style. takeaway: one line. Leave beats, items, myth, fact, exam.question, chat and quiz empty.',
    weights: { default: 2, biology: 3, health: 4, history: 3, psychology: 3, earth: 3, law: 3, economics: 2, chemistry: 2 },
    skin: {
      hook: { fontFamily: 'Anton', fontWeight: 400, fontSize: 170, uppercase: true, animIn: 'word-slam', outline: '#000000', outlineWidth: 6 },
      term: { fontFamily: 'Anton', fontWeight: 400, uppercase: true },
      captions: { preset: 'Boxed Red', y: 430, maxWordsPerLine: 3 },
      filter: 'punch', transition: 'glitch', music: ['energetic', 'dramatic'], voice: 'ash', cards: 'dark', scrim: 0.65, stampSfx: true, countdown: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.4 },
      ...l.cards.slice(0, 4).flatMap((c, i) => [
        { id: `q${i}`, kind: 'flashQ', index: i, total: Math.min(4, l.cards.length), spoken: `True or false. ${sentence(c.q)}`, pauseAfter: 2.5, minDur: 3.4, card: { ...c, label: 'True or false?', hint: 'decide…' } },
        { id: `a${i}`, kind: 'flashA', index: i, total: Math.min(4, l.cards.length), spoken: sentence(c.a), minDur: 2.2, card: c },
      ]),
      { id: 'outro', kind: 'outro', spoken: `How many did you get? ${sentence(l.takeaway)}`, minDur: 3, label: 'Score yourself' },
    ],
  },
  // ---- Third wave: built from the same scenes, for the reasons people keep watching and remember:
  // a mystery to solve (curiosity), saying it back (the generation effect), numbers you can feel,
  // a change of scale, an object that talks, two sides of an argument, a link to another subject,
  // and a skill you can use today.

  detective: {
    name: 'Case file', tag: 'Case file',
    blurb: 'A mystery in one line, three clues that each teach something, then the case is SOLVED. The viewer tries to crack it first.',
    spec: 'hook: the mystery as a question (max 80 chars, e.g. "Why do onions make you cry?"). beats: exactly 3 clues in order, each one spoken sentence that teaches one fact the answer depends on, keyTerm = the clue in 1-3 words, a teaching visual where it helps. fact: the solution, max 90 chars, that follows from the clues. quiz required (apply the solution to a new case). Leave items, myth, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 3, chemistry: 3, physics: 3, health: 3, earth: 3, history: 2, psychology: 3 },
    skin: {
      hook: { fontFamily: 'Oswald', fontWeight: 700, fontSize: 150, uppercase: true, animIn: 'slide-up' },
      term: { fontFamily: 'Oswald', fontWeight: 700, uppercase: true },
      captions: { preset: 'Dark Pill', y: 430, maxWordsPerLine: 4 },
      filter: 'Moody', transition: 'zoom', music: ['suspense', 'tension'], voice: 'onyx', cards: 'dark', scrim: 0.68, stampSfx: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: `The case: ${question(l.hook)}`, minDur: 3 },
      ...l.beats.slice(0, 3).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: `CLUE ${i + 1}` })),
      { id: 'solved', kind: 'stamp', spoken: `Case solved: ${sentence(l.fact)}`, label: 'SOLVED', text: l.fact, color: '#2bbf6a', minDur: 3.5 },
      ...quizScenes(l, 'New case.'), outro(l, 'Case notes'),
    ],
  },

  teachback: {
    name: 'Explain it back', tag: 'Say it back',
    blurb: 'Two short beats teach the idea, then the screen asks the viewer to say it in one sentence, out loud, before the model answer appears.',
    spec: 'beats: exactly 2, each one spoken sentence that teaches the idea (keyTerm, teaching visual). fact: the model one-sentence explanation a student should be able to say, max 90 chars, in plain words. hook: a promise ("In 40 seconds you will be able to explain X"). quiz required. Leave items, myth, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 3, physics: 3, chemistry: 3, economics: 3, 'computer-science': 2, psychology: 2, math: 2 },
    skin: {
      hook: { fontFamily: 'Montserrat', fontWeight: 900, fontSize: 150, uppercase: false, animIn: 'slide-up' },
      term: { fontFamily: 'Montserrat', fontWeight: 900 },
      captions: { preset: 'Clean', y: 470, maxWordsPerLine: 4 },
      filter: 'cool-clean', transition: 'fade', music: ['calm piano', 'soft piano'], voice: 'cedar', cards: 'paper', scrim: 0.7,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 3 },
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'LEARN IT' : 'AND' })),
      // The label is deep orange so it reads on paper and dark cards; stamp labels stay short (set at 150 px).
      { id: 'yourturn', kind: 'callout', spoken: 'Your turn. Say it in one sentence, out loud, before the answer appears.', label: 'YOUR TURN', text: 'Say it in one sentence, out loud.', color: '#c2410c', captions: false, pauseAfter: 5, minDur: 3 },
      { id: 'model', kind: 'stamp', spoken: `Here's one way: ${sentence(l.fact)}`, label: 'LIKE THIS', text: l.fact, color: '#2bbf6a', minDur: 3.5 },
      ...quizScenes(l, 'Now check it.'), outro(l, 'You can explain it'),
    ],
  },

  numbers: {
    name: 'By the numbers', tag: 'By the numbers',
    blurb: 'Three or four real numbers that make the idea feel huge or tiny, each on a big stat or chart, and what each one means.',
    spec: 'beats: 3-4, each one spoken sentence explaining what a real, well-established number means; visual kind "stat" (value, unit, title = what it measures) or "bars" (2-5 "label|number" rows), never invented figures, round where unsure; keyTerm = what the number is about. hook: the most surprising number as a question. quiz required (which number, or what it means). Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 1, space: 4, earth: 4, economics: 4, biology: 3, physics: 3, health: 3, history: 2, business: 3 },
    skin: {
      hook: { fontFamily: 'Bebas Neue', fontWeight: 400, fontSize: 190, uppercase: true, animIn: 'word-slam' },
      term: { fontFamily: 'Bebas Neue', fontWeight: 400, uppercase: true },
      captions: { preset: 'Hormozi', y: 440, maxWordsPerLine: 3 },
      filter: 'Blockbuster', transition: 'zoom-blur', music: ['epic', 'energetic'], voice: 'onyx', cards: 'dark', scrim: 0.62,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.8 },
      ...l.beats.slice(0, 4).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: `NUMBER ${i + 1}` })),
      ...quizScenes(l, 'Which number was it?'), outro(l, 'The number to remember'),
    ],
  },

  zoom: {
    name: 'Zoom', tag: 'Zoom in',
    blurb: 'The same idea seen at three or four scales, zooming in (or out) at each step: from what you can see to what makes it work.',
    spec: 'beats: 3-4 in order of scale (e.g. a whole leaf, a cell, a chloroplast, a molecule; or a town, a country, a planet), each one spoken sentence about what happens at that scale; keyTerm = the scale ("A cell", "×1,000"); visual: photo or footage of that scale, or a diagram. hook: "Zoom in on X" style. quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 1, biology: 4, chemistry: 3, physics: 3, space: 4, earth: 3, 'computer-science': 2 },
    skin: {
      hook: { fontFamily: 'Montserrat', fontWeight: 900, fontSize: 160, uppercase: true, animIn: 'pop' },
      term: { fontFamily: 'Montserrat', fontWeight: 900, uppercase: true },
      captions: { preset: 'Karaoke', y: 430, maxWordsPerLine: 4 },
      filter: 'Teal', transition: 'zoom', music: ['ambient', 'cinematic'], voice: 'echo', cards: 'dark', scrim: 0.55,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.8 },
      ...l.beats.slice(0, 4).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'START HERE' : `ZOOM ${i}` })),
      ...quizScenes(l, 'Zoom out. Quick check.'), outro(l, 'At every scale'),
    ],
  },

  interview: {
    name: 'Interview', tag: 'Interview',
    blurb: 'The student interviews the thing itself (a mitochondrion, a volcano, an atom, the Moon), which answers in the first person, bubble by bubble.',
    spec: 'chat.contact: the THING being interviewed, never a real person living or dead (e.g. "A mitochondrion", "Mount Kilimanjaro", "Carbon"). chat.messages: 5-6 messages alternating the student (first, a question) and the thing (answering in the first person, accurate, a little funny), each 6-22 words; the last message is the student summing it up. hook: the first question in one line. quiz required. Leave beats, items, myth, fact, cards and exam.question empty.',
    weights: { default: 1, biology: 3, chemistry: 3, earth: 3, space: 3, physics: 2, 'computer-science': 2 },
    skin: {
      hook: { fontFamily: 'Inter', fontWeight: 800, fontSize: 140, uppercase: false, animIn: 'slide-up' },
      term: { fontFamily: 'Inter', fontWeight: 800 },
      captions: { preset: 'Minimal', y: 520, maxWordsPerLine: 6 },
      filter: 'Warm', transition: 'push', music: ['lofi', 'chill beat'], voice: 'fable', cards: 'dark', scrim: 0.7,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.chat.messages.map((m, i) => ({ id: `msg${i}`, kind: 'chat', index: i, spoken: sentence(m), contact: l.chat.contact, messages: l.chat.messages.slice(0, i + 1), captions: false, minDur: 2.4 })),
      ...quizScenes(l, 'Were you listening?'), outro(l, 'In one line'),
    ],
  },

  debate: {
    name: 'Debate', tag: 'Debate',
    blurb: 'A real question people disagree on, the best point FOR, the best point AGAINST, then the VERDICT from the evidence.',
    spec: 'hook: the question, max 80 chars, one where reasonable people or textbooks disagree (never politics, religion or anything a school would not teach). beats: exactly 4 alternating FOR, AGAINST, FOR, AGAINST, each one spoken sentence with a real argument and a teaching visual where it helps; keyTerm = the argument in 1-3 words. fact: the verdict from the evidence, or "it depends on X", max 90 chars. quiz required (which argument is strongest, or what the evidence says). Leave items, myth, cards, exam.question and chat empty.',
    weights: { default: 1, economics: 4, history: 3, psychology: 3, business: 3, law: 4, health: 2, earth: 2 },
    skin: {
      hook: { fontFamily: 'DM Serif Display', fontWeight: 400, fontSize: 150, uppercase: false, animIn: 'fade-in' },
      term: { fontFamily: 'Archivo Black', fontWeight: 400, uppercase: true },
      captions: { preset: 'Clean Subtitle', y: 480, maxWordsPerLine: 5 },
      filter: 'Matte', transition: 'push', music: ['dramatic', 'tension'], voice: 'sage', cards: 'dark', scrim: 0.66, stampSfx: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: question(l.hook), minDur: 3 },
      ...l.beats.slice(0, 4).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i % 2 === 0 ? 'FOR' : 'AGAINST' })),
      { id: 'verdict', kind: 'stamp', spoken: `The verdict: ${sentence(l.fact)}`, label: 'VERDICT', text: l.fact, color: '#5fb0ff', minDur: 3.5 },
      ...quizScenes(l, 'Your call.'), outro(l, 'The evidence says'),
    ],
  },

  connect: {
    name: 'It connects', tag: 'Connections',
    blurb: 'The idea in this subject, the same idea hiding in a completely different subject, and the link that makes both easier to remember.',
    spec: 'beats: exactly 3: HERE (the idea in this unit), ALSO HERE (the same idea in another subject or everyday life, named), THE LINK (what they share); each one spoken sentence with keyTerm and a visual (compare cards suit THE LINK). hook: "What do X and Y have in common?" style. quiz required. Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, math: 3, physics: 3, biology: 2, chemistry: 2, economics: 3, 'computer-science': 3, psychology: 2 },
    skin: {
      hook: { fontFamily: 'Archivo Black', fontWeight: 400, fontSize: 150, uppercase: true, animIn: 'pop' },
      term: { fontFamily: 'Archivo Black', fontWeight: 400, uppercase: true },
      captions: { preset: 'Dark Pill', y: 430, maxWordsPerLine: 4 },
      filter: 'Teal', transition: 'whip-pan', music: ['upbeat', 'funky'], voice: 'echo', cards: 'dark', scrim: 0.6,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: question(l.hook), minDur: 2.8 },
      ...l.beats.slice(0, 3).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: ['HERE', 'ALSO HERE', 'THE LINK'][i] })),
      ...quizScenes(l, 'Connect it.'), outro(l, 'The link'),
    ],
  },

  howto: {
    name: 'How to', tag: 'How to',
    blurb: 'A skill in 3-5 numbered steps the viewer can use today (solve, draw, label, calculate, revise), with footage of each step and a recap.',
    spec: 'items: 3-5 steps in order (title = "Step N: verb + object", max 28 chars; text = one spoken sentence of 8-16 words saying exactly what to do; visual = stock footage query of that action). hook: "How to X in N steps" style. quiz required (what comes next, or which step was skipped). Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 1, math: 4, chemistry: 3, physics: 3, 'computer-science': 4, language: 3, business: 3, health: 2 },
    skin: {
      hook: { fontFamily: 'Oswald', fontWeight: 700, fontSize: 150, uppercase: true, animIn: 'slide-up' },
      term: { fontFamily: 'Oswald', fontWeight: 700 },
      captions: { preset: 'Clean', y: 470, maxWordsPerLine: 4 },
      filter: 'cool-clean', transition: 'slide', music: ['upbeat', 'lofi'], voice: 'marin', cards: 'paper', scrim: 0.6, countdown: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.items.map((it, i) => ({ id: `item${i}`, kind: 'item', index: i, total: l.items.length, spoken: sentence(it.text), captions: true, item: it })),
      { id: 'recap', kind: 'recap', spoken: '', items: l.items.map((it) => it.title), minDur: 3.4 },
      ...quizScenes(l, 'Try it.'), outro(l, 'Remember the steps'),
    ],
  },

  // ---- Fifth wave: the shapes students already scroll past every day (red flags, starter packs,
  // plot twists, "if it were a person"), plus two exam ones: what the marker is looking for, and
  // the textbook sentence put into plain words.

  redflags: {
    name: 'Red flags', tag: 'Red flags',
    blurb: 'Three red flags that show an answer or an idea has gone wrong, each stamped 🚩, then the one green flag to look for.',
    spec: 'items: exactly 3 red flags (title = the warning sign in 2-5 words, max 28 chars; text = one spoken sentence of 12-20 words: why it is a sign something is wrong; visual query). fact: the green flag, what a correct answer shows instead, max 90 chars. hook: "3 red flags in <topic>" style. quiz required (spot the red flag in a new example). Leave beats, myth, cards, exam.question and chat empty.',
    weights: { default: 2, math: 3, chemistry: 3, physics: 3, biology: 2, economics: 3, language: 3, health: 3, 'computer-science': 3 },
    skin: {
      hook: { fontFamily: 'Anton', fontWeight: 400, fontSize: 170, uppercase: true, animIn: 'word-slam', outline: '#000000', outlineWidth: 6 },
      term: { fontFamily: 'Anton', fontWeight: 400, uppercase: true },
      captions: { preset: 'Boxed Red', y: 430, maxWordsPerLine: 3 },
      filter: 'punch', transition: 'glitch', music: ['tension', 'energetic'], voice: 'ash', cards: 'dark', scrim: 0.7, stampSfx: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.4 },
      ...l.items.slice(0, 3).map((it, i) => ({ id: `flag${i}`, kind: 'stamp', spoken: `Red flag ${i + 1}: ${it.title}. ${sentence(it.text)}`, label: `RED FLAG ${i + 1}`, text: it.title, color: '#e5484d', minDur: 4, captions: true })),
      { id: 'green', kind: 'stamp', spoken: `The green flag: ${sentence(l.fact)}`, label: 'GREEN FLAG', text: l.fact, color: '#2bbf6a', minDur: 3.5 },
      ...quizScenes(l, 'Spot the red flag.'), outro(l, 'Look for the green flag'),
    ],
  },

  personify: {
    name: 'If it were a person', tag: 'If it were a person',
    blurb: 'The idea as someone you know: who they are, what they do all day, and who they cannot stand. Characters stick where definitions slide off.',
    spec: 'hook: "If <thing> were a person" (max 80 chars); the thing is a concept, process, object or quantity, never a real person or a group of people. beats: exactly 3: WHO THEY ARE (their personality, which is the definition), THEIR DAY JOB (what it does), THEIR NEMESIS (what opposes, limits or breaks it); each one spoken sentence that is accurate science dressed as character, keyTerm = the real term, a teaching visual where it helps. quiz required (on the real idea, not the character). Leave items, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 4, chemistry: 4, physics: 3, economics: 3, 'computer-science': 3, earth: 2, psychology: 2 },
    skin: {
      hook: { fontFamily: 'Bungee', fontWeight: 400, fontSize: 150, uppercase: false, animIn: 'pop' },
      term: { fontFamily: 'Bungee', fontWeight: 400 },
      captions: { preset: 'Comic Pop', y: 440, maxWordsPerLine: 4 },
      filter: 'Vivid', transition: 'whip-pan', music: ['quirky', 'playful'], voice: 'nova', cards: 'paper', scrim: 0.6,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.8 },
      ...l.beats.slice(0, 3).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: ['WHO THEY ARE', 'THEIR DAY JOB', 'THEIR NEMESIS'][i] })),
      ...quizScenes(l, 'Now the real thing.'), outro(l, 'Remember them'),
    ],
  },

  starterpack: {
    name: 'Starter pack', tag: 'Starter pack',
    blurb: 'The four things you need to get a topic, as a starter pack: each one named over footage, then the whole pack on one card.',
    spec: 'items: exactly 4 things every student needs for this topic (title = the thing in 1-4 words, max 28 chars; text = one spoken sentence of 8-16 words: why it is in the pack; visual = stock footage query). hook: "The <topic> starter pack". quiz required (which item does a given job, or which does not belong). Leave beats, myth, fact, cards, exam.question and chat empty.',
    weights: { default: 2, math: 3, chemistry: 3, biology: 3, physics: 3, history: 2, economics: 3, 'computer-science': 3, language: 3, business: 3 },
    skin: {
      hook: { fontFamily: 'Archivo Black', fontWeight: 400, fontSize: 150, uppercase: true, animIn: 'pop' },
      term: { fontFamily: 'Archivo Black', fontWeight: 400, uppercase: true },
      captions: { preset: 'Karaoke', y: 430, maxWordsPerLine: 4 },
      filter: 'Vivid', transition: 'slide', music: ['upbeat', 'funky'], voice: 'coral', cards: 'paper', scrim: 0.6, countdown: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      ...l.items.slice(0, 4).map((it, i) => ({ id: `item${i}`, kind: 'item', index: i, total: Math.min(4, l.items.length), spoken: sentence(it.text), captions: true, item: it })),
      { id: 'recap', kind: 'recap', spoken: '', items: l.items.slice(0, 4).map((it) => it.title), minDur: 3.4, title: 'The starter pack' },
      ...quizScenes(l, 'What is in the pack?'), outro(l, 'Pack it'),
    ],
  },

  plottwist: {
    name: 'Plot twist', tag: 'Plot twist',
    blurb: 'What you would expect to happen, stamped; then PLOT TWIST, what really happens; then two beats on why. Surprise is what memory keeps.',
    spec: 'myth: what a sensible person would expect, max 70 chars ("Heavier things fall faster"). fact: the twist, what really happens, max 80 chars, true and well established. beats: exactly 2 that explain why the twist is true (text, keyTerm, teaching visual). hook: sets up the expectation without giving the twist away. quiz required (apply the twist to a new case). Leave items, cards, exam.question and chat empty.',
    weights: { default: 2, physics: 4, biology: 3, chemistry: 3, space: 4, earth: 3, history: 3, psychology: 3, economics: 2 },
    skin: {
      hook: { fontFamily: 'DM Serif Display', fontWeight: 400, fontSize: 150, uppercase: false, animIn: 'fade-in' },
      term: { fontFamily: 'Oswald', fontWeight: 700, uppercase: true },
      captions: { preset: 'Clean Subtitle', y: 480, maxWordsPerLine: 5 },
      filter: 'Moody', transition: 'zoom-blur', music: ['suspense', 'cinematic'], voice: 'fable', cards: 'dark', scrim: 0.66, stampSfx: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.8 },
      { id: 'expect', kind: 'stamp', spoken: `You would expect: ${sentence(l.myth)}`, label: 'YOU EXPECT', text: l.myth, color: '#5fb0ff', minDur: 3.5 },
      { id: 'twist', kind: 'stamp', spoken: `Plot twist: ${sentence(l.fact)}`, label: 'PLOT TWIST', text: l.fact, color: '#ff6b2c', minDur: 3.5 },
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'HERE IS WHY' : 'AND SO' })),
      ...quizScenes(l, 'Same twist, new case.'), outro(l, 'The twist'),
    ],
  },

  examiner: {
    name: 'What the examiner wants', tag: 'Mark scheme',
    blurb: 'The answer most students write, stamped LOSES MARKS; the three things the mark scheme is looking for; then the full-mark sentence.',
    spec: 'myth: the vague answer most students write, max 70 chars. items: exactly 3 mark points (title = the point in 2-5 words, max 28 chars; text = one spoken sentence of 8-16 words saying what to write; visual query). fact: one sentence that would earn full marks, max 90 chars, built from the three points. hook: names the exam question type ("Explain why… questions"). quiz required (which answer scores highest). Leave beats, cards, exam.question and chat empty.',
    weights: { default: 2, biology: 4, chemistry: 4, physics: 4, economics: 4, history: 3, language: 3, law: 3, business: 3, math: 2 },
    skin: {
      hook: { fontFamily: 'Oswald', fontWeight: 700, fontSize: 150, uppercase: true, animIn: 'slide-up' },
      term: { fontFamily: 'Oswald', fontWeight: 700 },
      captions: { preset: 'Clean', y: 470, maxWordsPerLine: 4 },
      filter: 'cool-clean', transition: 'push', music: ['calm piano', 'lofi'], voice: 'sage', cards: 'paper', scrim: 0.68, stampSfx: true, countdown: true,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      { id: 'loses', kind: 'stamp', spoken: `Most students write: ${sentence(l.myth)}`, label: 'LOSES MARKS', text: l.myth, color: '#e5484d', minDur: 3.5 },
      ...l.items.slice(0, 3).map((it, i) => ({ id: `item${i}`, kind: 'item', index: i, total: Math.min(3, l.items.length), spoken: sentence(it.text), captions: true, item: it })),
      { id: 'full', kind: 'stamp', spoken: `Full marks: ${sentence(l.fact)}`, label: 'FULL MARKS', text: l.fact, color: '#2bbf6a', minDur: 4 },
      ...quizScenes(l, 'You are the examiner.'), outro(l, 'Write it like that'),
    ],
  },

  translate: {
    name: 'In plain words', tag: 'In plain words',
    blurb: 'The sentence exactly as the textbook says it, then the same thing in words you would use with a friend, then an example of it happening.',
    spec: 'myth: the definition or law as a textbook states it, in formal wording, accurate, max 80 chars (this field holds the textbook sentence here, not a wrong belief). fact: the same thing in plain everyday words, max 90 chars, still correct. beats: exactly 2: an everyday example of it, then why the formal wording is worded the way it is (text, keyTerm, teaching visual). hook: "What <term> actually means". quiz required (match the plain meaning to the formal term). Leave items, cards, exam.question and chat empty.',
    weights: { default: 2, physics: 3, chemistry: 3, biology: 3, law: 4, economics: 3, math: 3, 'computer-science': 3, psychology: 2 },
    skin: {
      hook: { fontFamily: 'Montserrat', fontWeight: 900, fontSize: 150, uppercase: false, animIn: 'slide-up' },
      term: { fontFamily: 'Montserrat', fontWeight: 900 },
      captions: { preset: 'Minimal', y: 500, maxWordsPerLine: 5 },
      filter: 'Warm', transition: 'fade', music: ['lofi', 'chill beat'], voice: 'marin', cards: 'paper', scrim: 0.68,
    },
    scenes: (l) => [
      { id: 'hook', kind: 'hook', spoken: sentence(l.hook), minDur: 2.6 },
      { id: 'textbook', kind: 'stamp', spoken: `The textbook says: ${sentence(l.myth)}`, label: 'TEXTBOOK', text: l.myth, color: '#5fb0ff', minDur: 4 },
      { id: 'plain', kind: 'stamp', spoken: `In plain words: ${sentence(l.fact)}`, label: 'PLAIN WORDS', text: l.fact, color: '#2bbf6a', minDur: 4 },
      ...l.beats.slice(0, 2).map((b, i) => ({ id: `beat${i}`, kind: 'beat', index: i, spoken: sentence(b.text), captions: true, beat: b, kicker: i === 0 ? 'FOR EXAMPLE' : 'WHY THOSE WORDS' })),
      ...quizScenes(l, 'Translate this one.'), outro(l, 'In your own words'),
    ],
  },
};

export const FORMAT_IDS = Object.keys(FORMATS);
export const format = (id) => FORMATS[id] || FORMATS.explain;
export const scenesFor = (lesson) => format(lesson.format).scenes(lesson);

/**
 * Picks `count` distinct formats for a unit's next batch of episodes: weighted by topic, with
 * the formats a student saw most recently (or the unit already has) pushed down.
 */
export function pickFormats(topic, count = 3, { recent = [], rand = Math.random, allowed = FORMAT_IDS, performance = {} } = {}) {
  const pool = allowed.map((id) => {
    const w = FORMATS[id].weights;
    const base = (w[topic] ?? w.default ?? 1) * (performance[id] ?? 1);
    const age = recent.lastIndexOf(id); // -1 = not recent
    const penalty = age === -1 ? 1 : age === recent.length - 1 ? 0.15 : age >= recent.length - 3 ? 0.4 : 0.7;
    return { id, weight: base * penalty * (0.6 + rand() * 0.8) };
  }).sort((a, b) => b.weight - a.weight);
  return pool.slice(0, count).map((p) => p.id);
}

/** Light, fun, still-accurate formats the feed uses for a breather (feed/breathers.js). */
export const BREATHER_FORMATS = ['wow', 'whatif', 'realworld', 'story', 'pov', 'onething', 'eli5', 'mythbust', 'levels', 'detective', 'interview', 'zoom', 'numbers', 'personify', 'plottwist', 'starterpack'];

/** Retrieval practice: the formats a review session uses once a unit is due again (spaced repetition). */
export const RETRIEVAL_FORMATS = ['flashcards', 'truefalse', 'challenge', 'examdrill', 'spotmistake', 'guess', 'cheatsheet', 'mnemonic', 'thisorthat', 'mistakes', 'teachback', 'examiner', 'redflags'];

/** Formats that can run without Claude (the offline bank only has explainers). */
export const OFFLINE_FORMATS = ['explain', 'prediction'];
