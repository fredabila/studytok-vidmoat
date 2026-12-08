import { lengthBand } from './ranking.js';
import { kv } from '../core/kv.js';

// Keep a bounded sample per learner and observation type, independent of heartbeat volume.
// Redis list pushes are atomic across tabs. Repeated observations of a video have one vote.
const historyKey = (id, type) => `user:${id}:learning:${type}`;

export async function rememberObservations(userId, observations) {
  await Promise.all(['watch', 'answer', 'prediction'].map(async (type) => {
    const rows = observations.filter((o) => o.type === type);
    if (!rows.length) return;
    const key = historyKey(userId, type);
    await kv.lpush(key, ...rows);
    await kv.ltrim(key, 0, 159);
  }));
}

export async function learnerModel(userId) {
  const [watch, answers, predictions] = await Promise.all(['watch', 'answer', 'prediction'].map(type => kv.lrange(historyKey(userId, type), 0, 159)));
  const model = { lengths: {}, formats: {}, units: {}, participation: { n: 0, picked: 0 } };
  const rounds = new Map();
  for (const row of predictions.sort((a, b) => b.at - a.at)) {
    if (rounds.size >= 12 && !rounds.has(row.id)) continue;
    const round = rounds.get(row.id) || { shown: false, picked: false };
    round[row.action] = true;
    rounds.set(row.id, round);
  }
  for (const round of rounds.values()) {
    if (round.shown) {
      model.participation.n++;
      if (round.picked) model.participation.picked++;
    }
  }
  function add(group, key, value) {
    const cell = group[key] ||= { n: 0, total: 0 };
    if (cell.n < 8) { cell.n++; cell.total += value; }
  }
  for (const rows of [watch, answers]) {
    const seen = new Set();
    for (const row of rows.sort((a, b) => b.at - a.at)) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      if (row.type === 'watch') add(model.lengths, lengthBand(row.duration), row.fraction);
      else {
        add(model.formats, row.format, Number(row.correct));
        add(model.units, row.unit, Number(row.correct));
      }
    }
  }
  return model;
}
