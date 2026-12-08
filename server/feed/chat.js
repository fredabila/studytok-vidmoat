import { getUser, getVideo } from '../core/db.js';
import { config } from '../core/config.js';
import { requireCap } from '../core/safety.js';
import { regionOf } from '../lessons/index.js';
import { askAboutLesson, cleanQuestion } from './ask.js';
import { discoverFor, searchLessons, tileOf } from './discover.js';
import { getSignals } from './events.js';
import { audienceFor, fitsRegion, nextItems, notesOf } from './index.js';
import { teachingMode, learningFit } from './ranking.js';

const watchRequest = /\b(recommend|suggest|what (?:should|can) I (?:watch|study|review|revise|learn)|find me|show me (?:a |some )?(?:lesson|video)|videos? (?:on|about))\b/i;

function videoSubject(question) {
  const named = question.match(/\b(?:about|on|covering)\s+(.+?)[?.!]*$/i)
    || question.match(/\b(?:suggest|recommend|find me|show me)\s+(?:an? |some )?(.+?)\s+(?:lessons?|videos?)\b/i);
  const subject = named?.[1]?.trim();
  return /^(a|an|some|another|me|new|study|good)$/i.test(subject || '') ? null : subject;
}

async function recommendations(user, signals, question, exclude) {
  const subject = videoSubject(question);
  if (subject) {
    const matches = await searchLessons(subject, { loc: regionOf(user.profile?.country), limit: 16 });
    const ranked = matches.filter(x => !exclude.includes(x.id)).map(x => {
      const fit = learningFit(signals.learning, { duration: x.d, format: x.f });
      return { x, score: fit.recallFit * fit.lengthFit * fit.participationFit };
    }).sort((a, b) => b.score - a.score);
    return ranked.slice(0, 3).map(({ x }) => tileOf(x));
  }
  const { items } = await nextItems(user.id, 3, { readyOnly: true, exclude });
  const cards = items.map(({ video, why }) => ({
    id: video.id, title: video.lesson?.title || video.unitTitle, duration: video.duration,
    why: why.review > 0 ? 'Due for review' : video.unitTitle,
  }));
  if (!cards.length) {
    const nearby = await discoverFor(user, signals, { limit: 12 });
    cards.push(...nearby.filter(x => !exclude.includes(x.id)).slice(0, 3).map(tileOf));
  }
  return cards;
}

function lessonFallback(notes, history, question) {
  const quiz = notes?.quiz;
  if (quiz && history.at(-1)?.role === 'assistant' && history.at(-1).text.startsWith(quiz.question)) {
    const index = quiz.options.findIndex((opt, i) => [opt.toLowerCase(), String(i + 1), String.fromCharCode(97 + i)].includes(question.toLowerCase()));
    if (index >= 0) return { answer: [index === quiz.answerIndex ? 'Yes, that’s right.' : 'The answer is ' + quiz.options[quiz.answerIndex] + '.', quiz.explanation].filter(Boolean).join(' '), videos: [] };
  }
  if (/quiz|test me/i.test(question) && notes?.quiz) return { answer: [notes.quiz.question, ...notes.quiz.options.map((o, i) => String.fromCharCode(65 + i) + '. ' + o)].join('\n'), videos: [] };
  return { answer: 'Live tutoring is unavailable right now. ' + (notes?.takeaway ? 'From the lesson notes: ' + notes.takeaway : 'I can still recommend videos for you.'), videos: [] };
}

export async function chat(userId, body) {
  const history = (Array.isArray(body?.history) ? body.history : []).slice(-8)
    .filter(m => typeof m?.text === 'string' && ['user', 'assistant'].includes(m.role))
    .map(m => ({ role: m.role, text: m.text.slice(0, m.role === 'user' ? 300 : 1200) }));
  const question = cleanQuestion(body?.q, history.length > 0);
  const user = await getUser(userId);
  requireCap(user, 'ask');
  const signals = await getSignals(userId);
  const audience = audienceFor(user);
  const candidate = /^[a-f\d-]{36}$/i.test(body.videoId || '') ? await getVideo(body.videoId) : null;
  const video = candidate?.status === 'ready' && fitsRegion(candidate, audience) ? candidate : null;
  const previousRequest = history.filter(m => m.role === 'user' && watchRequest.test(m.text)).at(-1);
  const more = previousRequest && /^\s*(?:more|another(?: one| video| lesson)?|what else)[?!.]*$/i.test(question);
  if (watchRequest.test(question) || more) {
    const exclude = [video?.id, ...(Array.isArray(body.shown) ? body.shown.slice(-9) : [])].filter(Boolean);
    const videos = await recommendations(user, signals, more ? previousRequest.text : question, exclude);
    return { answer: videos.length ? 'Here’s what I’d watch next.' : 'I couldn’t find another ready lesson for that request. Try a broader topic, or ask me to explain it here.', videos };
  }
  const notes = video && notesOf(video);
  if (!config.anthropic.enabled) return lessonFallback(notes, history, question);
  const mode = audienceFor(user, teachingMode(signals.learning, video?.unitId)).teaching;
  const strategy = mode === 'worked' ? 'Use a worked example.' : mode === 'transfer' ? 'Invite the learner to apply the idea in a new situation.' : '';
  const conversation = [`Study level: ${audience.levelLabel}. Requested difficulty: ${audience.prefs.difficulty}. ${strategy}`,
    'Recent conversation: ' + JSON.stringify(history)].join('\n');
  try {
    const { answer, onTopic } = await askAboutLesson({ userId, question, audience, video, conversation });
    return { answer, onTopic, videos: [] };
  } catch (err) {
    if (err.status === 502 || err.status === 503) return lessonFallback(notes, history, question);
    throw err;
  }
}
