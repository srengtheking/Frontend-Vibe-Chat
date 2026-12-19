import { useEffect, useState } from 'react';
import client from '../api/client';
import Push from '../components/Push';
const labels = {
  mute_all: 'Mute all',
  reactions: 'Reactions',
  comments: 'Comments and replies',
  mentions: 'Mentions',
  messages: 'Messages',
};
export default function Settings() {
  const [prefs, set] = useState(null),
    [error, fail] = useState(false),
    [busy, lock] = useState(false);
  async function load() {
    try {
      set((await client.get('/notifications/settings')).data);
      fail(false);
    } catch {
      fail(true);
    }
  }
  useEffect(() => {
    Promise.resolve().then(load);
  }, []);
  async function toggle(name) {
    lock(true);
    try {
      set((await client.put('/notifications/settings', { [name]: !prefs[name] })).data);
      fail(false);
    } catch {
      fail(true);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="surface-card rounded-2xl p-5">
      <h2 className="font-bold text-lg mb-3">Notification settings</h2>
      {error && <button onClick={load}>Settings unavailable. Retry</button>}
      {prefs &&
        Object.entries(labels).map(([name, label]) => (
          <label className="flex items-center justify-between min-h-12" key={name}>
            {label}
            <input
              type="checkbox"
              className="size-5 accent-indigo-600"
              disabled={busy || (name !== 'mute_all' && prefs.mute_all)}
              checked={!!prefs[name]}
              onChange={() => toggle(name)}
            />
          </label>
        ))}
      <Push />
    </section>
  );
}
