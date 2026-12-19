import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Users,
  Shield,
  MessageSquare,
  AlertCircle,
  Plus,
  X,
  Check,
  Lock,
  EyeOff,
  Clock,
  MessageCircle,
  ChevronLeft,
  Phone,
  Video,
  Search,
  Pin,
  Bell,
  BellOff,
  Link2,
  ArrowDown,
  Upload,
  Hash,
  Home,
} from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import useChatStore from '../store/useChatStore';
import useDirectMessageStore from '../store/useDirectMessageStore';
import getEcho from '../utils/echo';
import Avatar from '../components/Avatar';
import CallOverlay, { IncomingCallToast } from '../components/CallOverlay';
import MessageBubble from '../components/chat/MessageBubble';
import ChatInput from '../components/chat/ChatInput';
import {
  CreateRoomModal,
  InviteModal,
  PasscodeModal,
  RequestAccessModal,
  SearchAndPinnedModal,
} from '../components/chat/ChatModals';

const VIRTUAL_WINDOW_STEP = 60;

function getDateLabel(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today - target) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function ChatSkeleton() {
  return (
    <div className="space-y-4 p-4 animate-pulse" aria-label="Loading messages">
      {[false, true, false, false, true].map((own, idx) => (
        <div key={idx} className={`flex items-end gap-2 ${own ? 'justify-end' : 'justify-start'}`}>
          {!own && <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />}
          <div
            className={`h-11 rounded-2xl bg-slate-200 dark:bg-slate-800 ${
              idx % 2 === 0 ? 'w-52' : 'w-36'
            }`}
          />
        </div>
      ))}
    </div>
  );
}

