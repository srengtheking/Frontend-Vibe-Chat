import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

test('Push displays the payload and only opens same-origin destinations', async () => {
  const listeners = {},
    calls = [];
  let pending,
    tabs = [];
  const origin = 'https://vibe.test';
  const self = {
    location: { origin },
    addEventListener: (event, handler) => {
      listeners[event] = handler;
    },
    registration: { showNotification: (title, options) => calls.push([title, options]) },
    clients: { matchAll: async () => tabs, openWindow: (url) => calls.push(url) },
  };
  vm.runInNewContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), { self, URL });
  const payload = {
    title: 'VibeChat',
    body: 'New message',
    url: '/chat?dm=4',
    icon: '/icon-192.png',
    tag: 'messages',
  };
  const waitUntil = (task) => {
    pending = task;
  };
  listeners.push({ data: { json: () => payload }, waitUntil });
  await pending;
  const [title, options] = calls.shift();
  assert.equal(title, payload.title);
  for (const field of ['icon', 'tag', 'body']) assert.equal(options[field], payload[field]);
  const click = async (data) => {
    listeners.notificationclick({ notification: { data, close() {} }, waitUntil });
    await pending;
  };
  await click(options.data);
  assert.equal(calls.shift(), origin + payload.url);
  tabs = [{ url: origin, focus: () => calls.push('focus'), navigate: (url) => calls.push(url) }];
  await click(options.data);
  await click({ url: 'https://elsewhere.test/' });
  assert.deepEqual(calls, ['focus', origin + payload.url]);
});
