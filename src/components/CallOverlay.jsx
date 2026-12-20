import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Box, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import Phone from '@mui/icons-material/Call';
import PhoneOff from '@mui/icons-material/CallEnd';
import Video from '@mui/icons-material/Videocam';
import VideoOff from '@mui/icons-material/VideocamOff';
import Mic from '@mui/icons-material/Mic';
import MicOff from '@mui/icons-material/MicOff';
import Avatar from './Avatar';
import getEcho from '../utils/echo';

/**
 * CallOverlay — WebRTC peer-to-peer voice/video call using Laravel Echo for signaling.
 *
 * Props:
 *  - callState: { active, type, receiverId, receiverNickname, receiverAvatar, isIncoming, callerId, callerNickname, callerAvatar }
 *  - guest: current logged-in guest object
 *  - token: auth token
 *  - onEnd: () => void — called to reset callState in parent
 */

// STUN config — defined at module level to avoid re-creation
const ICE_CONFIG = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }],
};

export default function CallOverlay({ callState, guest, token, onEnd }) {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callStatus, setCallStatus] = useState('connecting'); // connecting | ringing | active | ended

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const channelRef = useRef(null);

  // Determine the signal channel name — always use sorted IDs so both ends share the same channel
  const getChannelName = useCallback(() => {
    if (!callState || !guest) return null;
    const otherId = callState.isIncoming ? callState.callerId : callState.receiverId;
    const [a, b] = [guest.id, otherId].sort((x, y) => x - y);
    return `call-signal.${a}.${b}`;
  }, [callState, guest]);

  // ── Setup peer connection ───────────────────────────────
  const setupPeerConnection = useCallback(
    (echo, channelName) => {
      const pc = new RTCPeerConnection(ICE_CONFIG);
      pcRef.current = pc;

      // Send ICE candidates to the other peer via Echo signal channel
      pc.onicecandidate = ({ candidate }) => {
        if (candidate) {
          echo.private(channelName).whisper('ice-candidate', {
            candidate,
            from: guest.id,
          });
        }
      };

      // When remote track arrives, pipe to remote video element
      pc.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
        setCallStatus('active');
      };

      return pc;
    },
    [guest],
  );

  // ── Get local media ─────────────────────────────────────
  const getLocalMedia = useCallback(
    async (type) => {
      try {
        const constraints = {
          audio: true,
          video: type === 'video' ? { facingMode: 'user', width: 640, height: 480 } : false,
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        localStreamRef.current = stream;

        if (localVideoRef.current && type === 'video') {
          localVideoRef.current.srcObject = stream;
        }
        return stream;
      } catch (err) {
        console.error('Media access error:', err);
        window.dispatchEvent(
          new CustomEvent('app-toast', {
            detail: { type: 'error', message: 'Camera/microphone access is required for calls.' },
          }),
        );
        onEnd();
        return null;
      }
    },
    [onEnd],
  );

  // ── Initiate call (caller side) ─────────────────────────
  const initiateCall = useCallback(
    async (echo, channelName) => {
      const stream = await getLocalMedia(callState.type);
      if (!stream) return;

      const pc = setupPeerConnection(echo, channelName);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      setCallStatus('ringing');

      // Signal the offer
      echo.private(channelName).whisper('call-offer', {
        offer,
        from: guest.id,
        fromNickname: guest.nickname,
        fromAvatar: guest.avatar_url,
        type: callState.type,
      });
    },
    [callState, guest, getLocalMedia, setupPeerConnection],
  );

  // ── Accept call (callee side) ───────────────────────────
  const acceptCall = useCallback(
    async (echo, channelName, offer) => {
      const stream = await getLocalMedia(callState.type);
      if (!stream) return;

      const pc = setupPeerConnection(echo, channelName);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      setCallStatus('active');

      echo.private(channelName).whisper('call-answer', {
        answer,
        from: guest.id,
      });
    },
    [callState, guest, getLocalMedia, setupPeerConnection],
  );

  // ── Handle incoming signals ─────────────────────────────
  const endCall = useCallback(
    (notify = true) => {
      if (notify && channelRef.current && token) {
        const echo = getEcho(token);
        if (echo) {
          echo.private(channelRef.current).whisper('call-end', { from: guest?.id });
        }
      }

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;

      setCallStatus('ended');
      setTimeout(onEnd, 400);
    },
    [guest?.id, token, onEnd],
  );

  // ── Toggle mute ─────────────────────────────────────────
  useEffect(() => {
    if (!callState?.active || !token || !guest) return;

    const echo = getEcho(token);
    if (!echo) return;

    const channelName = getChannelName();
    if (!channelName) return;

    const channel = echo.private(channelName);
    channelRef.current = channelName;

    let pendingOffer = null;

    channel.listenForWhisper('call-offer', async (data) => {
      if (data.from === guest.id) return; // ignore own signal
      if (callState.isIncoming) {
        pendingOffer = data.offer;
      }
    });

    channel.listenForWhisper('call-answer', async (data) => {
      if (data.from === guest.id) return;
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
        setCallStatus('active');
      }
    });

    channel.listenForWhisper('ice-candidate', async (data) => {
      if (data.from === guest.id) return;
      try {
        if (pcRef.current) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
        }
      } catch {
        /* Ignore late ICE */
      }
    });

    channel.listenForWhisper('call-end', () => {
      setCallStatus('ended');
      endCall(false);
    });

    let timer;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (!callState.isIncoming) {
        initiateCall(echo, channelName);
      } else if (callState.autoAccept) {
        setCallStatus('connecting');
        // Wait briefly for offer whisper to arrive
        timer = setTimeout(async () => {
          if (pendingOffer) await acceptCall(echo, channelName, pendingOffer);
        }, 1200);
      }
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      echo.leave(channelName);
    };
  }, [callState, token, guest, getChannelName, initiateCall, acceptCall, endCall]);

  // ── End call cleanup ────────────────────────────────────
  const toggleMute = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = !t.enabled;
    });
    setIsMuted((prev) => !prev);
  };

  // ── Toggle video ────────────────────────────────────────
  const toggleVideo = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = !t.enabled;
    });
    setIsVideoOff((prev) => !prev);
  };

  if (!callState?.active) return null;

  const isVideo = callState.type === 'video';
  const otherName = callState.isIncoming ? callState.callerNickname : callState.receiverNickname;
  const otherAvatar = callState.isIncoming ? callState.callerAvatar : callState.receiverAvatar;

  return (
    <AnimatePresence>
      <Box
        component={motion.div}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 1400,
          bgcolor: '#080d18',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        {isVideo && (
          <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            <Box
              component="video"
              ref={remoteVideoRef}
              autoPlay
              playsInline
              sx={{ width: 1, height: 1, objectFit: 'cover' }}
            />
            <Box
              component={motion.div}
              drag
              dragMomentum={false}
              sx={{
                position: 'absolute',
                top: 2,
                right: 2,
                width: { xs: 112, sm: 144 },
                height: { xs: 160, sm: 192 },
                borderRadius: 2,
                overflow: 'hidden',
                border: '2px solid #ffffff44',
                bgcolor: '#1e293b',
                zIndex: 2,
                cursor: 'grab',
              }}
            >
              <Box
                component="video"
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                sx={{ width: 1, height: 1, objectFit: 'cover', transform: 'scaleX(-1)' }}
              />
              {isVideoOff && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    bgcolor: '#0f172a',
                    display: 'grid',
                    placeItems: 'center',
                    color: 'text.secondary',
                  }}
                >
                  <VideoOff />
                </Box>
              )}
            </Box>
          </Box>
        )}
        <Stack
          sx={{
            position: 'relative',
            zIndex: 1,
            alignItems: 'center',
            textAlign: 'center',
            pt: { xs: 8, sm: 10 },
            px: 3,
          }}
        >
          <Paper
            sx={{
              mb: 3,
              px: 1.5,
              py: 0.5,
              borderRadius: 5,
              bgcolor: callStatus === 'active' ? '#14532d' : callStatus === 'ringing' ? '#78350f' : '#334155',
              color: '#fff',
              border: 0,
            }}
          >
            <Typography sx={{ fontWeight: 700 }} variant="caption">
              {callStatus === 'active'
                ? 'Connected'
                : callStatus === 'ringing'
                  ? 'Ringing'
                  : callStatus === 'ended'
                    ? 'Call Ended'
                    : 'Connecting'}
            </Typography>
          </Paper>
          <Box sx={{ position: 'relative', mb: 2 }}>
            <Avatar
              name={otherName}
              avatarUrl={otherAvatar}
              size="xl"
              sx={{
                width: { xs: 96, sm: 112 },
                height: { xs: 96, sm: 112 },
                outline: callStatus === 'active' ? '4px solid #16a34a' : '4px solid #ffffff22',
              }}
            />
            <Box
              sx={{
                position: 'absolute',
                right: -8,
                bottom: -8,
                width: 36,
                height: 36,
                borderRadius: 1.5,
                bgcolor: 'primary.main',
                color: 'white',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {isVideo ? <Video /> : <Phone />}
            </Box>
          </Box>
          <Typography sx={{ fontWeight: 800 }} variant="h5" color="white">
            {otherName}
          </Typography>
          <Typography color="#cbd5e1">{isVideo ? 'Video Call' : 'Voice Call'}</Typography>
        </Stack>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'center', position: 'relative', zIndex: 1, pb: { xs: 6, sm: 8 } }}
        >
          <Tooltip title={isMuted ? 'Unmute microphone' : 'Mute microphone'}>
            <IconButton
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              onClick={toggleMute}
              sx={{
                width: 56,
                height: 56,
                bgcolor: isMuted ? 'error.main' : '#ffffff22',
                color: 'white',
                '&:hover': { bgcolor: isMuted ? 'error.dark' : '#ffffff33' },
              }}
            >
              {isMuted ? <MicOff /> : <Mic />}
            </IconButton>
          </Tooltip>
          <Tooltip title="End call">
            <IconButton
              aria-label="End call"
              onClick={() => endCall(true)}
              sx={{
                width: 72,
                height: 72,
                bgcolor: 'error.main',
                color: 'white',
                '&:hover': { bgcolor: 'error.dark' },
              }}
            >
              <PhoneOff fontSize="large" />
            </IconButton>
          </Tooltip>
          {isVideo && (
            <Tooltip title={isVideoOff ? 'Turn camera on' : 'Turn camera off'}>
              <IconButton
                aria-label={isVideoOff ? 'Turn camera on' : 'Turn camera off'}
                onClick={toggleVideo}
                sx={{
                  width: 56,
                  height: 56,
                  bgcolor: isVideoOff ? 'error.main' : '#ffffff22',
                  color: 'white',
                  '&:hover': { bgcolor: isVideoOff ? 'error.dark' : '#ffffff33' },
                }}
              >
                {isVideoOff ? <VideoOff /> : <Video />}
              </IconButton>
            </Tooltip>
          )}
        </Stack>
        {callStatus === 'active' && isVideo && (
          <Typography
            sx={{ position: 'absolute', bottom: 12, color: '#94a3b8', zIndex: 1 }}
            variant="caption"
          >
            Drag the small window to reposition
          </Typography>
        )}
      </Box>
    </AnimatePresence>
  );
}

