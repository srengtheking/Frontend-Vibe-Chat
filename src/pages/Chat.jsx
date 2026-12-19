import client from '../api/client';
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Alert,
  Badge,
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Paper,
  Skeleton,
  Stack,
  Tabs,
  Tab,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import Groups from '@mui/icons-material/GroupsOutlined';
import Shield from '@mui/icons-material/ShieldOutlined';
import Forum from '@mui/icons-material/ForumOutlined';
import ErrorOutline from '@mui/icons-material/ErrorOutlineOutlined';
import Add from '@mui/icons-material/Add';
import Close from '@mui/icons-material/Close';
import Check from '@mui/icons-material/Check';
import Lock from '@mui/icons-material/LockOutlined';
import VisibilityOff from '@mui/icons-material/VisibilityOffOutlined';
import Schedule from '@mui/icons-material/Schedule';
import ChatBubble from '@mui/icons-material/ForumOutlined';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import Call from '@mui/icons-material/Call';
import Videocam from '@mui/icons-material/Videocam';
import Search from '@mui/icons-material/Search';
import PushPin from '@mui/icons-material/PushPinOutlined';
import Notifications from '@mui/icons-material/NotificationsNone';
import NotificationsOff from '@mui/icons-material/NotificationsOffOutlined';
import LinkIcon from '@mui/icons-material/Link';
import ArrowDown from '@mui/icons-material/ArrowDownward';
import Upload from '@mui/icons-material/UploadFile';
import Tag from '@mui/icons-material/Tag';
import HomeIcon from '@mui/icons-material/HomeOutlined';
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
    <Stack spacing={2} sx={{ p: 2 }} aria-label="Loading messages">
      {[false, true, false, false, true].map((own, index) => (
        <Stack key={index} direction="row" justifyContent={own ? 'flex-end' : 'flex-start'} spacing={1}>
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
      fetchDmMessages(dm);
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

  useEffect(() => {
    const call = (e) => setIncomingCall(e.detail);
    window.addEventListener('incoming-call', call);
    return () => window.removeEventListener('incoming-call', call);
  }, []);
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
    [activeChatReceiverId, token, guest, conversations],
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
    <Box sx={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: '300px minmax(0,1fr)' }, gap: 1.5 }}>
      <Box aria-live="polite" aria-atomic="true" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{srAnnouncement}</Box>
      <Paper component="aside" aria-label="Conversations" sx={{ display: { xs: mobileView === 'list' ? 'flex' : 'none', md: 'flex' }, flexDirection: 'column', minHeight: 0, height: '100%', overflow: 'hidden' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 1, display: { xs: 'flex', md: 'none' } }}>
          <Stack direction="row" spacing={1} alignItems="center"><IconButton component={Link} to="/" aria-label="Back to Feed"><HomeIcon /></IconButton><Typography variant="h6">Chats</Typography></Stack>
          <Button startIcon={<Add />} onClick={() => setShowCreateModal(true)}>New Room</Button>
        </Stack>
        <Stack spacing={1} sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
          <Stack direction="row" spacing={1}>
            <Tabs value={activeLeftTab} onChange={(_, value) => setActiveLeftTab(value)} variant="fullWidth" aria-label="Chat list type" sx={{ flex: 1 }}>
              <Tab value="channels" label="Rooms" />
              <Tab value="dms" label={<Badge color="error" variant="dot" invisible={!conversations.some((conversation) => conversation.unread_count > 0)}>Direct</Badge>} />
            </Tabs>
            <IconButton aria-label="Create new room" onClick={() => setShowCreateModal(true)} sx={{ display: { xs: 'none', md: 'inline-flex' } }}><Add /></IconButton>
          </Stack>
          <TextField type="search" size="small" value={sidebarQuery} onChange={(e) => setSidebarQuery(e.target.value)} placeholder={activeLeftTab === 'channels' ? 'Filter rooms...' : 'Filter direct messages...'} inputProps={{ 'aria-label': 'Filter conversations' }} slotProps={{ input: { startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} /> } }} />
        </Stack>
        <Box sx={{ flex: 1, overflowY: 'auto', minHeight: 0, p: 1 }}>
          {activeLeftTab === 'channels' ? <List disablePadding>
            <ListItemButton selected={activeGroupId === null && !isDmMode} onClick={() => handleRoomClick(null)} sx={{ borderRadius: 1 }}><Tag sx={{ mr: 1 }} /><ListItemText primary="Global Room" /></ListItemButton>
            {filteredGroups.map((group) => <ListItem key={group.id} disablePadding><ListItemButton selected={activeGroupId === group.id && !isDmMode} onClick={() => handleRoomClick(group.id)} sx={{ borderRadius: 1 }}><Tag sx={{ mr: 1 }} /><ListItemText primary={group.name} />{!group.is_member && group.type !== 'public' && (group.type === 'passcode' ? <Lock fontSize="small" /> : group.request_status === 'pending' ? <Schedule fontSize="small" /> : <VisibilityOff fontSize="small" />)}<Chip size="small" label={group.members_count || 1} sx={{ ml: 1 }} /></ListItemButton></ListItem>)}
          </List> : conversationsLoading ? <Stack spacing={1}><Skeleton height={52} /><Skeleton height={52} /><Skeleton height={52} /></Stack> : !filteredConversations.length ? <Stack spacing={1} alignItems="center" sx={{ py: 5, px: 2, textAlign: 'center' }}><ChatBubble color="action" /><Typography variant="body2" color="text.secondary">No direct messages yet. Click a member&apos;s name to start a conversation.</Typography></Stack> : <List disablePadding>
            {filteredConversations.map((conv) => {
              const selected = activeChatReceiverId === conv.id;
              const last = conv.last_message;
              const preview = last ? last.content || (last.media_type === 'image' ? 'Image attachment' : last.media_type === 'video' ? 'Video attachment' : last.media_type === 'voice' ? 'Voice message' : 'File attachment') : 'No messages yet';
              return <ListItem key={conv.id} disablePadding><ListItemButton selected={selected} onClick={() => { fetchDmMessages(conv.id); setMobileView('chat'); resetConversationUi(); }} sx={{ borderRadius: 1, gap: 1 }}><Avatar name={conv.nickname} avatarUrl={conv.avatar_url} size="sm" status="online" /><ListItemText primary={conv.nickname} secondary={preview} primaryTypographyProps={{ noWrap: true }} secondaryTypographyProps={{ noWrap: true }} />{conv.unread_count > 0 && !selected && <Chip size="small" color="error" label={conv.unread_count > 99 ? '99+' : conv.unread_count} />}</ListItemButton></ListItem>;
            })}
          </List>}
        </Box>
      </Paper>
      <Paper component="section" aria-label="Active conversation" onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop} sx={{ display: { xs: mobileView === 'chat' ? 'flex' : 'none', md: 'flex' }, flexDirection: 'column', minWidth: 0, minHeight: 0, height: '100%', position: 'relative', overflow: 'hidden' }}>
        {isDragging && <Stack sx={{ position: 'absolute', inset: 0, zIndex: 5, bgcolor: 'primary.main', color: 'primary.contrastText', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}><Upload sx={{ fontSize: 40 }} /><Typography fontWeight={700}>Drop file to attach</Typography></Stack>}
        <Stack component="header" direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ px: 1, py: 1, borderBottom: 1, borderColor: 'divider' }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}><IconButton aria-label="Back to conversations" onClick={() => setMobileView('list')} sx={{ display: { xs: 'inline-flex', md: 'none' } }}><ChevronLeft /></IconButton>{isDmMode && activeDmRecipient ? <Avatar name={activeDmRecipient.nickname} avatarUrl={activeDmRecipient.avatar_url} size="md" status="online" /> : <Tag color="primary" />}<Box sx={{ minWidth: 0 }}><Typography component="h1" variant="subtitle1" noWrap>{activeRoomName}</Typography><Typography variant="caption" color="text.secondary">{isDmMode ? 'Direct message' : `${onlineUsers.length} online`}</Typography></Box></Stack>
          <Stack direction="row" spacing={0}>
            <Tooltip title="Search messages"><IconButton aria-label="Search messages" onClick={() => setSearchPinnedModal({ open: true, mode: 'search' })}><Search /></IconButton></Tooltip>
            <Tooltip title="Pinned messages"><IconButton aria-label="Pinned messages" onClick={() => setSearchPinnedModal({ open: true, mode: 'pinned' })}><Badge variant="dot" color="primary" invisible={!pinnedIds.length}><PushPin /></Badge></IconButton></Tooltip>
            {!isDmMode && <Tooltip title="Invite link"><IconButton aria-label="Copy room invite link" onClick={() => setShowInviteModal(true)}><LinkIcon /></IconButton></Tooltip>}
            <Tooltip title={notificationsMuted ? 'Unmute message notifications' : 'Mute message notifications'}><IconButton aria-label={notificationsMuted ? 'Unmute message notifications' : 'Mute message notifications'} onClick={toggleNotificationsMuted}>{notificationsMuted ? <NotificationsOff /> : <Notifications />}</IconButton></Tooltip>
            {isDmMode ? <><Tooltip title="Voice call"><IconButton aria-label="Start voice call" color="success" onClick={() => startCall('voice')}><Call /></IconButton></Tooltip><Tooltip title="Video call"><IconButton aria-label="Start video call" color="primary" onClick={() => startCall('video')}><Videocam /></IconButton></Tooltip></> : <Tooltip title="View online members"><IconButton aria-label="View online members" onClick={() => setShowMembersDrawer(true)}><Badge variant="dot" color="error" invisible={!pendingRequests.length}><Groups /></Badge></IconButton></Tooltip>}
          </Stack>
        </Stack>
        <Box ref={scrollContainerRef} onScroll={handleScroll} role="log" aria-label="Messages" sx={{ flex: 1, overflowY: 'auto', px: { xs: 1.5, sm: 2.5 }, py: 2, minHeight: 0 }}>
          {(isDmMode ? dmError : error) ? <Stack spacing={1} alignItems="center" justifyContent="center" sx={{ height: 1, textAlign: 'center', p: 3 }}><ErrorOutline color="error" sx={{ fontSize: 36 }} /><Typography fontWeight={600}>{isDmMode ? dmError : error}</Typography><Button onClick={() => (isDmMode ? fetchDmMessages(activeChatReceiverId) : fetchMessages())}>Try Again</Button></Stack> : (isDmMode ? dmMessagesLoading : loading) ? <ChatSkeleton /> : !visibleMessages.length ? <Stack spacing={1} alignItems="center" justifyContent="center" sx={{ height: 1, textAlign: 'center', p: 3 }}><Forum color="primary" sx={{ fontSize: 36 }} /><Typography fontWeight={700}>No messages yet</Typography><Typography variant="body2" color="text.secondary">Send a message below to start the conversation.</Typography></Stack> : <>
            {currentMessages.length > visibleMessages.length && <Stack alignItems="center" sx={{ pb: 1 }}><Button onClick={() => setVisibleCount((prev) => Math.min(currentMessages.length, prev + VIRTUAL_WINDOW_STEP))}>Load earlier messages ({currentMessages.length - visibleMessages.length} more)</Button></Stack>}
            {visibleMessages.map((msg, index) => {
              const prev = index > 0 ? visibleMessages[index - 1] : null;
              const next = index < visibleMessages.length - 1 ? visibleMessages[index + 1] : null;
              const currentAuthorId = (msg.sender || msg.guest)?.id;
              const prevAuthorId = prev ? (prev.sender || prev.guest)?.id : null;
              const nextAuthorId = next ? (next.sender || next.guest)?.id : null;
              const currentDate = getDateLabel(msg.created_at);
              const prevDate = prev ? getDateLabel(prev.created_at) : null;
              const showDateSeparator = currentDate && currentDate !== prevDate;
              const withinFiveMinPrev = prev && Math.abs(new Date(msg.created_at) - new Date(prev.created_at)) < 300000;
              const withinFiveMinNext = next && Math.abs(new Date(next.created_at) - new Date(msg.created_at)) < 300000;
              const isFirstInGroup = showDateSeparator || !prev || prevAuthorId !== currentAuthorId || !withinFiveMinPrev;
              const isLastInGroup = !next || getDateLabel(next.created_at) !== currentDate || nextAuthorId !== currentAuthorId || !withinFiveMinNext;
              const isOwn = currentAuthorId === guest?.id;
              return <React.Fragment key={msg.id}>{showDateSeparator && <Stack direction="row" justifyContent="center" sx={{ my: 2 }} role="separator"><Chip size="small" label={currentDate} /></Stack>}<MessageBubble msg={msg} isOwn={isOwn} isFirstInGroup={isFirstInGroup} isLastInGroup={isLastInGroup} isPinned={Boolean(msg.pinned_at)} highlight={highlightedMsgId === msg.id} onReply={(m) => (isDmMode ? setDmReplyingTo(m) : setReplyingTo(m))} onPin={(id) => (!isDmMode ? togglePinMessage(id) : directAction(id))} onEdit={(m) => { if (isDmMode) setDmEditingMessage(m); else setEditingMessage(m); setText(m.content || ''); }} onDelete={handleDeleteMessage} onRetry={(id) => (isDmMode ? retryDmMessage(id, guest) : retryMessage(id, guest))} onDismissFailed={(id) => (isDmMode ? dismissDmFailedMessage(id) : dismissFailedMessage(id))} onAuthorClick={(id) => openUserProfile(id)} /></React.Fragment>;
            })}
          </>}
          <div ref={messagesEndRef} />
        </Box>
        {!isNearBottom && <Button variant="contained" startIcon={<ArrowDown />} onClick={() => scrollToBottom('smooth')} sx={{ position: 'absolute', bottom: 96, right: 16, zIndex: 2, borderRadius: 5 }}>Jump to latest {unreadWhileScrolled > 0 && `(${unreadWhileScrolled})`}</Button>}
        {!isDmMode && typingList.length > 0 && <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 0.5 }}>{typingList.join(', ')} {typingList.length === 1 ? 'is' : 'are'} typing...</Typography>}
        <ChatInput text={text} onTextChange={handleTextChange} onSubmit={handleSend} selectedFile={selectedFile} filePreview={filePreview} fileType={fileType} onFileSelect={handleFileChange} onClearFile={clearFileSelection} uploadProgress={currentUploadProgress} isRecording={isRecording} recordingSeconds={recordingSeconds} onStartRecording={startRecording} onCancelRecording={cancelRecording} onStopRecording={stopRecording} replyingTo={currentReply} onCancelReply={() => (isDmMode ? setDmReplyingTo(null) : setReplyingTo(null))} editingMessage={currentEdit} onCancelEdit={() => { if (isDmMode) setDmEditingMessage(null); else setEditingMessage(null); setText(''); }} disabled={uploading} />
      </Paper>
      <Drawer anchor="right" open={showMembersDrawer && !isDmMode} onClose={() => setShowMembersDrawer(false)} PaperProps={{ sx: { width: { xs: 'min(320px, 90vw)', sm: 360 }, p: 2 } }}>
        <Stack spacing={1} sx={{ height: 1 }}><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6">Online Members ({onlineUsers.length})</Typography><IconButton aria-label="Close members drawer" onClick={() => setShowMembersDrawer(false)}><Close /></IconButton></Stack>
          {showModerationTab && <Tabs value={activeRightTab} onChange={(_, value) => setActiveRightTab(value)} variant="fullWidth" aria-label="Room member management"><Tab value="members" label="Members" /><Tab value="requests" label={`Requests (${pendingRequests.length})`} /></Tabs>}
          <Box sx={{ flex: 1, overflowY: 'auto' }}>{activeRightTab === 'members' ? <List>{onlineUsers.map((user) => <ListItem key={user.id} disablePadding><ListItemButton onClick={() => { setShowMembersDrawer(false); openUserProfile(user.id); }} sx={{ borderRadius: 1, gap: 1 }}><Avatar name={user.nickname} avatarUrl={user.avatar_url} size="sm" status="online" /><ListItemText primary={`${user.nickname}${user.id === guest?.id ? ' (You)' : ''}`} primaryTypographyProps={{ noWrap: true }} />{user.is_admin && <Shield color="primary" fontSize="small" />}</ListItemButton></ListItem>)}</List> : pendingRequests.length === 0 ? <Alert severity="info">No pending requests.</Alert> : <List>{pendingRequests.map((req) => <ListItem key={req.id} sx={{ display: 'block' }}><Paper sx={{ p: 1.5 }}><Stack direction="row" spacing={1} alignItems="center"><Avatar name={req.guest?.nickname} avatarUrl={req.guest?.avatar_url} size="xs" /><Typography variant="body2" fontWeight={600}>{req.guest?.nickname}</Typography></Stack><Stack direction="row" spacing={1} sx={{ mt: 1 }}><Button size="small" variant="contained" color="success" startIcon={<Check />} onClick={() => resolveRequest(activeGroupId, req.id, 'approved')}>Approve</Button><Button size="small" onClick={() => resolveRequest(activeGroupId, req.id, 'rejected')}>Decline</Button></Stack></Paper></ListItem>)}</List>}</Box>
        </Stack>
      </Drawer>
      <CreateRoomModal open={showCreateModal} onClose={() => setShowCreateModal(false)} name={newGroupName} setName={setNewGroupName} visibility={newGroupVisibility} setVisibility={setNewGroupVisibility} passcode={newGroupPasscode} setPasscode={setNewGroupPasscode} onSubmit={handleCreateGroupSubmit} />
      <InviteModal open={showInviteModal} onClose={() => setShowInviteModal(false)} roomName={activeRoomName} roomId={activeGroupId} />
      <PasscodeModal open={showPasscodeModal} onClose={() => setShowPasscodeModal(false)} value={passcodeValue} setValue={setPasscodeValue} error={passcodeError} onSubmit={handlePasscodeSubmit} />
      <RequestAccessModal open={showRequestConfirmModal} onClose={() => setShowRequestConfirmModal(false)} onConfirm={handleRequestConfirmSubmit} />
      <SearchAndPinnedModal open={searchPinnedModal.open} onClose={() => setSearchPinnedModal({ ...searchPinnedModal, open: false })} mode={searchPinnedModal.mode} messages={currentMessages} pinnedIds={pinnedIds} onJumpToMessage={handleJumpToMessage} onUnpin={(id) => (!isDmMode ? togglePinMessage(id) : directAction(id))} />
      <CallOverlay callState={callState} guest={guest} token={token} onEnd={handleCallEnd} />
      {incomingCall && <IncomingCallToast call={incomingCall} onAccept={acceptIncomingCall} onDecline={declineIncomingCall} />}
    </Box>
  );
}