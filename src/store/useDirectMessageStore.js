import { create } from 'zustand';
import { directMessageService } from '../services/api';

const useDirectMessageStore = create((set, get) => ({
  conversations: [],
  activeChatReceiverId: null,
  messages: [],
  conversationsLoading: false,
  messagesLoading: false,
  dmError: null,
  uploadProgress: null,
  replyingTo: null,
  editingMessage: null,

  setReplyingTo: (msg) => set({ replyingTo: msg, editingMessage: null }),
  setEditingMessage: (msg) => set({ editingMessage: msg, replyingTo: null }),

  fetchConversations: async () => {
    set({ conversationsLoading: true });
    try {
      const res = await directMessageService.getConversations();
      set({ conversations: res.data.data, conversationsLoading: false });
    } catch (err) {
      console.error('Failed to fetch DM conversations', err);
      set({ conversationsLoading: false });
    }
  },

  fetchMessages: async (receiverId) => {
    const previous = new Set(get().messages.map((m) => m.id));
    set({
      messages: get().activeChatReceiverId === receiverId ? get().messages : [],
      messagesLoading: true,
      dmError: null,
      activeChatReceiverId: receiverId,
      replyingTo: null,
      editingMessage: null,
    });
    try {
      const res = await directMessageService.getMessages(receiverId);
      const msgs = (res.data.data || []).map((m) => ({
        ...m,
        status: m.status || 'read',
      }));
      if (get().activeChatReceiverId !== receiverId) return;
      const ids = new Set(msgs.map((m) => m.id));
      set((state) => ({
        messages: [
          ...msgs,
          ...state.messages.filter(
            (m) =>
              !ids.has(m.id) &&
              (m.status === 'sending' ||
                m.status === 'failed' ||
                (!previous.has(m.id) && m.id > (msgs.at(-1)?.id ?? 0))),
          ),
        ],
        messagesLoading: false,
      }));

      set((state) => ({
        conversations: state.conversations.map((c) => (c.id === receiverId ? { ...c, unread_count: 0 } : c)),
      }));
    } catch (err) {
      if (get().activeChatReceiverId !== receiverId) return;
      console.error('Failed to fetch DM messages', err);
      set({ dmError: 'Failed to load chat history.', messagesLoading: false });
    }
  },

  sendMessage: async (content, mediaFile = null, mediaType = null, guest = null, replyTo = null) => {
    const { activeChatReceiverId } = get();
    if (!activeChatReceiverId) return false;

    const tempId = `temp-dm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimisticMsg = {
      id: tempId,
      _tempId: tempId,
      content: content || '',
      media_url: mediaFile ? URL.createObjectURL(mediaFile) : null,
      media_type: mediaType,
      media_name: mediaFile?.name || null,
      sender_id: guest?.id,
      receiver_id: activeChatReceiverId,
      sender: guest || { id: 0, nickname: 'You' },
      created_at: new Date().toISOString(),
      status: 'sending',
      reply_to: replyTo
        ? { id: replyTo.id, nickname: (replyTo.sender || replyTo.guest)?.nickname, content: replyTo.content }
        : null,
      _retryPayload: { content, mediaFile, mediaType, replyTo },
    };

    set((state) => ({
      messages: [...state.messages, optimisticMsg],
      uploadProgress: mediaFile ? 0 : null,
      dmError: null,
    }));

    try {
      const res = await directMessageService.sendMessage(
        activeChatReceiverId,
        content,
        mediaFile,
        mediaType,
        (pct) => set({ uploadProgress: pct }),
        replyTo?.id,
      );
      const serverMsg = {
        ...res.data.data,
        status: 'sent',
        reply_to: optimisticMsg.reply_to,
        media_name: optimisticMsg.media_name,
      };

      set((state) => {
        if (state.activeChatReceiverId !== activeChatReceiverId) return { uploadProgress: null };
        const withoutTemp = state.messages.filter((m) => m.id !== tempId);
        const alreadyExists = withoutTemp.some((m) => m.id === serverMsg.id);
        return {
          messages: alreadyExists
            ? withoutTemp.map((m) => (m.id === serverMsg.id ? { ...m, ...serverMsg } : m))
            : [...withoutTemp, serverMsg],
          uploadProgress: null,
        };
      });

      get().fetchConversations();
      return true;
    } catch (err) {
      const errors = err.response?.data?.errors;
      const errMsg =
        errors?.content?.[0] ||
        errors?.media?.[0] ||
        err.response?.data?.message ||
        'Failed to send message.';
      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === tempId ? { ...m, status: 'failed', _error: errMsg } : m,
        ),
        uploadProgress: null,
      }));
      return false;
    }
  },

  retryMessage: async (tempId, guest) => {
    const msg = get().messages.find((m) => m.id === tempId);
    if (!msg || !msg._retryPayload) return false;
    const { content, mediaFile, mediaType, replyTo } = msg._retryPayload;
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== tempId),
    }));
    return get().sendMessage(content, mediaFile, mediaType, guest, replyTo);
  },

  dismissFailedMessage: (tempId) => {
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== tempId),
    }));
  },

  applyMessageEdit: (msgId, newContent) => {
    set((state) => ({
      messages: state.messages.map((m) => (m.id === msgId ? { ...m, content: newContent, edited: true } : m)),
    }));
  },

  applyMessageDelete: (msgId) => {
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== msgId),
    }));
  },

  addIncomingMessage: (message, refresh = true) => {
    const { activeChatReceiverId } = get();
    const messageSenderId = parseInt(message.sender_id, 10);
    const messageReceiverId = parseInt(message.receiver_id, 10);
    const currentActiveId = activeChatReceiverId ? parseInt(activeChatReceiverId, 10) : null;

    if (messageSenderId === currentActiveId || messageReceiverId === currentActiveId) {
      set((state) => {
        if (state.messages.some((m) => m.id === message.id)) {
          return state;
        }
        return { messages: [...state.messages, { ...message, status: 'delivered' }] };
      });
    }

    if (refresh) get().fetchConversations();
  },

  setActiveChatReceiverId: (id) => {
    set({ activeChatReceiverId: id, messages: [], dmError: null, replyingTo: null, editingMessage: null });
  },

  clearActiveChat: () => {
    set({ activeChatReceiverId: null, messages: [], dmError: null, replyingTo: null, editingMessage: null });
  },
}));

export default useDirectMessageStore;
