import { useEffect, useState } from 'react';
import client from '../api/client';
import useAuthStore from '../store/useAuthStore';
const supported = 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator;
const key = import.meta.env.VITE_VAPID_PUBLIC_KEY;
export default function Push({ prompt = false }) {
  const user = useAuthStore((s) => s.guest?.id);
  const [show, set] = useState(!prompt),
    [status, say] = useState('');
  const hide = 'push-dismissed-' + user;
  useEffect(() => {
    if (!prompt || !user || !supported) return;
    function offer() {
      if (!localStorage.getItem(hide) && Notification.permission === 'default') set(true);
    }
    function visible() {
      const endpoint = localStorage.getItem('push-' + user);
      if (endpoint)
        client
          .patch('/push/visibility', { endpoint, visible: !document.hidden }, { keepalive: true })
          .catch(() => {});
    }
    visible();
    const timer = setInterval(() => {
      if (!document.hidden) visible();
    }, 25000);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('click', offer, { once: true });
    window.addEventListener('keydown', offer, { once: true });
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('click', offer);
      window.removeEventListener('keydown', offer);
    };
  }, [user, prompt, hide]);
  async function disable() {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      const endpoint = localStorage.getItem('push-' + user) || sub?.endpoint;
      if (endpoint) await client.delete('/push/unsubscribe', { data: { endpoint } });
      await sub?.unsubscribe();
      localStorage.removeItem('push-' + user);
      say('Push disabled');
    } catch {
      say('Could not disable push. Check your connection.');
    }
  }
  function dismiss() {
    localStorage.setItem(hide, '1');
    set(false);
  }
  async function enable() {
    if (!supported)
      return say('Push is unavailable in this browser. On iOS, install VibeChat on your Home Screen.');
    if (!key) return say('Push is not configured on this site.');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted')
        return say(
          permission === 'denied'
            ? 'Allow notifications in browser settings to enable push.'
            : 'Permission was not granted.',
        );
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) throw Error();
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
      await client.post('/push/subscribe', { ...sub.toJSON(), visible: true });
      localStorage.setItem('push-' + user, sub.endpoint);
      say('Push enabled');
      if (prompt) dismiss();
    } catch {
      say('Could not enable push. Check your connection and browser settings.');
    }
  }
  if (!show) return null;
  return (
    <div
      className={
        prompt
          ? 'fixed z-50 bottom-20 right-3 left-3 sm:left-auto sm:max-w-sm surface-card rounded-2xl p-4 shadow-xl'
          : ''
      }
    >
      {prompt && <p>Turn on notifications to know when someone reacts or replies.</p>}
      <button className="btn-primary mt-2" onClick={enable}>
        Enable push
      </button>
      {prompt && (
        <button className="ml-4" onClick={dismiss}>
          Not now
        </button>
      )}
      {!prompt && supported && localStorage.getItem('push-' + user) && (
        <button className="ml-3" onClick={disable}>
          Disable push
        </button>
      )}
      <p role="status">{status}</p>
    </div>
  );
}