export default function Chat() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { guest, token, openUserProfile } = useAuthStore();

  const {
    messages,
    onlineUsers,
    typingUsers,
    groups,
    activeGroupId,
    fetchMessages,
    fetchGroups,
    createGroup,
    joinGroup,
    setActiveGroupId,
    sendMessage,
    retryMessage,
    dismissFailedMessage,
    editMessage,
    deleteMessage,
    togglePinMessage,
    flushOfflineQueue,
    applyMessageEdit,
    applyMessageDelete,
    applyMessagePin,
    addMessage,
    setOnlineUsers,
    addOnlineUser,
    removeOnlineUser,
    setUserTyping,
    loading,
    error,
    uploadProgress,
    pendingRequests,
    fetchPendingRequests,
    resolveRequest,
    notificationsMuted,
    toggleNotificationsMuted,
    incrementUnreadTotal,
    clearUnreadTotal,
    replyingTo,
    setReplyingTo,
    editingMessage,
    setEditingMessage,
  } = useChatStore();

  const {
    conversations,
    activeChatReceiverId,
    messages: dmMessages,
    conversationsLoading,
    messagesLoading: dmMessagesLoading,
    dmError,
    uploadProgress: dmUploadProgress,
    replyingTo: dmReplyingTo,
    setReplyingTo: setDmReplyingTo,
    editingMessage: dmEditingMessage,
    setEditingMessage: setDmEditingMessage,
    fetchConversations,
    fetchMessages: fetchDmMessages,
    sendMessage: sendDirectMessage,
    retryMessage: retryDmMessage,
    dismissFailedMessage: dismissDmFailedMessage,
    applyMessageEdit: applyDmEdit,
    applyMessageDelete: applyDmDelete,
    addIncomingMessage,
    setActiveChatReceiverId,
  } = useDirectMessageStore();

  // Navigation & layout state
  const [activeLeftTab, setActiveLeftTab] = useState(() => (activeChatReceiverId ? 'dms' : 'channels'));
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [mobileView, setMobileView] = useState('chat'); // 'list' | 'chat'
  const [showMembersDrawer, setShowMembersDrawer] = useState(false);
  const [activeRightTab, setActiveRightTab] = useState('members');

  // Input & media state
  const [text, setText] = useState(()=>searchParams.get('share')||'');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [fileType, setFileType] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);

  // Scroll, virtualization & jump-to-latest state
  const scrollContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [unreadWhileScrolled, setUnreadWhileScrolled] = useState(0);
  const [visibleCount, setVisibleCount] = useState(VIRTUAL_WINDOW_STEP);
  const [highlightedMsgId, setHighlightedMsgId] = useState(null);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupVisibility, setNewGroupVisibility] = useState('public');
  const [newGroupPasscode, setNewGroupPasscode] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [passcodeValue, setPasscodeValue] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [pendingJoinGroupId, setPendingJoinGroupId] = useState(null);
  const [showRequestConfirmModal, setShowRequestConfirmModal] = useState(false);
  const [pendingRequestGroupId, setPendingRequestGroupId] = useState(null);
  const [searchPinnedModal, setSearchPinnedModal] = useState({ open: false, mode: 'search' });

  // Call states
  const [callState, setCallState] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);

  const isDmMode = Boolean(activeChatReceiverId);
  const currentMessages = isDmMode ? dmMessages : messages;
  const currentReply = isDmMode ? dmReplyingTo : replyingTo;
  const currentEdit = isDmMode ? dmEditingMessage : editingMessage;
  const currentUploadProgress = isDmMode ? dmUploadProgress : uploadProgress;
  const pinnedIds = useMemo(
    () => currentMessages.filter((m) => Boolean(m.pinned_at)).map((m) => m.id),
    [currentMessages]
  );

  // Toast helper
  const notifyToast = useCallback((title, message, type = 'success') => {
    window.dispatchEvent(new CustomEvent('app-toast', { detail: { title, message, type } }));
  }, []);

  // Clear unread tab badge when viewing chat
  useEffect(() => {
    clearUnreadTotal();
  }, [activeGroupId, activeChatReceiverId, clearUnreadTotal]);

  // Handle ?room=<id> invite links
  useEffect(() => {
    const roomParam = searchParams.get('room');
    if (roomParam && groups.length > 0) {
      const targetId = parseInt(roomParam, 10);
      const found = groups.find((g) => g.id === targetId);
      if (found) {
        setActiveChatReceiverId(null);
        setActiveGroupId(targetId);
      }
      searchParams.delete('room');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, groups, setActiveChatReceiverId, setActiveGroupId]);

  // Fetch initial group list and messages
  useEffect(() => {
    fetchGroups();
    if (!activeChatReceiverId) {
      fetchMessages();
    }
  }, [fetchGroups, fetchMessages, activeGroupId, activeChatReceiverId]);

  useEffect(() => {
    if (guest) {
      fetchConversations();
    }
  }, [guest, fetchConversations]);

  const resetConversationUi = useCallback(() => {
    setVisibleCount(VIRTUAL_WINDOW_STEP);
    setUnreadWhileScrolled(0);
    setIsNearBottom(true);
  }, []);

  // Derive screen-reader announcement from latest incoming message
  const srAnnouncement = useMemo(() => {
    if (currentMessages.length === 0) return '';
    const latest = currentMessages[currentMessages.length - 1];
    const authorId = (latest?.sender || latest?.guest)?.id;
    if (authorId === guest?.id) return '';
    const authorName = (latest?.sender || latest?.guest)?.nickname || 'Someone';
    return `New message from ${authorName}: ${latest?.content || 'Attachment'}`;
  }, [currentMessages, guest?.id]);

  // Check if active group requires creator moderation tab
  const currentGroup = groups.find((g) => g.id === activeGroupId);
  const showModerationTab =
    activeGroupId &&
    currentGroup?.type === 'private' &&
    currentGroup?.created_by === guest?.id;

  useEffect(() => {
    if (showModerationTab) {
      fetchPendingRequests(activeGroupId);
    }
  }, [activeGroupId, showModerationTab, fetchPendingRequests]);

  // Scroll handling & virtualization
  const scrollToBottom = useCallback((behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
    setUnreadWhileScrolled(0);
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 120;
    setIsNearBottom(nearBottom);
    if (nearBottom) {
      setUnreadWhileScrolled(0);
    }

    // Load older virtualized messages when scrolled near top
    if (el.scrollTop < 60 && visibleCount < currentMessages.length) {
      const prevHeight = el.scrollHeight;
      setVisibleCount((prev) => Math.min(currentMessages.length, prev + VIRTUAL_WINDOW_STEP));
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight - prevHeight;
        }
      });
    }
  }, [visibleCount, currentMessages.length]);

  const prevCountRef = useRef(currentMessages.length);
  useEffect(() => {
    const newCount = currentMessages.length;
    if (newCount > prevCountRef.current) {
      const latest = currentMessages[newCount - 1];
      const isFromOther = (latest?.sender?.id || latest?.guest?.id) !== guest?.id;

      if (isFromOther && (document.hidden || !isNearBottom)) {
        incrementUnreadTotal();
      }

      if (isNearBottom || !isFromOther) {
        requestAnimationFrame(() => scrollToBottom('smooth'));
      } else {
        setUnreadWhileScrolled((prev) => prev + (newCount - prevCountRef.current));
      }
    }
    prevCountRef.current = newCount;
  }, [currentMessages, guest?.id, isNearBottom, scrollToBottom, incrementUnreadTotal]);

  // Flush IndexedDB offline queue on mount & when network returns
  useEffect(() => {
    flushOfflineQueue(guest);
    const handleOnline = () => {
      flushOfflineQueue(guest);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [flushOfflineQueue, guest]);

  // Echo bindings for active room
  useEffect(() => {
    const echo = getEcho(token);
    if (!echo) return;

    const channelName = activeGroupId ? `group-chat.${activeGroupId}` : 'chat';
    echo
      .join(channelName)
      .here((users) => setOnlineUsers(users))
      .joining((user) => addOnlineUser(user))
      .leaving((user) => removeOnlineUser(user.id))
      .listen('ChatMessageSent', (data) => addMessage(data))
      .listen('MessageUpdated', (data) => applyMessageEdit(data.id, data.content, data.edited_at))
      .listen('MessageDeleted', (data) => applyMessageDelete(data.id))
      .listen('MessagePinned', (data) => applyMessagePin(data.id, data.pinned_at))
      .listenForWhisper('typing', (data) => setUserTyping(data.userId, data.nickname, data.isTyping));

    return () => {
      echo.leave(channelName);
    };
  }, [
    token,
    activeGroupId,
    setOnlineUsers,
    addOnlineUser,
    removeOnlineUser,
    addMessage,
    setUserTyping,
    applyMessageEdit,
    applyMessageDelete,
    applyMessagePin,
  ]);

  // Echo bindings for direct messages + calls
  useEffect(() => {
    if (!token || !guest) return;
    const echo = getEcho(token);
    if (!echo) return;

    const dmChannelName = `direct-chat.${guest.id}`;
    echo
      .private(dmChannelName)
      .listen('DirectMessageSent', (data) => {
        addIncomingMessage(data);
        if (document.hidden) incrementUnreadTotal();
      })
      .listenForWhisper('message-edited', (data) => applyDmEdit(data.id, data.content))
      .listenForWhisper('message-deleted', (data) => applyDmDelete(data.id))
      .listenForWhisper('incoming-call', (data) => {
        if (data.callerId === guest.id) return;
        setIncomingCall(data);
      });

    return () => {
      echo.leave(dmChannelName);
    };
  }, [token, guest, addIncomingMessage, applyDmEdit, applyDmDelete, incrementUnreadTotal]);

  // Call handlers
  const startCall = useCallback(
    (type) => {
      if (!activeChatReceiverId) return;
      const echo = getEcho(token);
      if (!echo) return;
      const recipient = conversations.find((c) => c.id === activeChatReceiverId);

      echo.private(`direct-chat.${activeChatReceiverId}`).whisper('incoming-call', {
        callerId: guest.id,
        callerNickname: guest.nickname,
        callerAvatar: guest.avatar_url,
        type,
      });

      setCallState({
        active: true,
        type,
        isIncoming: false,
        receiverId: activeChatReceiverId,
        receiverNickname: recipient?.nickname || 'User',
        receiverAvatar: recipient?.avatar_url,
      });
    },
    [activeChatReceiverId, token, guest, conversations]
  );

  const acceptIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    setCallState({
      active: true,
      type: incomingCall.type,
      isIncoming: true,
      callerId: incomingCall.callerId,
      callerNickname: incomingCall.callerNickname,
      callerAvatar: incomingCall.callerAvatar,
    });
    setIncomingCall(null);
  }, [incomingCall]);

  const declineIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    const echo = getEcho(token);
    if (echo) {
      const [a, b] = [guest.id, incomingCall.callerId].sort((x, y) => x - y);
      echo.private(`call-signal.${a}.${b}`).whisper('call-end', {});
    }
    setIncomingCall(null);
  }, [incomingCall, token, guest]);

  const handleCallEnd = useCallback(() => setCallState(null), []);

  // Typing whisper
  const sendTypingStatus = (typing) => {
    if (isDmMode) return;
    const echo = getEcho(token);
    if (!echo || !guest) return;
    const channelName = activeGroupId ? `group-chat.${activeGroupId}` : 'chat';
    try {
      echo.join(channelName).whisper('typing', {
        userId: guest.id,
        nickname: guest.nickname,
        isTyping: typing,
      });
    } catch {
      // ignore
    }
  };

  const handleTextChange = (e) => {
    const val = e.target.value;
    setText(val);

    if (!isTyping && val.trim()) {
      setIsTyping(true);
      sendTypingStatus(true);
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      sendTypingStatus(false);
    }, 2000);
  };

  // File selection & drag-and-drop
  const processSelectedFile = (file) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      notifyToast('File too large', 'Maximum file size is 15 MB.', 'error');
      return;
    }

    setSelectedFile(file);
    if (file.type.startsWith('video/')) {
      setFileType('video');
      setFilePreview(URL.createObjectURL(file));
    } else if (file.type.startsWith('image/')) {
      setFileType('image');
      setFilePreview(URL.createObjectURL(file));
    } else {
      setFileType('file');
      setFilePreview(null);
    }
  };

  const handleFileChange = (e) => {
    processSelectedFile(e.target.files?.[0]);
  };

  const clearFileSelection = () => {
    setSelectedFile(null);
    if (filePreview) URL.revokeObjectURL(filePreview);
    setFilePreview(null);
    setFileType(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processSelectedFile(file);
  };

  // Voice recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], `voice_${Date.now()}.webm`, { type: 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());

        setUploading(true);
        if (isDmMode) {
          await sendDirectMessage('', audioFile, 'voice', guest, currentReply);
          setDmReplyingTo(null);
        } else {
          await sendMessage('', audioFile, 'voice', guest, currentReply);
          setReplyingTo(null);
        }
        setUploading(false);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      notifyToast('Microphone unavailable', 'Please allow microphone access to record voice notes.', 'error');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(recordingTimerRef.current);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream?.getTracks().forEach((t) => t.stop());
      setIsRecording(false);
      clearInterval(recordingTimerRef.current);
    }
  };

  // Submit message or save edit
  const handleSend = async (e) => {
    e?.preventDefault?.();
    if (uploading) return;

    if (currentEdit) {
      if (!text.trim()) return;
      const trimmed = text.trim();
      if (isDmMode) {
        applyDmEdit(currentEdit.id, trimmed);
        setDmEditingMessage(null);
      } else {
        await editMessage(currentEdit.id, trimmed);
        setEditingMessage(null);
      }
      setText('');
      return;
    }

    if (!text.trim() && !selectedFile) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    sendTypingStatus(false);

    const contentToSend = text.trim();
    const fileToSend = selectedFile;
    const typeToSend = fileType;
    const replyTarget = currentReply;

    setText('');
    clearFileSelection();
    if (isDmMode) setDmReplyingTo(null);
    else setReplyingTo(null);

    setUploading(true);
    if (isDmMode) {
      await sendDirectMessage(contentToSend, fileToSend, typeToSend, guest, replyTarget);
    } else {
      await sendMessage(contentToSend, fileToSend, typeToSend, guest, replyTarget);
    }
    setUploading(false);
  };

  const handleDeleteMessage = (msgId) => {
    if (isDmMode) {
      applyDmDelete(msgId);
    } else {
      deleteMessage(msgId);
    }
  };

  const handleJumpToMessage = (msgId) => {
    const idx = currentMessages.findIndex((m) => m.id === msgId);
    if (idx !== -1 && currentMessages.length - idx > visibleCount) {
      setVisibleCount(currentMessages.length - idx + 10);
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(`msg-${msgId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMsgId(msgId);
        setTimeout(() => setHighlightedMsgId(null), 1800);
      }
    });
  };

  // Room switching & joining
  const handleRoomClick = async (groupId) => {
    setActiveChatReceiverId(null);
    setMobileView('chat');
    resetConversationUi();
    if (groupId === null) {
      setActiveGroupId(null);
      return;
    }

    const group = groups.find((g) => g.id === groupId);
    if (!group) return;

    if (group.is_member) {
      setActiveGroupId(groupId);
      return;
    }

    if (group.type === 'passcode') {
      setPendingJoinGroupId(groupId);
      setPasscodeValue('');
      setPasscodeError('');
      setShowPasscodeModal(true);
    } else if (group.type === 'private') {
      if (group.request_status === 'pending') {
        notifyToast('Request pending', 'Waiting for the room creator to approve your request.', 'success');
      } else {
        setPendingRequestGroupId(groupId);
        setShowRequestConfirmModal(true);
      }
    } else {
      const res = await joinGroup(groupId);
      if (res.success) {
        setActiveGroupId(groupId);
      } else {
        notifyToast('Could not join room', res.error || 'Failed to join room.', 'error');
      }
    }
  };

  const handlePasscodeSubmit = async (e) => {
    e.preventDefault();
    if (!passcodeValue.trim() || !pendingJoinGroupId) return;
    setPasscodeError('');
    const res = await joinGroup(pendingJoinGroupId, passcodeValue);
    if (res.success) {
      setShowPasscodeModal(false);
      setActiveGroupId(pendingJoinGroupId);
      setPendingJoinGroupId(null);
    } else {
      setPasscodeError(res.error || 'Invalid passcode.');
    }
  };

  const handleRequestConfirmSubmit = async () => {
    if (!pendingRequestGroupId) return;
    const res = await joinGroup(pendingRequestGroupId);
    setShowRequestConfirmModal(false);
    setPendingRequestGroupId(null);
    if (res.success) {
      notifyToast('Request sent', res.message || 'Your join request has been submitted.');
    } else {
      notifyToast('Request failed', res.error || 'Failed to submit request.', 'error');
    }
  };

  const handleCreateGroupSubmit = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const group = await createGroup(newGroupName.trim(), newGroupVisibility, newGroupPasscode);
    if (group) {
      setNewGroupName('');
      setNewGroupVisibility('public');
      setNewGroupPasscode('');
      setShowCreateModal(false);
      setActiveChatReceiverId(null);
      setActiveGroupId(group.id);
      setMobileView('chat');
    }
  };

  // Virtualized slice + grouping + date separators
  const visibleMessages = useMemo(() => {
    if (currentMessages.length <= visibleCount) return currentMessages;
    return currentMessages.slice(currentMessages.length - visibleCount);
  }, [currentMessages, visibleCount]);

  const activeDmRecipient = activeChatReceiverId
    ? conversations.find((c) => c.id === activeChatReceiverId)
    : null;

  const activeRoomName = isDmMode
    ? activeDmRecipient?.nickname || 'Direct Message'
    : activeGroupId
    ? currentGroup?.name || 'Room'
    : 'Global Room';

  const typingList = Object.values(typingUsers);

  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(sidebarQuery.trim().toLowerCase())
  );
  const filteredConversations = conversations.filter((c) =>
    c.nickname.toLowerCase().includes(sidebarQuery.trim().toLowerCase())
  );

  return (
    <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-4 min-h-0 h-full">
      {/* Screen-reader live region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {srAnnouncement}
      </div>

      {/* ── LEFT PANE: Chat List Sidebar (Desktop: 4 cols, Mobile: full when mobileView === 'list') ── */}
      <aside
        aria-label="Conversations"
        className={`${
          mobileView === 'list' ? 'flex' : 'hidden md:flex'
        } md:col-span-4 flex-col surface-card sm:rounded-2xl overflow-hidden min-h-0 h-full`}
      >
        {/* Mobile Top Bar for List View */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 md:hidden">
          <div className="flex items-center gap-2">
            <Link
              to="/"
              aria-label="Back to Feed"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <Home size={18} />
            </Link>
            <h1 className="font-bold text-slate-900 dark:text-slate-100 text-base">Chats</h1>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            aria-label="Create room"
            className="btn-primary py-1.5 px-3 text-xs"
          >
            <Plus size={14} />
            <span>New Room</span>
          </button>
        </div>

        {/* Channels / DMs Switcher */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex-1 grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveLeftTab('channels')}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeLeftTab === 'channels'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Rooms
              </button>
              <button
                type="button"
                onClick={() => setActiveLeftTab('dms')}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeLeftTab === 'dms'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <span>Direct</span>
                {conversations.some((c) => c.unread_count > 0) && (
                  <span className="w-2 h-2 rounded-full bg-red-600" aria-label="Unread direct messages" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              aria-label="Create new room"
              title="Create new room"
              className="hidden md:flex w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Plus size={18} />
            </button>
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder={activeLeftTab === 'channels' ? 'Filter rooms...' : 'Filter direct messages...'}
              aria-label="Filter conversations"
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        {/* Rooms / DMs List */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {activeLeftTab === 'channels' ? (
            <>
              <button
                type="button"
                onClick={() => handleRoomClick(null)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                  activeGroupId === null && !isDmMode
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Hash size={16} className="shrink-0 opacity-80" />
                  <span className="truncate">Global Room</span>
                </span>
              </button>

              {filteredGroups.map((group) => {
                const isActive = activeGroupId === group.id && !isDmMode;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => handleRoomClick(group.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Hash size={16} className="shrink-0 opacity-80" />
                      <span className="truncate">{group.name}</span>
                      {!group.is_member && group.type !== 'public' && (
                        group.type === 'passcode' ? (
                          <Lock size={12} className="shrink-0 opacity-75" />
                        ) : group.request_status === 'pending' ? (
                          <Clock size={12} className="shrink-0 opacity-75" />
                        ) : (
                          <EyeOff size={12} className="shrink-0 opacity-75" />
                        )
                      )}
                    </span>
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-md shrink-0 ${
                        isActive ? 'bg-indigo-700 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {group.members_count || 1}
                    </span>
                  </button>
                );
              })}
            </>
          ) : conversationsLoading ? (
            <div className="space-y-2 p-2 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-slate-200 dark:bg-slate-800" />
              ))}
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-slate-500 dark:text-slate-400 space-y-2">
              <MessageCircle size={28} />
              <p className="text-xs font-medium">
                No direct messages yet. Click a member&apos;s name to start a conversation.
              </p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isActive = activeChatReceiverId === conv.id;
              const unread = conv.unread_count || 0;
              const previewText = conv.last_message
                ? conv.last_message.content ||
                  (conv.last_message.media_type === 'image'
                    ? 'Image attachment'
                    : conv.last_message.media_type === 'video'
                    ? 'Video attachment'
                    : conv.last_message.media_type === 'voice'
                    ? 'Voice message'
                    : 'File attachment')
                : 'No messages yet';

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    fetchDmMessages(conv.id);
                    setMobileView('chat');
                    resetConversationUi();
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer flex items-center gap-3 ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <Avatar name={conv.nickname} avatarUrl={conv.avatar_url} size="sm" status="online" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{conv.nickname}</p>
                    <p
                      className={`text-xs truncate ${
                        isActive ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {previewText}
                    </p>
                  </div>
                  {unread > 0 && !isActive && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* ── RIGHT PANE: Active Conversation (Desktop: 8 cols, Mobile: full when mobileView === 'chat') ── */}
      <section
        aria-label="Active conversation"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`${
          mobileView === 'chat' ? 'flex' : 'hidden md:flex'
        } md:col-span-8 flex-col surface-card sm:rounded-2xl overflow-hidden min-h-0 h-full relative`}
      >
        {/* Drag & Drop Overlay */}
        {isDragging && (
          <div className="absolute inset-0 z-40 bg-indigo-600/90 text-white flex flex-col items-center justify-center gap-2 pointer-events-none">
            <Upload size={36} />
            <p className="text-sm font-bold">Drop file to attach</p>
          </div>
        )}

        {/* Sticky Conversation Header */}
        <header className="sticky top-0 z-20 px-3 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile Back Button */}
            <button
              type="button"
              onClick={() => setMobileView('list')}
              aria-label="Back to conversations"
              className="md:hidden p-2 -ml-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ChevronLeft size={20} />
            </button>

            {isDmMode && activeDmRecipient ? (
              <Avatar
                name={activeDmRecipient.nickname}
                avatarUrl={activeDmRecipient.avatar_url}
                size="md"
                status="online"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Hash size={18} />
              </div>
            )}

            <div className="min-w-0">
              <h1 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base truncate">
                {activeRoomName}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                {isDmMode ? 'Direct message' : `${onlineUsers.length} online`}
              </p>
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchPinnedModal({ open: true, mode: 'search' })}
              aria-label="Search messages"
              title="Search messages"
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <Search size={17} />
            </button>

            <button
              type="button"
              onClick={() => setSearchPinnedModal({ open: true, mode: 'pinned' })}
              aria-label="Pinned messages"
              title="Pinned messages"
              className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <Pin size={17} />
              {pinnedIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-600" />
              )}
            </button>

            {!isDmMode && (
              <button
                type="button"
                onClick={() => setShowInviteModal(true)}
                aria-label="Copy room invite link"
                title="Invite link"
                className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <Link2 size={17} />
              </button>
            )}

            <button
              type="button"
              onClick={toggleNotificationsMuted}
              aria-label={notificationsMuted ? 'Unmute notifications' : 'Mute notifications'}
              title={notificationsMuted ? 'Notifications muted' : 'Mute notifications'}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              {notificationsMuted ? <BellOff size={17} /> : <Bell size={17} />}
            </button>

            {isDmMode ? (
              <>
                <button
                  type="button"
                  onClick={() => startCall('voice')}
                  aria-label="Start voice call"
                  title="Voice call"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-400 cursor-pointer"
                >
                  <Phone size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => startCall('video')}
                  aria-label="Start video call"
                  title="Video call"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-400 cursor-pointer"
                >
                  <Video size={17} />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowMembersDrawer(true)}
                aria-label="View online members"
                title="Members"
                className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <Users size={17} />
                {pendingRequests.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-red-600" />
                )}
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Messages Area */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          role="log"
          aria-label="Messages"
          className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 min-h-0"
        >
          {(isDmMode ? dmError : error) ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400 flex items-center justify-center">
                <AlertCircle size={24} />
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isDmMode ? dmError : error}
              </p>
              <button
                type="button"
                onClick={() => (isDmMode ? fetchDmMessages(activeChatReceiverId) : fetchMessages())}
                className="btn-ghost text-xs"
              >
                Try Again
              </button>
            </div>
          ) : (isDmMode ? dmMessagesLoading : loading) ? (
            <ChatSkeleton />
          ) : visibleMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <MessageSquare size={24} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  No messages yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Send a message below to start the conversation.
                </p>
              </div>
            </div>
          ) : (
            <>
              {currentMessages.length > visibleMessages.length && (
                <div className="flex justify-center pb-3">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) =>
                        Math.min(currentMessages.length, prev + VIRTUAL_WINDOW_STEP)
                      )
                    }
                    className="btn-ghost text-xs py-1 px-3"
                  >
                    Load earlier messages ({currentMessages.length - visibleMessages.length} more)
                  </button>
                </div>
              )}

              {visibleMessages.map((msg, index) => {
                const prev = index > 0 ? visibleMessages[index - 1] : null;
                const next = index < visibleMessages.length - 1 ? visibleMessages[index + 1] : null;

                const currentAuthorId = (msg.sender || msg.guest)?.id;
                const prevAuthorId = prev ? (prev.sender || prev.guest)?.id : null;
                const nextAuthorId = next ? (next.sender || next.guest)?.id : null;

                const currentDate = getDateLabel(msg.created_at);
                const prevDate = prev ? getDateLabel(prev.created_at) : null;
                const showDateSeparator = currentDate && currentDate !== prevDate;

                const withinFiveMinPrev =
                  prev &&
                  Math.abs(new Date(msg.created_at) - new Date(prev.created_at)) < 5 * 60 * 1000;
                const withinFiveMinNext =
                  next &&
                  Math.abs(new Date(next.created_at) - new Date(msg.created_at)) < 5 * 60 * 1000;

                const isFirstInGroup =
                  showDateSeparator || !prev || prevAuthorId !== currentAuthorId || !withinFiveMinPrev;
                const isLastInGroup =
                  !next ||
                  getDateLabel(next.created_at) !== currentDate ||
                  nextAuthorId !== currentAuthorId ||
                  !withinFiveMinNext;

                const isOwn = currentAuthorId === guest?.id;

                return (
                  <React.Fragment key={msg.id}>
                    {showDateSeparator && (
                      <div className="flex items-center justify-center my-4" role="separator">
                        <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {currentDate}
                        </span>
                      </div>
                    )}

                    <MessageBubble
                      msg={msg}
                      isOwn={isOwn}
                      isFirstInGroup={isFirstInGroup}
                      isLastInGroup={isLastInGroup}
                      isPinned={Boolean(msg.pinned_at)}
                      highlight={highlightedMsgId === msg.id}
                      onReply={(m) => (isDmMode ? setDmReplyingTo(m) : setReplyingTo(m))}
                      onPin={(id) => (!isDmMode ? togglePinMessage(id) : null)}
                      onEdit={(m) => {
                        if (isDmMode) setDmEditingMessage(m);
                        else setEditingMessage(m);
                        setText(m.content || '');
                      }}
                      onDelete={handleDeleteMessage}
                      onRetry={(id) => (isDmMode ? retryDmMessage(id, guest) : retryMessage(id, guest))}
                      onDismissFailed={(id) =>
                        isDmMode ? dismissDmFailedMessage(id) : dismissFailedMessage(id)
                      }
                      onAuthorClick={(id) => openUserProfile(id)}
                    />
                  </React.Fragment>
                );
              })}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Jump to Latest Button */}
        {!isNearBottom && (
          <div className="absolute bottom-20 right-4 z-20">
            <button
              type="button"
              onClick={() => scrollToBottom('smooth')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md cursor-pointer"
            >
              <ArrowDown size={14} />
              <span>Jump to latest</span>
              {unreadWhileScrolled > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white text-indigo-700 text-[10px] font-bold">
                  {unreadWhileScrolled}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Typing Indicator */}
        {!isDmMode && typingList.length > 0 && (
          <div className="px-4 py-1 text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 shrink-0">
            <span className="font-semibold">{typingList.join(', ')}</span>{' '}
            {typingList.length === 1 ? 'is' : 'are'} typing...
          </div>
        )}

        {/* Input Bar */}
        <ChatInput
          text={text}
          onTextChange={handleTextChange}
          onSubmit={handleSend}
          selectedFile={selectedFile}
          filePreview={filePreview}
          fileType={fileType}
          onFileSelect={handleFileChange}
          onClearFile={clearFileSelection}
          uploadProgress={currentUploadProgress}
          isRecording={isRecording}
          recordingSeconds={recordingSeconds}
          onStartRecording={startRecording}
          onCancelRecording={cancelRecording}
          onStopRecording={stopRecording}
          replyingTo={currentReply}
          onCancelReply={() => (isDmMode ? setDmReplyingTo(null) : setReplyingTo(null))}
          editingMessage={currentEdit}
          onCancelEdit={() => {
            if (isDmMode) setDmEditingMessage(null);
            else setEditingMessage(null);
            setText('');
          }}
          disabled={uploading}
        />
      </section>

      {/* ── Members & Moderation Slide-over Drawer ── */}
      {showMembersDrawer && !isDmMode && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50" role="dialog" aria-modal="true" aria-label="Room members">
          <div className="w-80 max-w-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                <Users size={16} className="text-indigo-600" />
                <span>Online Members ({onlineUsers.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowMembersDrawer(false)}
                aria-label="Close members drawer"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {showModerationTab && (
              <div className="flex border-b border-slate-200 dark:border-slate-800 mt-2">
                <button
                  type="button"
                  onClick={() => setActiveRightTab('members')}
                  className={`flex-1 py-2 text-xs font-semibold border-b-2 cursor-pointer ${
                    activeRightTab === 'members'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-500'
                  }`}
                >
                  Members
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRightTab('requests')}
                  className={`flex-1 py-2 text-xs font-semibold border-b-2 cursor-pointer ${
                    activeRightTab === 'requests'
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-500'
                  }`}
                >
                  Requests ({pendingRequests.length})
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto py-3 space-y-1.5">
              {activeRightTab === 'members' ? (
                onlineUsers.map((user) => {
                  const isSelf = user.id === guest?.id;
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => {
                        setShowMembersDrawer(false);
                        openUserProfile(user.id);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                    >
                      <Avatar name={user.nickname} avatarUrl={user.avatar_url} size="sm" status="online" />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate flex-1">
                        {user.nickname} {isSelf && '(You)'}
                      </span>
                      {user.is_admin && <Shield size={13} className="text-indigo-600 shrink-0" />}
                    </button>
                  );
                })
              ) : pendingRequests.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">No pending requests.</p>
              ) : (
                pendingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <Avatar name={req.guest?.nickname} avatarUrl={req.guest?.avatar_url} size="xs" />
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {req.guest?.nickname}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => resolveRequest(activeGroupId, req.id, 'approved')}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check size={12} /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveRequest(activeGroupId, req.id, 'rejected')}
                        className="flex-1 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateRoomModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        name={newGroupName}
        setName={setNewGroupName}
        visibility={newGroupVisibility}
        setVisibility={setNewGroupVisibility}
        passcode={newGroupPasscode}
        setPasscode={setNewGroupPasscode}
        onSubmit={handleCreateGroupSubmit}
      />

      <InviteModal
        open={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        roomName={activeRoomName}
        roomId={activeGroupId}
      />

      <PasscodeModal
        open={showPasscodeModal}
        onClose={() => setShowPasscodeModal(false)}
        value={passcodeValue}
        setValue={setPasscodeValue}
        error={passcodeError}
        onSubmit={handlePasscodeSubmit}
      />

      <RequestAccessModal
        open={showRequestConfirmModal}
        onClose={() => setShowRequestConfirmModal(false)}
        onConfirm={handleRequestConfirmSubmit}
      />

      <SearchAndPinnedModal
        open={searchPinnedModal.open}
        onClose={() => setSearchPinnedModal({ ...searchPinnedModal, open: false })}
        mode={searchPinnedModal.mode}
        messages={currentMessages}
        pinnedIds={pinnedIds}
        onJumpToMessage={handleJumpToMessage}
        onUnpin={(id) => (!isDmMode ? togglePinMessage(id) : null)}
      />

      {/* Voice / Video Call Overlay */}
      <CallOverlay callState={callState} guest={guest} token={token} onEnd={handleCallEnd} />

      {incomingCall && (
        <IncomingCallToast
          call={incomingCall}
          onAccept={acceptIncomingCall}
          onDecline={declineIncomingCall}
        />
      )}
    </div>
  );
}
