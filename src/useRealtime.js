import auth from './store/useAuthStore';
import inbox from './store/inbox';
import { useEffect } from 'react';
import getEcho from './utils/echo';
import posts from './store/usePostStore';
import chat from './store/useChatStore';
import dm from './store/useDirectMessageStore';
import client from './api/client';

export default function useRealtime(id, token) {
  const group = chat((s) => s.activeGroupId);
  useEffect(() => {
    if (!id || !token) return;
    const echo = getEcho(token),
      seen = new Set(),
      requests = new Map();
    let active = true;
    const feed = echo.channel('feed');
    function once(e) {
      if (seen.has(e.eventId)) return false;
      seen.add(e.eventId);
      if (seen.size > 500) seen.delete(seen.values().next().value);
      return true;
    }
    for (const kind of [
      'PostCreated',
      'PostUpdated',
      'PostDeleted',
      'ReactionChanged',
      'CommentCreated',
      'CommentUpdated',
      'CommentDeleted',
    ]) {
      feed.listen(kind, async (e) => {
        if (!once(e)) return;
        const key = e.postId;
        if (requests.size > 500) requests.delete(requests.keys().next().value);
        requests.set(key, e.eventId);
        if (kind === 'PostCreated') {
          posts.setState((s) => ({
            pending: [...new Set([...(s.pending || []), key])].filter(
              (id) => !s.posts.some((p) => p.id === id),
            ),
          }));
          return;
        }
        if (kind === 'PostDeleted') {
          const keep = (p) => p.id !== key;
          auth.setState((s) => ({ viewedGuestPosts: s.viewedGuestPosts.filter(keep) }));
          posts.setState((s) => ({
            profilePosts: s.profilePosts.filter(keep),
            posts: s.posts.filter(keep),
            trendingPosts: s.trendingPosts.filter(keep),
            currentPost: s.currentPost?.id === key ? null : s.currentPost,
            pending: s.pending?.filter((i) => i !== key),
          }));
          return;
        }
        if (kind.startsWith('Comment')) window.dispatchEvent(new CustomEvent('thread', { detail: key }));
        const state = posts.getState();
        if (
          ![
            ...auth.getState().viewedGuestPosts,
            ...state.profilePosts,
            ...state.posts,
            ...state.trendingPosts,
            state.currentPost,
          ].some((p) => p?.id === key)
        )
          return;
        try {
          const res = await client.get('/posts/' + key);
          if (active && requests.get(key) === e.eventId) state.syncPost(res.data.data);
        } catch {
          /* Deleted while refreshing */
        }
      });
    }
    const personal = 'user.' + id,
      direct = 'direct-chat.' + id;
    let cursor = null;
    let syncing = false,
      latestDm,
      initialized = false;
    const refresh = async () => {
      const before = inbox.getState().items[0]?.id;
      const loaded = await inbox.getState().load();
      if (!active || !loaded) return;
      const ready = initialized;
      initialized = true;
      if (document.hidden) return;
      const notice = loaded[0];
      if (notice && !notice.read_at && notice.id !== before && ready) {
        window.dispatchEvent(
          new CustomEvent('app-toast', { detail: { title: notice.data.title, message: notice.data.body } }),
        );
      }
    };
    async function catchUp() {
      if (!active || syncing || document.hidden || !navigator.onLine) return;
      syncing = true;
      try {
        const { data } = await client.get('/notifications/unread-count', {
          params: { sync: 1 },
          timeout: 10000,
        });
        if (!active) return;
        if (data.count !== inbox.getState().count) refresh();
        const directStore = dm.getState();
        if (data.latest_dm !== latestDm && window.location.pathname === '/chat')
          directStore.fetchConversations();
        latestDm = data.latest_dm;
        if (window.location.pathname !== '/chat') return;
        const receiver = directStore.activeChatReceiverId;
        const room = chat.getState().activeGroupId;
        const current = receiver ? directStore : chat.getState();
        if (current.loading || current.messagesLoading) return;
        const key = receiver ? 'dm' + receiver : 'room' + room;
        const last =
          cursor?.key === key
            ? cursor.value
            : current.messages.reduce(
                (max, m) =>
                  Number.isSafeInteger(m.id) && m.status !== 'sending' && m.status !== 'failed'
                    ? Math.max(max, m.id)
                    : max,
                0,
              );
        const res = await client.get(receiver ? '/direct-messages/' + receiver : '/messages', {
          params: { after_id: last, group_chat_id: room || undefined },
          timeout: 12000,
        });
        if (
          !active ||
          receiver !== dm.getState().activeChatReceiverId ||
          room !== chat.getState().activeGroupId
        )
          return;
        cursor = { key, value: res.data.data.at(-1)?.id ?? last };
        const store = receiver ? dm : chat;
        const known = new Set(store.getState().messages.map((m) => m.id));
        for (const message of res.data.data) {
          if (known.has(message.id)) continue;
          if (receiver) directStore.addIncomingMessage(message, false);
          else chat.getState().addMessage(message);
        }
      } catch {
        // Preserve local drafts and retry on the next visible sync.
      } finally {
        syncing = false;
      }
    }
    const resume = () => {
      if (!document.hidden) {
        refresh();
        catchUp();
      }
    };
    const timer = setInterval(catchUp, 10000);
    window.addEventListener('online', resume);
    document.addEventListener('visibilitychange', resume);
    const connection = echo.connector.pusher.connection;
    const connectionState = ({ current }) => {
      const offline = ['failed', 'unavailable', 'disconnected'].includes(current);
      if (offline) posts.setState({ online: [] });
      window.dispatchEvent(new CustomEvent('realtime-status', { detail: offline }));
    };
    connection.bind('state_change', connectionState);
    refresh();
    echo.connector.pusher.connection.bind('connected', resume);
    echo
      .private(personal)
      .listen('CallSignal', (e) => window.dispatchEvent(new CustomEvent('call-signal', { detail: e })))
      .listen('NotificationCreated', (e) => {
        if (once(e)) refresh();
      })
      .listen('DirectChanged', (e) => {
        if (!once(e)) return;
        const s = dm.getState();
        if ([e.sender, e.receiver].includes(s.activeChatReceiverId)) s.fetchMessages(s.activeChatReceiverId);
        s.fetchConversations();
      });
    echo.private(direct).listen('DirectMessageSent', (data) => {
      if (active) dm.getState().addIncomingMessage(data);
    });
    echo
      .join('online')
      .here((online) => posts.setState({ online }))
      .joining((u) =>
        posts.setState((s) => ({ online: [...(s.online || []).filter((v) => v.id !== u.id), u] })),
      )
      .leaving((u) => posts.setState((s) => ({ online: (s.online || []).filter((v) => v.id !== u.id) })))
      .listenForWhisper('typing', (d) => {
        if (!chat.getState().activeGroupId) chat.getState().setUserTyping(d.userId, d.nickname, d.isTyping);
      });
    return () => {
      active = false;
      connection.unbind('state_change', connectionState);
      echo.connector.pusher.connection.unbind('connected', resume);
      clearInterval(timer);
      window.removeEventListener('online', resume);
      document.removeEventListener('visibilitychange', resume);
      inbox.getState().reset();
      for (const name of ['feed', 'online', personal, direct]) echo.leave(name);
      posts.setState({
        online: [],
        pending: [],
        posts: [],
        profilePosts: [],
        trendingPosts: [],
        currentPost: null,
        searchQuery: '',
      });
    };
  }, [id, token]);
  useEffect(() => {
    if (!id || !token) return;
    const echo = getEcho(token),
      name = group ? 'group-chat.' + group : 'chat';
    const s = chat.getState();
    const room = echo
      .join(name)
      .here(s.setOnlineUsers)
      .joining(s.addOnlineUser)
      .leaving((u) => s.removeOnlineUser(u.id))
      .listen('ChatMessageSent', s.addMessage)
      .listen('MessageUpdated', (d) => s.applyMessageEdit(d.id, d.content, d.edited_at))
      .listen('MessageDeleted', (d) => s.applyMessageDelete(d.id))
      .listen('MessagePinned', (d) => s.applyMessagePin(d.id, d.pinned_at));
    if (group) room.listenForWhisper('typing', (d) => s.setUserTyping(d.userId, d.nickname, d.isTyping));
    return () => echo.leave(name);
  }, [group, id, token]);
}
