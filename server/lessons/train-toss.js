import { SAMPLES } from './samples.js';

export const TRAIN_TOSS_ID = 'f76f1ddd-969e-4d91-a7eb-b90a376939c5';
const lesson = SAMPLES.prediction;

// Timings from the published Vidmoat project. Keep this watch link playable across deployments.
export const trainToss = {
  id: TRAIN_TOSS_ID, status: 'ready', lesson, format: 'prediction', topic: 'physics',
  level: 'high-school', unitId: 'topic:physics', unitTitle: 'Physics',
  createdAt: '2026-12-08T19:10:22Z', duration: 26.46, narrated: false,
  poster: 'https://api.vidmoat.com/uploads/1796756988290-frame-cmxf2pqb-15_00.jpg',
  quiz: { ...lesson.quiz, prediction: true, from: 0.4, reveal: 8.77 },
  scenes: [
    { id: 'quizQ', kind: 'quiz', start: 0, duration: 8.77 },
    { id: 'reveal', kind: 'reveal', start: 8.77, duration: 3 },
    { id: 'beat0', kind: 'beat', start: 11.77, duration: 7.54 },
    { id: 'beat1', kind: 'beat', start: 19.31, duration: 7.15 },
  ],
};
export async function trainTossDocument() {
  return (await import('./train-toss.json', { with: { type: 'json' } })).default;
}
