import client from '../api/client';
import { create } from 'zustand';
import { chatService, groupService } from '../services/api';
import {
  enqueueMessage,
  generateClientId,
  getQueuedMessages,
  removeQueuedMessage,
} from '../utils/offlineQueue';

const buildReplyPreview = (replyTo) => {
  if (!replyTo) return null;
  if (replyTo.deleted) {
    return { id: replyTo.id, deleted: true, author: null, preview: 'Message deleted' };
  }
  const author = (replyTo.sender || replyTo.guest)?.nickname || replyTo.author || 'User';
  const raw = replyTo.content || (replyTo.media_type ? `${replyTo.media_type} attachment` : '');
  const preview = raw.length > 80 ? `${raw.slice(0, 77)}...` : raw;
  return { id: replyTo.id, deleted: false, author, preview };
};

const useChatStore = create((set, get) => ({
  messages: [],
  onlineUsers: [],
  typingUsers: {},
  groups: [],
  activeGroupId: null, // null = Global Room
  pendingRequests: [],
  loading: false,
  error: null,
  uploadProgress: null,

  // UI & notification states
  notificationsMuted: localStorage.getItem('vibechat_muted') === 'true',
  unreadTotal: 0,
  replyingTo: null,
  editingMessage: null,

  toggleNotificationsMuted: async () => {
    const next = !get().notificationsMuted;
    try {
      await client.put('/notifications/settings', { messages: !next });
      set({ notificationsMuted: next });
    } catch {
      window.dispatchEvent(
        new CustomEvent('app-toast', {
          detail: { type: 'error', message: 'Unable to save message preferences' },
        }),
      );
    }
  },

  incrementUnreadTotal: () => set((state) => ({ unreadTotal: state.unreadTotal + 1 })),
  clearUnreadTotal: () => set({ unreadTotal: 0 }),

  setReplyingTo: (msg) => set({ replyingTo: msg, editingMessage: null }),
  setEditingMessage: (msg) => set({ editingMessage: msg, replyingTo: null }),

  fetchGroups: async () => {
    try {
      const res = await groupService.getAll();
      set({ groups: res.data.data });
    } catch (err) {
      console.error('Failed to load group chats', err);
    }
  },

  createGroup: async (name, type = 'public', passcode = null) => {
    set({ error: null });
    try {
      const res = await groupService.create(name, type, passcode);
      const newGroup = res.data.data;
      set((state) => ({
        groups: [newGroup, ...state.groups],
      }));
      return newGroup;
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.error || 'Failed to create room.';
      set({ error: errMsg });
      return null;
    }
  },

  joinGroup: async (id, passcode = null) => {
    try {
      const res = await groupService.join(id, passcode);
      get().fetchGroups();
      return { success: true, status: res.data.status, message: res.data.message };
    } catch (err) {
      const errMsg = err.response?.data?.error || err.response?.data?.message || 'Failed to join room.';
      return { success: false, error: errMsg };
    }
  },

  fetchPendingRequests: async (groupId) => {
    try {
      const res = await groupService.getRequests(groupId);
      set({ pendingRequests: res.data.data });
    } catch (err) {
      console.error('Failed to fetch group requests', err);
    }
  },

  resolveRequest: async (groupId, requestId, status) => {
    try {
      await groupService.handleRequest(groupId, requestId, status);
      set((state) => ({
        pendingRequests: state.pendingRequests.filter((r) => r.id !== requestId),
      }));
      get().fetchGroups();
      return true;
    } catch (err) {
      console.error('Failed to resolve group request', err);
      return false;
    }
  },

  setActiveGroupId: (id) => {
    set({
      activeGroupId: id,
      messages: [],
      onlineUsers: [],
      typingUsers: {},
      pendingRequests: [],
      replyingTo: null,
      editingMessage: null,
      error: null,
    });
  },

  fetchMessages: async () => {
    set({ loading: true, error: null });
    const { activeGroupId } = get();
    try {
      const res = await chatService.getRecent(100, activeGroupId);
      const serverMsgs = (res.data.data || []).map((m) => ({
        ...m,
        status: m.status || 'read',
      }));

      // Merge any still-queued offline messages for this room
      const queued = await getQueuedMessages();
      const roomQueued = queued
        .filter((q) => q.mode === 'room' && (q.group_chat_id ?? null) === (activeGroupId ?? null))
        .filter((q) => !serverMsgs.some((m) => m.client_id === q.client_id))
        .map((q) => ({
          id: q.client_id,
          client_id: q.client_id,
          content: q.content || '',
          media_url: q.mediaBlob ? URL.createObjectURL(q.mediaBlob) : null,
          media_type: q.media_type || null,
          media_name: q.mediaName || null,
          group_chat_id: q.group_chat_id,
          reply_to_id: q.reply_to_id || null,
          reply_to: q.reply_to || null,
          guest: q.guest || { id: 0, nickname: 'You' },
          created_at: q.created_at,
          status: 'queued',
          _retryPayload: {
            content: q.content,
            mediaFile: q.mediaBlob
              ? new File([q.mediaBlob], q.mediaName || 'attachment', {
                  type: q.mediaMime || 'application/octet-stream',
                })
              : null,
            mediaType: q.media_type,
            replyTo: q.reply_to,
            clientId: q.client_id,
          },
        }));

      if (get().activeGroupId !== activeGroupId) return;
      const ids = new Set(serverMsgs.map((m) => m.id));
      const newest = Math.max(0, ...ids);
      const arrived = get().messages.filter(
        (m) => m.status === 'delivered' && m.id > newest && !ids.has(m.id),
      );
      set({ messages: [...serverMsgs, ...arrived, ...roomQueued], loading: false });
    } catch {
      set({ error: 'Failed to load chat history.', loading: false });
    }
  },

  sendMessage: async (
    content,
    mediaFile = null,
    mediaType = null,
    guest = null,
    replyTo = null,
    existingClientId = null,
  ) => {
    const { activeGroupId } = get();
    const clientId = existingClientId || generateClientId();
    const replyPreview = buildReplyPreview(replyTo);
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

    const optimisticMsg = {
      id: clientId,
      client_id: clientId,
      content: content || '',
      media_url: mediaFile ? URL.createObjectURL(mediaFile) : null,
      media_type: mediaType,
      media_name: mediaFile?.name || null,
      group_chat_id: activeGroupId,
      reply_to_id: replyTo?.id || null,
      reply_to: replyPreview,
      guest: guest || { id: 0, nickname: 'You' },
      created_at: new Date().toISOString(),
      status: isOffline ? 'queued' : 'sending',
      _retryPayload: { content, mediaFile, mediaType, replyTo, clientId },
    };

    set((state) => ({
      messages: state.messages.some((m) => m.client_id === clientId)
        ? state.messages.map((m) => (m.client_id === clientId ? optimisticMsg : m))
        : [...state.messages, optimisticMsg],
      uploadProgress: mediaFile && !isOffline ? 0 : null,
      error: null,
    }));

    const queueRecord = {
      client_id: clientId,
      mode: 'room',
      group_chat_id: activeGroupId ?? null,
      content: content || '',
      mediaBlob: mediaFile || null,
      mediaName: mediaFile?.name || null,
      mediaMime: mediaFile?.type || null,
      media_type: mediaType || null,
      reply_to_id: replyTo?.id || null,
      reply_to: replyPreview,
      guest: guest
        ? { id: guest.id, nickname: guest.nickname, avatar_url: guest.avatar_url, is_admin: guest.is_admin }
        : null,
      created_at: optimisticMsg.created_at,
    };

    if (isOffline) {
      await enqueueMessage(queueRecord);
      return true;
    }

    try {
      const res = await chatService.sendMessage(
        content,
        mediaFile,
        mediaType,
        activeGroupId,
        (pct) => set({ uploadProgress: pct }),
        { clientId, replyToId: replyTo?.id },
      );
      await removeQueuedMessage(clientId);

      const serverMsg = {
        ...res.data.data,
        status: 'sent',
        media_name: optimisticMsg.media_name,
      };

      set((state) => {
        if (state.activeGroupId !== activeGroupId) return { uploadProgress: null };
        const withoutTemp = state.messages.filter((m) => m.client_id !== clientId && m.id !== clientId);
        const alreadyExists = withoutTemp.some((m) => m.id === serverMsg.id);
        return {
          messages: alreadyExists
            ? withoutTemp.map((m) => (m.id === serverMsg.id ? { ...m, ...serverMsg } : m))
            : [...withoutTemp, serverMsg],
          uploadProgress: null,
        };
      });
      return true;
    } catch (err) {
      // Network/offline failure: store in IndexedDB queue for auto-flush
      if (!err.response) {
        await enqueueMessage(queueRecord);
        set((state) => ({
          messages: state.messages.map((m) => (m.client_id === clientId ? { ...m, status: 'queued' } : m)),
          uploadProgress: null,
        }));
        return false;
      }

      const errors = err.response?.data?.errors;
      const errMsg =
        errors?.content?.[0] ||
        errors?.media?.[0] ||
        err.response?.data?.message ||
        'Failed to send message.';
      set((state) => ({
        messages: state.messages.map((m) =>
          m.client_id === clientId ? { ...m, status: 'failed', _error: errMsg } : m,
        ),
        uploadProgress: null,
      }));
      return false;
    }
  },

  flushOfflineQueue: async (guest) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const queued = await getQueuedMessages();
    const roomItems = queued.filter((q) => q.mode === 'room');

    for (const item of roomItems) {
      set((state) => ({
        messages: state.messages.map((m) =>
          m.client_id === item.client_id ? { ...m, status: 'sending' } : m,
        ),
      }));

      const mediaFile = item.mediaBlob
        ? new File([item.mediaBlob], item.mediaName || 'attachment', {
            type: item.mediaMime || 'application/octet-stream',
          })
        : null;

      try {
        const res = await chatService.sendMessage(
          item.content,
          mediaFile,
          item.media_type,
          item.group_chat_id,
          null,
          { clientId: item.client_id, replyToId: item.reply_to_id },
        );
        await removeQueuedMessage(item.client_id);

        const serverMsg = { ...res.data.data, status: 'sent', media_name: item.mediaName };
        set((state) => {
          const withoutTemp = state.messages.filter(
            (m) => m.client_id !== item.client_id && m.id !== item.client_id,
          );
          const exists = withoutTemp.some((m) => m.id === serverMsg.id);
          return {
            messages: exists ? withoutTemp : [...withoutTemp, serverMsg],
          };
        });
      } catch (err) {
        if (!err.response) {
          set((state) => ({
            messages: state.messages.map((m) =>
              m.client_id === item.client_id ? { ...m, status: 'queued' } : m,
            ),
          }));
          break;
        } else {
          await removeQueuedMessage(item.client_id);
          set((state) => ({
            messages: state.messages.map((m) =>
              m.client_id === item.client_id
                ? { ...m, status: 'failed', _error: err.response?.data?.message || 'Failed to send' }
                : m,
            ),
          }));
        }
      }
    }
    void guest;
  },

  retryMessage: async (msgId, guest) => {
    const msg = get().messages.find((m) => m.id === msgId || m.client_id === msgId);
    if (!msg || !msg._retryPayload) return false;
    const { content, mediaFile, mediaType, replyTo, clientId } = msg._retryPayload;
    return get().sendMessage(content, mediaFile, mediaType, guest, replyTo, clientId || msg.client_id);
  },

  dismissFailedMessage: async (msgId) => {
    const msg = get().messages.find((m) => m.id === msgId || m.client_id === msgId);
    if (msg?.client_id) {
      await removeQueuedMessage(msg.client_id);
    }
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== msgId && m.client_id !== msgId),
    }));
  },

  editMessage: async (msgId, newContent) => {
    const prevMsg = get().messages.find((m) => m.id === msgId);
    if (!prevMsg) return false;

    const optimisticEditedAt = new Date().toISOString();
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === msgId ? { ...m, content: newContent, edited_at: optimisticEditedAt } : m,
      ),
    }));

    try {
      const res = await chatService.updateMessage(msgId, newContent);
      const updated = res.data.data;
      set((state) => ({
        messages: state.messages.map((m) => (m.id === msgId ? { ...m, ...updated } : m)),
      }));
      return true;
    } catch {
      set((state) => ({
        messages: state.messages.map((m) => (m.id === msgId ? prevMsg : m)),
        error: 'Failed to update message.',
      }));
      return false;
    }
  },

  deleteMessage: async (msgId) => {
    const prevMessages = get().messages;
    get().applyMessageDelete(msgId);

    try {
      await chatService.deleteMessage(msgId);
      return true;
    } catch {
      set({ messages: prevMessages, error: 'Failed to delete message.' });
      return false;
    }
  },

  togglePinMessage: async (msgId) => {
    const target = get().messages.find((m) => m.id === msgId);
    if (!target) return false;
    const isCurrentlyPinned = Boolean(target.pinned_at);
    const optimisticPinnedAt = isCurrentlyPinned ? null : new Date().toISOString();

    get().applyMessagePin(msgId, optimisticPinnedAt);

    try {
      const res = isCurrentlyPinned
        ? await chatService.unpinMessage(msgId)
        : await chatService.pinMessage(msgId);
      const updated = res.data.data;
      get().applyMessagePin(msgId, updated.pinned_at);
      return true;
    } catch {
      get().applyMessagePin(msgId, target.pinned_at);
      return false;
    }
  },

  applyMessageEdit: (msgId, newContent, editedAt = null) => {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === msgId ? { ...m, content: newContent, edited_at: editedAt || new Date().toISOString() } : m,
      ),
    }));
  },

  applyMessageDelete: (msgId) => {
    set((state) => ({
      messages: state.messages
        .filter((m) => m.id !== msgId)
        .map((m) =>
          m.reply_to?.id === msgId
            ? { ...m, reply_to: { id: msgId, deleted: true, author: null, preview: 'Message deleted' } }
            : m,
        ),
    }));
  },

  applyMessagePin: (msgId, pinnedAt) => {
    set((state) => ({
      messages: state.messages.map((m) => (m.id === msgId ? { ...m, pinned_at: pinnedAt } : m)),
    }));
  },

  addMessage: (message) => {
    set((state) => {
      const messageGroupId = message.group_chat_id ? parseInt(message.group_chat_id, 10) : null;
      const activeId = state.activeGroupId ? parseInt(state.activeGroupId, 10) : null;
      if (messageGroupId !== activeId) {
        return state;
      }

      const existingIdx = state.messages.findIndex(
        (m) => m.id === message.id || (message.client_id && m.client_id === message.client_id),
      );
      if (existingIdx !== -1) {
        const next = [...state.messages];
        next[existingIdx] = { ...next[existingIdx], ...message, status: 'delivered' };
        return { messages: next };
      }

      return {
        messages: [...state.messages, { ...message, status: 'delivered' }],
      };
    });
  },

  setOnlineUsers: (users) => set({ onlineUsers: users }),

  addOnlineUser: (user) =>
    set((state) => {
      if (state.onlineUsers.some((u) => u.id === user.id)) return state;
      return { onlineUsers: [...state.onlineUsers, user] };
    }),

  removeOnlineUser: (userId) =>
    set((state) => ({
      onlineUsers: state.onlineUsers.filter((u) => u.id !== userId),
      typingUsers: (() => {
        const next = { ...state.typingUsers };
        delete next[userId];
        return next;
      })(),
    })),

  setUserTyping: (userId, nickname, isTyping) =>
    set((state) => {
      const nextTyping = { ...state.typingUsers };
      if (isTyping) {
        nextTyping[userId] = nickname;
      } else {
        delete nextTyping[userId];
      }
      return { typingUsers: nextTyping };
    }),
}));

export default useChatStore;
