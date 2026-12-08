import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VidmoatPlayer } from '../public/player.js';

test('a delayed player loads the latest document and honours pause before playback', (t) => {
  const messages = [];
  let receive;
  const frame = {
    contentWindow: { postMessage(data) { messages.push(data); } },
    remove() {}, addEventListener() {},
  };
  t.mock.method(globalThis, 'setTimeout', () => 0);
  globalThis.location = { origin: 'https://parent.example' };
  globalThis.window = {
    addEventListener(_, fn) { receive = fn; },
    removeEventListener() {},
  };
  globalThis.document = { createElement() { return frame; } };
  const origin = 'https://player.example';
  const player = new VidmoatPlayer({ appendChild() {} }, origin);
  t.after(() => {
    player.destroy();
    delete globalThis.window;
    delete globalThis.location;
    delete globalThis.document;
  });
  const emit = (type, revision) => receive({ source: frame.contentWindow, origin,
    data: { channel: 'vidmoat.player.v1', type, revision } });
  player.load({ clips: ['a'] });
  player.load({ clips: ['b'] }, 4);
  player.play();
  emit('ready');
  assert.deepEqual(messages.map(m => [m.type, m.document, m.time]), [['document', { clips: ['b'] }, 4]]);
  emit('loaded', 0);
  assert.equal(player.loaded, false);
  player.pause();
  emit('loaded', 1);
  assert.equal(player.loaded, true);
  assert.equal(messages.length, 1);
  player.play();
  assert.equal(messages.at(-1).type, 'play');
});
