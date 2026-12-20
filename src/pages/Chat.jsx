import ConversationList from '../components/chat/ConversationList';
import ConversationHeader from '../components/chat/ConversationHeader';
import MembersDrawer from '../components/chat/MembersDrawer';
import client from '../api/client';
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Button, Chip, Paper, Skeleton, Stack, Typography } from '@mui/material';

import Forum from '@mui/icons-material/ForumOutlined';
import ErrorOutline from '@mui/icons-material/ErrorOutlineOutlined';

import ArrowDown from '@mui/icons-material/ArrowDownward';
import Upload from '@mui/icons-material/UploadFile';

import useAuthStore from '../store/useAuthStore';
import useChatStore from '../store/useChatStore';
import useDirectMessageStore from '../store/useDirectMessageStore';
import getEcho from '../utils/echo';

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
    <Stack spacing={2} sx={{ p: 2 }} aria-label="Loading messages">
      {[false, true, false, false, true].map((own, index) => (
        <Stack
          sx={{ justifyContent: own ? 'flex-end' : 'flex-start' }}
          key={index}
          direction="row"
          spacing={1}
        >
          {!own && <Skeleton variant="circular" width={32} height={32} />}
          <Skeleton variant="rounded" width={index % 2 === 0 ? 208 : 144} height={44} />
        </Stack>
      ))}
    </Stack>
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
    setActiveChatReceiverId,
  } = useDirectMessageStore();

  // Navigation & layout state
  const [activeLeftTab, setActiveLeftTab] = useState(() => (activeChatReceiverId ? 'dms' : 'channels'));
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [mobileView, setMobileView] = useState('chat'); // 'list' | 'chat'
  const [showMembersDrawer, setShowMembersDrawer] = useState(false);
  const [activeRightTab, setActiveRightTab] = useState('members');

  // Input & media state
  const [text, setText] = useState(() => {
    const share = searchParams.get('share');
    return share?.startsWith(location.origin + '/posts/') ? share : '';
  });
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
  const recordingSession = useRef(0);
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

  const isDmMode = Boolean(activeChatReceiverId);
  const currentMessages = isDmMode ? dmMessages : messages;
  const currentReply = isDmMode ? dmReplyingTo : replyingTo;
  const currentEdit = isDmMode ? dmEditingMessage : editingMessage;
  const currentUploadProgress = isDmMode ? dmUploadProgress : uploadProgress;
  const pinnedIds = useMemo(
    () => currentMessages.filter((m) => Boolean(m.pinned_at)).map((m) => m.id),
    [currentMessages],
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
    const dm = Number(searchParams.get('dm'));
    if (dm) {
      fetchDmMessages(dm).then(() => {
        if (useDirectMessageStore.getState().activeChatReceiverId === dm) setMobileView('chat');
      });
      searchParams.delete('dm');
      setSearchParams(searchParams, { replace: true });
      return;
    }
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
  }, [fetchDmMessages, searchParams, setSearchParams, groups, setActiveChatReceiverId, setActiveGroupId]);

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
      client
        .get('/notifications/settings')
        .then(({ data }) => useChatStore.setState({ notificationsMuted: !data.messages }))
        .catch(() => {});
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
    activeGroupId && currentGroup?.type === 'private' && currentGroup?.created_by === guest?.id;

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

  async function directAction(id, method = 'post', content) {
    try {
      await client({ method, url: '/direct-messages/' + id + '/action', data: { content } });
      await fetchDmMessages(activeChatReceiverId);
      return true;
    } catch {
      window.dispatchEvent(
        new CustomEvent('app-toast', { detail: { type: 'error', message: 'Could not update message' } }),
      );
      return false;
    }
  }
  function startCall(type) {
    if (!activeChatReceiverId) return;
    window.dispatchEvent(
      new CustomEvent('start-call', {
        detail: {
          id: crypto.randomUUID(),
          type,
          receiverId: activeChatReceiverId,
          receiverNickname: activeDmRecipient?.nickname || 'User',
          receiverAvatar: activeDmRecipient?.avatar_url,
        },
      }),
    );
  }

  // Typing whisper
  const sendTypingStatus = (typing) => {
    if (isDmMode) return;
    const echo = getEcho(token);
    if (!echo || !guest) return;
    const channelName = activeGroupId ? `group-chat.${activeGroupId}` : 'online';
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

  useEffect(() => {
    function discard() {
      recordingSession.current++;
      clearInterval(recordingTimerRef.current);
      const recorder = mediaRecorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        if (recorder.state !== 'inactive') recorder.stop();
        recorder.stream.getTracks().forEach((t) => t.stop());
        mediaRecorderRef.current = null;
      }
    }
    const reset = () => {
      discard();
      setIsRecording(false);
    };
    window.addEventListener('pagehide', reset);
    Promise.resolve().then(() => setIsRecording(false));
    return () => {
      window.removeEventListener('pagehide', reset);
      discard();
    };
  }, [activeGroupId, activeChatReceiverId]);

  async function startRecording() {
    if (mediaRecorderRef.current || uploading) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      notifyToast('Recording unavailable', 'Use HTTPS and a browser that supports voice recording.', 'error');
      return;
    }
    const session = ++recordingSession.current;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (recordingSession.current !== session) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const mimeType = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus'].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks = [];
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        cancelRecording();
        notifyToast('Recording stopped', 'Could not record this voice note.', 'error');
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordingSession.current !== session) return;
        mediaRecorderRef.current = null;
        clearInterval(recordingTimerRef.current);
        setIsRecording(false);
        if (!chunks.length)
          return notifyToast('No audio', 'Record for a little longer and try again.', 'error');
        const type = (chunks[0].type || recorder.mimeType).split(';')[0];
        const ext = type.includes('mp4') ? 'mp4' : type.includes('ogg') ? 'ogg' : 'webm';
        const file = new File(chunks, ['voice_', Date.now(), '.', ext].join(''), { type });
        if (file.size > 20 * 1024 * 1024)
          return notifyToast('Voice note too large', 'Record a shorter message.', 'error');
        setUploading(true);
        try {
          const ok = await (isDmMode ? sendDirectMessage : sendMessage)(
            '',
            file,
            'voice',
            guest,
            currentReply,
          );
          if (!ok) notifyToast('Voice note failed', 'Could not send this recording. Try again.', 'error');
          else if (session === recordingSession.current) (isDmMode ? setDmReplyingTo : setReplyingTo)(null);
        } catch {
          notifyToast('Voice note failed', 'Could not upload this recording.', 'error');
        } finally {
          setUploading(false);
        }
      };
      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = setInterval(() => setRecordingSeconds((prev) => prev + 1), 1000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      mediaRecorderRef.current = null;
      notifyToast('Microphone unavailable', 'Allow microphone access and try again.', 'error');
    }
  }

  function stopRecording() {
    const recorder = mediaRecorderRef.current;
    if (recorder?.state === 'recording') recorder.stop();
  }
  function cancelRecording() {
    recordingSession.current++;
    const recorder = mediaRecorderRef.current;
    if (recorder) {
      recorder.onstop = null;
      stopRecording();
      recorder.stream.getTracks().forEach((t) => t.stop());
      mediaRecorderRef.current = null;
    }
    setIsRecording(false);
    clearInterval(recordingTimerRef.current);
  }

  // Submit message or save edit
  const handleSend = async (e) => {
    e?.preventDefault?.();
    if (uploading) return;

    if (currentEdit) {
      if (!text.trim()) return;
      const trimmed = text.trim();
      if (isDmMode) {
        if (!(await directAction(currentEdit.id, 'put', trimmed))) return;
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
      directAction(msgId, 'delete');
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
    g.name.toLowerCase().includes(sidebarQuery.trim().toLowerCase()),
  );
  const filteredConversations = conversations.filter((c) =>
    c.nickname.toLowerCase().includes(sidebarQuery.trim().toLowerCase()),
  );

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'grid',
        gridTemplateRows: 'minmax(0,1fr)',
        gridTemplateColumns: { xs: 'minmax(0,1fr)', md: '300px minmax(0,1fr)' },
        gap: 1.5,
      }}
    >
      <Box
        aria-live="polite"
        aria-atomic="true"
        sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}
      >
        {srAnnouncement}
      </Box>
      <ConversationList
        {...{
          mobileView,
          setShowCreateModal,
          activeLeftTab,
          setActiveLeftTab,
          conversations,
          sidebarQuery,
          setSidebarQuery,
          activeGroupId,
          isDmMode,
          handleRoomClick,
          filteredGroups,
          conversationsLoading,
          filteredConversations,
          activeChatReceiverId,
          fetchDmMessages,
          setMobileView,
          resetConversationUi,
        }}
      />
      <Paper
        component="section"
        aria-label="Active conversation"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        sx={{
          display: { xs: mobileView === 'chat' ? 'flex' : 'none', md: 'flex' },
          flexDirection: 'column',
          minWidth: 0,
          minHeight: 0,
          height: '100%',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {isDragging && (
          <Stack
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: 5,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <Upload sx={{ fontSize: 40 }} />
            <Typography sx={{ fontWeight: 700 }}>Drop file to attach</Typography>
          </Stack>
        )}
        <ConversationHeader
          {...{
            setMobileView,
            isDmMode,
            activeDmRecipient,
            activeRoomName,
            onlineUsers,
            setSearchPinnedModal,
            pinnedIds,
            setShowInviteModal,
            notificationsMuted,
            toggleNotificationsMuted,
            startCall,
            setShowMembersDrawer,
            pendingRequests,
          }}
        />
        <Box
          ref={scrollContainerRef}
          onScroll={handleScroll}
          role="log"
          aria-label="Messages"
          sx={{ flex: 1, overflowY: 'auto', px: { xs: 1.5, sm: 2.5 }, py: 2, minHeight: 0 }}
        >
          {(isDmMode ? dmError : error) ? (
            <Stack
              spacing={1}
              sx={{ alignItems: 'center', justifyContent: 'center', height: 1, textAlign: 'center', p: 3 }}
            >
              <ErrorOutline color="error" sx={{ fontSize: 36 }} />
              <Typography sx={{ fontWeight: 600 }}>{isDmMode ? dmError : error}</Typography>
              <Button onClick={() => (isDmMode ? fetchDmMessages(activeChatReceiverId) : fetchMessages())}>
                Try Again
              </Button>
            </Stack>
          ) : (isDmMode ? dmMessagesLoading : loading) ? (
            <ChatSkeleton />
          ) : !visibleMessages.length ? (
            <Stack
              spacing={1}
              sx={{ alignItems: 'center', justifyContent: 'center', height: 1, textAlign: 'center', p: 3 }}
            >
              <Forum color="primary" sx={{ fontSize: 36 }} />
              <Typography sx={{ fontWeight: 700 }}>No messages yet</Typography>
              <Typography variant="body2" color="text.secondary">
                Send a message below to start the conversation.
              </Typography>
            </Stack>
          ) : (
            <>
              {currentMessages.length > visibleMessages.length && (
                <Stack sx={{ alignItems: 'center', pb: 1 }}>
                  <Button
                    onClick={() =>
                      setVisibleCount((prev) => Math.min(currentMessages.length, prev + VIRTUAL_WINDOW_STEP))
                    }
                  >
                    Load earlier messages ({currentMessages.length - visibleMessages.length} more)
                  </Button>
                </Stack>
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
                  prev && Math.abs(new Date(msg.created_at) - new Date(prev.created_at)) < 300000;
                const withinFiveMinNext =
                  next && Math.abs(new Date(next.created_at) - new Date(msg.created_at)) < 300000;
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
                      <Stack direction="row" sx={{ justifyContent: 'center', my: 2 }} role="separator">
                        <Chip size="small" label={currentDate} />
                      </Stack>
                    )}
                    <MessageBubble
                      msg={msg}
                      isOwn={isOwn}
                      isFirstInGroup={isFirstInGroup}
                      isLastInGroup={isLastInGroup}
                      isPinned={Boolean(msg.pinned_at)}
                      highlight={highlightedMsgId === msg.id}
                      onReply={(m) => (isDmMode ? setDmReplyingTo(m) : setReplyingTo(m))}
                      onPin={(id) => (!isDmMode ? togglePinMessage(id) : directAction(id))}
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
        </Box>
        {!isNearBottom && (
          <Button
            variant="contained"
            startIcon={<ArrowDown />}
            onClick={() => scrollToBottom('smooth')}
            sx={{ position: 'absolute', bottom: 96, right: 16, zIndex: 2, borderRadius: 5 }}
          >
            Jump to latest {unreadWhileScrolled > 0 && `(${unreadWhileScrolled})`}
          </Button>
        )}
        {!isDmMode && typingList.length > 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 0.5 }}>
            {typingList.join(', ')} {typingList.length === 1 ? 'is' : 'are'} typing...
          </Typography>
        )}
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
      </Paper>
      <MembersDrawer
        {...{
          showMembersDrawer,
          isDmMode,
          setShowMembersDrawer,
          onlineUsers,
          showModerationTab,
          activeRightTab,
          setActiveRightTab,
          pendingRequests,
          openUserProfile,
          guest,
          resolveRequest,
          activeGroupId,
        }}
      />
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
        onUnpin={(id) => (!isDmMode ? togglePinMessage(id) : directAction(id))}
      />
    </Box>
  );
}
