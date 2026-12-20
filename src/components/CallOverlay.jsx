import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button, Box, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import Phone from '@mui/icons-material/Call';
import PhoneOff from '@mui/icons-material/CallEnd';
import Video from '@mui/icons-material/Videocam';
import VideoOff from '@mui/icons-material/VideocamOff';
import Mic from '@mui/icons-material/Mic';
import MicOff from '@mui/icons-material/MicOff';
import Avatar from './Avatar';
import client from '../api/client';

function notify(message) {
  window.dispatchEvent(new CustomEvent('app-toast', { detail: { type: 'error', message } }));
}
function signal(call, kind, sdp) {
  return client.post(
    '/calls/' + (call.callerId ?? call.receiverId),
    { id: call.id, type: call.type, kind, sdp },
    { timeout: 12000 },
  );
}
function hangup(call) {
  signal(call, 'end').catch(() => {});
}

export default function CallHost() {
  const [call, setCall] = useState(null);
  const finish = useCallback(() => setCall(null), []);
  useEffect(() => {
    function start({ detail }) {
      setCall((current) => current ?? { ...detail, active: true });
    }
    function receive({ detail: d }) {
      if (d.kind === 'offer') {
        if (call) {
          if (call.id !== d.id) hangup({ id: d.id, type: d.type, callerId: d.from });
          return;
        }
        setCall({
          isIncoming: true,
          callerId: d.from,
          callerNickname: d.nickname,
          callerAvatar: d.avatar,
          id: d.id,
          type: d.type,
          sdp: d.sdp,
        });
      } else if (d.kind === 'end' && call?.id === d.id && d.from === (call.callerId ?? call.receiverId))
        finish();
    }
    window.addEventListener('start-call', start);
    window.addEventListener('call-signal', receive);
    const timeout =
      call && !call.active
        ? setTimeout(() => {
            hangup(call);
            finish();
          }, 45000)
        : null;
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('start-call', start);
      window.removeEventListener('call-signal', receive);
    };
  }, [call, finish]);
  if (!call) return null;
  if (!call.active)
    return (
      <IncomingCallToast
        call={call}
        onAccept={() => setCall({ ...call, active: true })}
        onDecline={() => {
          hangup(call);
          finish();
        }}
      />
    );
  return <CallOverlay key={call.id} callState={call} onEnd={finish} />;
}

// Send one complete description so candidates cannot arrive before the peer accepts.
async function describe(pc) {
  await pc.setLocalDescription();
  if (pc.iceGatheringState !== 'complete')
    await new Promise((resolve) => {
      const done = () => {
        clearTimeout(timeout);
        pc.onicegatheringstatechange = null;
        resolve();
      };
      const timeout = setTimeout(done, 5000);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') done();
      };
    });
  return pc.localDescription?.sdp;
}

function CallOverlay({ callState, onEnd }) {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callStatus, setCallStatus] = useState('connecting');
  const [blocked, setBlocked] = useState(false);
  const localVideoRef = useRef(null),
    remoteVideoRef = useRef(null),
    localStreamRef = useRef(null);
  function endCall() {
    hangup(callState);
    onEnd();
  }
  useEffect(() => {
    let disposed = false,
      pc,
      stream;
    function fail(message) {
      if (disposed) return;
      notify(message);
      hangup(callState);
      onEnd();
    }
    const timeout = setTimeout(() => fail('Call timed out. Check that both people are online.'), 60000);
    async function answer({ detail: d }) {
      if (
        !pc ||
        d.kind !== 'answer' ||
        d.id !== callState.id ||
        d.from !== callState.receiverId ||
        pc.signalingState !== 'have-local-offer'
      )
        return;
      try {
        await pc.setRemoteDescription({ type: 'answer', sdp: d.sdp.trim() + '\r\n' });
      } catch {
        fail('Could not connect to the other caller.');
      }
    }
    window.addEventListener('call-signal', answer);
    async function connect() {
      if (disposed) return;
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: callState.type === 'video' });
      if (disposed) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      const { data: iceServers } = await client.get('/calls/ice', { timeout: 10000 });
      if (disposed) return;
      pc = new RTCPeerConnection({ iceServers });
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          clearTimeout(timeout);
          setCallStatus('active');
        }
        if (pc.connectionState === 'failed') fail('The call could not connect across these networks.');
      };
      pc.ontrack = ({ streams }) => {
        const el = remoteVideoRef.current;
        if (!el || !streams[0] || el.srcObject === streams[0]) return;
        el.srcObject = streams[0];
        el.play().catch(() => {
          if (!disposed) setBlocked(true);
        });
      };
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      if (callState.isIncoming)
        await pc.setRemoteDescription({ type: 'offer', sdp: callState.sdp.trim() + '\r\n' });
      const sdp = await describe(pc);
      if (disposed) return;
      if (!callState.isIncoming) setCallStatus('ringing');
      await signal(callState, callState.isIncoming ? 'answer' : 'offer', sdp);
    }
    Promise.resolve()
      .then(connect)
      .catch(() =>
        fail(
          stream
            ? 'Could not send the call. Check the realtime connection.'
            : 'Allow microphone and camera access for this call.',
        ),
      );
    return () => {
      disposed = true;
      clearTimeout(timeout);
      window.removeEventListener('call-signal', answer);
      pc?.close();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [callState, onEnd]);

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
        {!isVideo && <audio ref={remoteVideoRef} autoPlay />}
        {blocked && (
          <Button
            variant="contained"
            sx={{ position: 'absolute', top: 16, zIndex: 4 }}
            onClick={() =>
              remoteVideoRef.current
                .play()
                .then(() => setBlocked(false))
                .catch(() => notify('Playback blocked. Allow audio in browser settings.'))
            }
          >
            Play call audio
          </Button>
        )}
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
          insetInline: 0,
          mx: 'auto',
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