/**
 * IncomingCallToast — small non-intrusive toast shown when receiving a call request.
 * The caller sends a whisper to the callee's notification channel.
 */
export function IncomingCallToast({ call, onAccept, onDecline }) {
  if (!call) return null;

  return (
    <AnimatePresence>
      <Paper
        component={motion.div}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        sx={{
          position: 'fixed',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1300,
          width: 'min(90vw, 400px)',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <Box sx={{ position: 'relative' }}>
          <Avatar name={call.callerNickname} avatarUrl={call.callerAvatar} size="md" />
          <Box
            sx={{
              position: 'absolute',
              right: -4,
              bottom: -4,
              width: 20,
              height: 20,
              borderRadius: '50%',
              bgcolor: 'primary.main',
              color: 'white',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {call.type === 'video' ? <Video sx={{ fontSize: 13 }} /> : <Phone sx={{ fontSize: 13 }} />}
          </Box>
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary">
            Incoming {call.type === 'video' ? 'Video' : 'Voice'} Call
          </Typography>
          <Typography variant="subtitle2" noWrap>
            {call.callerNickname}
          </Typography>
        </Box>
        <Tooltip title="Decline call">
          <IconButton aria-label="Decline call" onClick={onDecline} color="error">
            <PhoneOff />
          </IconButton>
        </Tooltip>
        <Tooltip title="Accept call">
          <IconButton aria-label="Accept call" onClick={onAccept} color="success">
            <Phone />
          </IconButton>
        </Tooltip>
      </Paper>
    </AnimatePresence>
  );
}
