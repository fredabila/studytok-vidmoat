// Conversations live in this tab. Switching lessons keeps their contexts separate.
const threads = new Map();

export function openTutor({ lesson, api, el, openSheet, closeSheet, openVideo, sendEvent }) {
  const key = lesson?.id || 'general';
  const messages = threads.get(key) || [];
  threads.set(key, messages);
  if (threads.size > 12) threads.delete(threads.keys().next().value);
  const controller = new AbortController();
  const log = el('div', { class: 'quill-log', role: 'log', 'aria-label': 'Conversation' });
  const input = el('input', { type: 'text', maxlength: 300, placeholder: 'Ask a study question…', 'aria-label': 'Message Quill', autocomplete: 'off' });
  const send = el('button', { type: 'submit', class: 'quill-send' }, 'Send');
  const status = el('p', { class: 'quill-status', role: 'status' });
  const prompts = el('div', { class: 'quill-prompts' });
  let pending = false;

  function display(m) {
    const bubble = el('div', { class: 'quill-message ' + m.role }, m.text);
    for (const v of m.videos || []) {
      bubble.append(el('button', { type: 'button', class: 'quill-video', onclick: async () => {
        await closeSheet(); await openVideo(v.id, 'tutor');
      } }, el('span', { 'aria-hidden': 'true' }, '▶'), el('span', {}, el('strong', {}, v.title), el('small', {}, [v.why || v.unit, v.duration && Math.round(v.duration) + 's'].filter(Boolean).join(' · ')))));
    }
    log.append(bubble);
    log.scrollTop = log.scrollHeight;
  }
  async function submit(q) {
    q = q.trim();
    if (pending || !q) return;
    pending = true;
    send.disabled = true;
    prompts.hidden = true;
    input.value = '';
    display({ role: 'user', text: q });
    status.textContent = 'Quill is thinking…';
    try {
      const r = await api('POST', '/api/tutor', { q, videoId: lesson?.id, history: messages.slice(-8).map(({ role, text }) => ({ role, text })), shown: messages.flatMap(m => (m.videos || []).map(v => v.id)).slice(-9) }, controller.signal);
      if (lesson && typeof r.onTopic === 'boolean') sendEvent(lesson.id, 'ask', { len: q.length, onTopic: r.onTopic });
      const reply = { role: 'assistant', text: r.answer, videos: r.videos };
      messages.push({ role: 'user', text: q }, reply);
      if (messages.length > 32) messages.splice(0, 2);
      display(reply);
      status.textContent = '';
    } catch (err) {
      if (controller.signal.aborted) return;
      log.lastElementChild?.remove();
      if (!input.value) input.value = q;
      status.textContent = err.message;
    } finally {
      pending = false;
      send.disabled = false;
      prompts.hidden = false;
    }
  }
  for (const q of [lesson ? 'Quiz me on this lesson' : 'How should I study?', 'Recommend a video']) {
    prompts.append(el('button', { type: 'button', onclick: () => submit(q) }, q));
  }
  const form = el('form', { class: 'quill-form', onsubmit: e => { e.preventDefault(); submit(input.value); } }, input, send);
  const body = el('div', { class: 'quill' },
    el('div', { class: 'quill-intro' }, el('img', { src: '/icons/quill.png', alt: '', width: 60, height: 60 }), el('div', {}, el('strong', {}, 'StudyGraph tutor'), el('p', {}, lesson?.title || 'Ask about a topic or find your next lesson.'))),
    log, prompts, status, form);
  const opener = document.activeElement;
  openSheet('Quill', body, () => { controller.abort(); opener?.focus({ preventScroll: true }); });
  if (messages.length) messages.forEach(display);
  else display({ role: 'assistant', text: lesson ? 'Which part would you like to work through together?' : 'What are you learning today?' });
  body.closest('[role=dialog]').addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const buttons = [...body.closest('[role=dialog]').querySelectorAll('button:not(:disabled), input')].filter(n => n.getClientRects().length);
    const last = buttons.at(-1), first = buttons[0];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }, { signal: controller.signal });
  input.focus({ preventScroll: true });
}
