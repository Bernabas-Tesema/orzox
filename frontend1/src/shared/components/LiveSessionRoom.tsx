import React, { useState, useEffect, useRef } from 'react';
import { InterpretationSession, InterpretationRequest, User } from '../types';
import { api } from '../api';
import { useCallScreen } from '../../native/useCallScreen';
import {
  Room,
  RoomEvent,
  Track,
  RemoteParticipant,
  RemoteTrack,
  RemoteTrackPublication,
  ConnectionState,
} from 'livekit-client';import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  PhoneCall,
  Signal,
  Wifi,
  Shield,
  Clock,
  Volume2,
  BookOpen,
  Radio,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Send,
  MessageSquare,
  Users,
  Maximize2,
  Minimize2,
  X,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

interface ChatMessageItem {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
}

interface LiveSessionRoomProps {
  session: InterpretationSession;
  currentUser: User;
  onEndSession: (sessionId: string, durationSeconds?: number) => Promise<void>;
  onClose: () => void;
  onCallFinished?: (sessionId: string) => void;
  onOpenCompletionModal: (sessionId: string) => void;
  onTakeWaitingCall?: (reference: string) => Promise<void>;
  pendingCompletionSessionIds?: string[];
  onOpenPendingCompletion?: (sessionId: string) => void;
}

export const LiveSessionRoom: React.FC<LiveSessionRoomProps> = ({
  session,
  currentUser,
  onEndSession,
  onClose,
  onCallFinished,
  onOpenCompletionModal,
  onTakeWaitingCall,
  pendingCompletionSessionIds = [],
  onOpenPendingCompletion,
}) => {
  const isVideoMode = session.communicationMode === 'video';

  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(!isVideoMode);
  const [isLowBandwidth, setIsLowBandwidth] = useState(session.lowBandwidthMode);
  const [duration, setDuration] = useState(session.durationSeconds || 0);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [showTerminology, setShowTerminology] = useState(false);
  const [endingCall, setEndingCall] = useState(false);

  // LiveKit Connection States (credentials come from server .env — no UI config)
  const [connectionState, setConnectionState] = useState<string>('initializing');
  useCallScreen();
  const [connectionNotice, setConnectionNotice] = useState<string | null>(null);

  // Web Audio mic activity level (0-100)
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [remoteAudioLevel, setRemoteAudioLevel] = useState<number>(0);
  const [remoteParticipantName, setRemoteParticipantName] = useState<string | null>(null);
  const [hasRemoteVideo, setHasRemoteVideo] = useState<boolean>(false);
  const [remoteIsMuted, setRemoteIsMuted] = useState<boolean>(false);
  const [waitingCalls, setWaitingCalls] = useState<InterpretationRequest[]>([]);
  const [clearedWaitingRefs, setClearedWaitingRefs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`orzo-cleared-waiting-${currentUser.id}`);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const addClearedWaitingRefs = (refs: string[]) => {
    setClearedWaitingRefs((prev) => {
      const next = Array.from(new Set([...prev, ...refs]));
      try {
        localStorage.setItem(`orzo-cleared-waiting-${currentUser.id}`, JSON.stringify(next.slice(-200)));
      } catch {
        // ignore storage quota
      }
      return next;
    });
    api.clearWaitingCalls(refs).catch(() => undefined);
  };
  const [takingCall, setTakingCall] = useState<string | null>(null);
  // Live countdown ticker — increments every second to force sidebar re-renders
  const [tick, setTick] = useState(0);
  // Chat stays closed on phone and tablet, the same as the phone call. It opens beside the call on a desktop.
  const [showRightPanel, setShowRightPanel] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true,
  );
  const [chatWidth, setChatWidth] = useState<'narrow' | 'normal' | 'wide'>('normal');
  const [chatHeight, setChatHeight] = useState<'short' | 'normal' | 'tall'>('normal');
  const [rightTab, setRightTab] = useState<'chat' | 'participants'>('chat');
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [unreadChat, setUnreadChat] = useState(0);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // DOM Refs
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  // Streams & Room Refs
  const localStreamRef = useRef<MediaStream | null>(null);
  const roomRef = useRef<Room | null>(null);
  const leaveRef = useRef<() => void>(() => {});
  const leftRef = useRef(false);
  const remoteSeenRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Timer + heartbeat (Eliotel-style presence while the call is open)
  useEffect(() => {
    const timer = setInterval(() => {
      setDuration((prev) => {
        const next = prev + 1;
        if (next % 5 === 0) {
          api
            .sendHeartbeat(session.id, connectionState === 'connected' ? 'optimal' : 'fair', next)
            .then((res) => {
              if (['completed', 'cancelled', 'expired'].includes(res.status)) leaveRef.current();
            })
            .catch(() => undefined);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [session.id, connectionState]);

  // 1-second ticker to drive waiting-calls countdown display
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Reset takingCall when switching to a different live session
  useEffect(() => {
    setTakingCall(null);
  }, [session.id]);

  // Poll waiting calls (interpreters only) -- stops when ending the call.
  // Poll every 2 seconds so new calls appear quickly during an active session.
  useEffect(() => {
    if (currentUser.role !== 'interpreter' || endingCall) return;
    const fetchWaiting = async () => {
      try {
        const res = await api.getWaitingCalls();
        setWaitingCalls(res.waitingCalls || []);
      } catch {
        // ignore transient errors
      }
    };
    fetchWaiting();
    const timer = setInterval(fetchWaiting, 2000);
    return () => clearInterval(timer);
  }, [currentUser.role, session.id, endingCall]);

  const handleTakeCall = async (reference: string) => {
    setTakingCall(reference);
    try {
      // Disconnect current room before switching
      if (roomRef.current) {
        roomRef.current.disconnect();
        roomRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      await onTakeWaitingCall?.(reference);
    } catch (e: any) {
      console.warn('Failed to take waiting call:', e);
      setTakingCall(null);
    }
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const attachLocalPreview = (room: Room) => {
    const pubs = Array.from(room.localParticipant.trackPublications.values());
    const stream = new MediaStream();
    for (const pub of pubs) {
      const track = pub.track;
      if (!track) continue;
      const media = track.mediaStreamTrack;
      if (media) stream.addTrack(media);
    }
    if (stream.getTracks().length) {
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      try {
        const audioTracks = stream.getAudioTracks();
        if (audioTracks.length) {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
              audioContextRef.current.close().catch(() => {});
            }
            const ctx = new AudioContextClass();
            audioContextRef.current = ctx;
            const source = ctx.createMediaStreamSource(new MediaStream([audioTracks[0]]));
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            analyser.smoothingTimeConstant = 0.5;
            source.connect(analyser);
            analyserRef.current = analyser;
            const buffer = new Uint8Array(analyser.frequencyBinCount);
            const checkVolume = () => {
              if (!analyserRef.current) return;
              analyserRef.current.getByteFrequencyData(buffer);
              let sum = 0;
              for (let i = 0; i < buffer.length; i++) sum += buffer[i];
              setAudioLevel(Math.min(100, Math.round((sum / buffer.length / 60) * 100)));
              animFrameRef.current = requestAnimationFrame(checkVolume);
            };
            checkVolume();
          }
        }
      } catch (audioErr) {
        console.warn('Audio metering fallback:', audioErr);
      }
    }
  };

  // Eliotel-style join flow on LiveKit: authorize → token → connect shared room → publish
  useEffect(() => {
    let active = true;

    async function joinCall() {
      try {
        setConnectionState('connecting');
        setConnectionNotice('Joining secure interpretation room...');

        // 1) Mark participant joined (session → active / request → in_session)
        try {
          const token =
            session.sessionToken && !session.sessionToken.startsWith('SES-LIVE')
              ? session.sessionToken
              : undefined;
          await api.joinSession(session.id, token);
        } catch (joinErr: any) {
          console.warn('Session join notice:', joinErr?.message || joinErr);
        }
        if (!active) return;

        // 2) Mint LiveKit token for the shared call room (orzo-<requestReference>)
        const tokenRes = await api.getLiveKitToken(session.id);
        if (!active) return;

        console.info('[LiveSessionRoom] shared call room:', tokenRes.room, 'session:', session.id);

        const room = new Room({
          adaptiveStream: true,
          dynacast: true,
          videoCaptureDefaults: isLowBandwidth
            ? { resolution: { width: 640, height: 360, frameRate: 15 } }
            : { resolution: { width: 1280, height: 720, frameRate: 24 } },
        });
        roomRef.current = room;

        room.on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
          if (!active) return;
          if (state === ConnectionState.Connected) {
            setConnectionState('connected');
            setConnectionNotice(null);
          } else if (state === ConnectionState.Connecting) {
            setConnectionState('connecting');
          } else if (state === ConnectionState.Reconnecting) {
            setConnectionState('reconnecting');
            setConnectionNotice('Reconnecting to the call room...');
          } else if (state === ConnectionState.Disconnected) {
            setConnectionState('disconnected');
          }
        });

        const attachRemoteTrack = (track: RemoteTrack, participant: RemoteParticipant) => {
          setRemoteParticipantName(participant.name || participant.identity);
          if (track.kind === Track.Kind.Video && remoteVideoRef.current) {
            track.attach(remoteVideoRef.current);
            setHasRemoteVideo(true);
            void remoteVideoRef.current.play?.().catch(() => undefined);
          } else if (track.kind === Track.Kind.Audio) {
            if (remoteAudioRef.current) {
              track.attach(remoteAudioRef.current);
              remoteAudioRef.current.muted = false;
              remoteAudioRef.current.volume = 1;
              void remoteAudioRef.current.play().catch(() => {
                // Browser autoplay policy blocked playback — user must click to enable.
                setAudioBlocked(true);
              });
            } else {
              // Fallback: LiveKit can create/attach its own audio element
              track.attach();
            }
            setRemoteAudioLevel(70);
          }
        };

        const bindExistingRemoteTracks = () => {
          room.remoteParticipants.forEach((participant) => {
            setRemoteParticipantName(participant.name || participant.identity);
            participant.trackPublications.forEach((publication: RemoteTrackPublication) => {
              if (!publication.isSubscribed) {
                try {
                  publication.setSubscribed(true);
                } catch {
                  // Older clients may not expose setSubscribed.
                }
              }
              if (publication.track) {
                attachRemoteTrack(publication.track, participant);
              }
            });
          });
        };

        room.on(
          RoomEvent.TrackSubscribed,
          (track: RemoteTrack, _publication: RemoteTrackPublication, participant: RemoteParticipant) => {
            if (!active) return;
            attachRemoteTrack(track, participant);
          }
        );

        room.on(RoomEvent.TrackPublished, (publication: RemoteTrackPublication, participant: RemoteParticipant) => {
          if (!active) return;
          try {
            publication.setSubscribed(true);
          } catch {
            // ignore
          }
          if (publication.track) attachRemoteTrack(publication.track, participant);
        });

        room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
          track.detach();
          if (track.kind === Track.Kind.Video) setHasRemoteVideo(false);
          if (track.kind === Track.Kind.Audio) {
            setRemoteAudioLevel(0);
            setRemoteIsMuted(true);
          }
        });

        // Remote mute/unmute detection
        room.on(RoomEvent.TrackMuted, (publication, participant) => {
          if (!active) return;
          if (participant instanceof RemoteParticipant && publication.kind === Track.Kind.Audio) {
            setRemoteIsMuted(true);
          }
        });
        room.on(RoomEvent.TrackUnmuted, (publication, participant) => {
          if (!active) return;
          if (participant instanceof RemoteParticipant && publication.kind === Track.Kind.Audio) {
            setRemoteIsMuted(false);
          }
        });

        room.on(RoomEvent.ParticipantConnected, (participant: RemoteParticipant) => {
          remoteSeenRef.current = true;
          setRemoteParticipantName(participant.name || participant.identity);
          setConnectionNotice(null);
          // Check initial mute state
          participant.trackPublications.forEach((publication) => {
            if (publication.kind === Track.Kind.Audio && publication.isMuted) {
              setRemoteIsMuted(true);
            }
            if (publication.track) attachRemoteTrack(publication.track, participant);
          });
        });

        room.on(RoomEvent.ParticipantDisconnected, () => {
          setRemoteParticipantName(null);
          setHasRemoteVideo(false);
          setRemoteAudioLevel(0);
          setRemoteIsMuted(false);
          if (!remoteSeenRef.current) return;
          window.setTimeout(() => {
            if (!active || leftRef.current || roomRef.current !== room) return;
            if (room.remoteParticipants.size > 0) return;
            leaveRef.current();
          }, 1200);
        });

        room.on(RoomEvent.DataReceived, (payload: Uint8Array, participant?: RemoteParticipant) => {
          if (!active) return;
          try {
            const decoded = JSON.parse(new TextDecoder().decode(payload));
            if (decoded?.type === 'call-ended') {
              leaveRef.current();
              return;
            }
            if (decoded?.type === 'chat' && decoded?.text) {
              setChatMessages((prev) => [
                ...prev,
                {
                  id: decoded.id || `${Date.now()}-${Math.random()}`,
                  senderId: decoded.senderId || participant?.identity || 'remote',
                  senderName: decoded.senderName || participant?.name || 'Participant',
                  text: String(decoded.text),
                  timestamp: decoded.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                },
              ]);
              setUnreadChat((c) => c + 1);
            }
          } catch {
            // ignore non-chat data packets
          }
        });
        await room.connect(tokenRes.url, tokenRes.token, { autoSubscribe: true });
        if (!active) return;

        setConnectionState('connected');
        setConnectionNotice(null);

        // Bind tracks already in the room (second joiner / reconnect).
        bindExistingRemoteTracks();

        // 3) Publish local AV through LiveKit (single capture path — no double getUserMedia)
        try {
          if (isVideoMode) {
            await room.localParticipant.setMicrophoneEnabled(true);
            await room.localParticipant.setCameraEnabled(true);
            setIsVideoOff(false);
          } else {
            await room.localParticipant.setMicrophoneEnabled(true);
            await room.localParticipant.setCameraEnabled(false);
            setIsVideoOff(true);
          }
        } catch (mediaErr: any) {
          console.warn('Local media publish error:', mediaErr);
          setConnectionNotice(
            mediaErr?.message ||
              'Microphone/camera permission is required. Allow access and rejoin the call.',
          );
        }
        if (!active) return;
        attachLocalPreview(room);
        // Re-bind remotes after publish settles (some SFUs delay TrackSubscribed).
        window.setTimeout(() => {
          if (active && roomRef.current === room) bindExistingRemoteTracks();
        }, 800);
      } catch (err: any) {
        if (!active) return;
        console.warn('LiveKit join error:', err);
        setConnectionState('error');
        setConnectionNotice(err?.message || 'Failed to join the LiveKit call room.');
      }
    }

    joinCall();

    return () => {
      active = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
      if (roomRef.current) {
        roomRef.current.disconnect();
        roomRef.current = null;
      }
      localStreamRef.current = null;
    };
  }, [session.id, session.sessionToken, isVideoMode, isLowBandwidth]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onCallFinishedRef = useRef(onCallFinished);
  onCallFinishedRef.current = onCallFinished;

  const leaveBecauseCallEnded = () => {
    if (leftRef.current) return;
    leftRef.current = true;
    try {
      roomRef.current?.disconnect();
    } catch { /* ignore */ }
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    void onEndSession(session.id, duration).catch(() => undefined);
    if (currentUser.role === 'interpreter') onOpenCompletionModal(session.id);
    else if (onCallFinishedRef.current) onCallFinishedRef.current(session.id);
    else onCloseRef.current();
  };
  leaveRef.current = leaveBecauseCallEnded;

  useEffect(() => {
    let stopped = false;
    const watch = async () => {
      try {
        const res = await api.getSession(session.id);
        if (stopped || !['completed', 'cancelled', 'expired'].includes(res.session.status)) return;
        stopped = true;
        leaveRef.current();
      } catch {
        // A missed status check should not drop a live call.
      }
    };
    watch();
    const timer = window.setInterval(watch, 1500);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [session.id]);

  // Toggle Mute — LiveKit local participant is the source of truth
  const handleToggleMute = async () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (roomRef.current?.localParticipant) {
      try {
        await roomRef.current.localParticipant.setMicrophoneEnabled(!nextMuted);
      } catch (e) {
        console.warn('LiveKit mute toggle:', e);
      }
    }
  };

  // Toggle Video — publish/unpublish via LiveKit only.
  // Works in both audio and video modes so participants can turn on
  // their camera mid-call.
  const handleToggleVideo = async () => {
    const nextVideoOff = !isVideoOff;
    setIsVideoOff(nextVideoOff);
    try {
      if (roomRef.current?.localParticipant) {
        await roomRef.current.localParticipant.setCameraEnabled(!nextVideoOff);
        attachLocalPreview(roomRef.current);
      }
    } catch (e: any) {
      console.warn('Camera toggle error:', e);
      setIsVideoOff(true);
      setConnectionNotice(e?.message || 'Camera permission required for video call.');
    }
  };

  // Enable audio — called from a user click to satisfy browser autoplay policy
  const handleEnableAudio = async () => {
    try {
      if (remoteAudioRef.current) {
        await remoteAudioRef.current.play();
        remoteAudioRef.current.muted = false;
        remoteAudioRef.current.volume = 1;
      }
      setAudioBlocked(false);
    } catch {
      // Still blocked — user may need to click again
    }
  };

  useEffect(() => {
    // Scroll only the message list — scrollIntoView would also scroll the fixed call screen.
    const list = chatEndRef.current?.parentElement;
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }, [chatMessages]);

  // Poll backend session chat so messages work reliably on both client & interpreter sides
  useEffect(() => {
    let stopped = false;
    const syncChat = async () => {
      try {
        const res = await api.getSessionChat(session.id);
        if (stopped || !res.messages) return;
        setChatMessages((prev) => {
          const byId = new Map(prev.map((m) => [m.id, m]));
          let addedRemote = 0;
          for (const m of res.messages) {
            if (!byId.has(m.id)) {
              byId.set(m.id, m);
              if (m.senderId !== currentUser.id) addedRemote++;
            }
          }
          if (addedRemote > 0) {
            setUnreadChat((c) => c + addedRemote);
          }
          return Array.from(byId.values());
        });
      } catch {
        // ignore transient poll errors
      }
    };
    syncChat();
    const timer = window.setInterval(syncChat, 1500);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [session.id, currentUser.id]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    const msg: ChatMessageItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: currentUser.id,
      senderName: currentUser.fullName,
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setChatMessages((prev) => [...prev, msg]);
    setChatInput('');
    api.sendSessionChat(session.id, { id: msg.id, text: msg.text, timestamp: msg.timestamp }).catch(() => undefined);
    try {
      if (roomRef.current?.localParticipant) {
        const bytes = new TextEncoder().encode(JSON.stringify({ type: 'chat', ...msg }));
        await roomRef.current.localParticipant.publishData(bytes, { reliable: true });
      }
    } catch {
      // backend sync already handles delivery
    }
  };

  // End Call — disconnect media first, then notify backend.
  const handleEndCall = async () => {
    if (endingCall || leftRef.current) return;
    leftRef.current = true;
    setEndingCall(true);
    setWaitingCalls([]);

    try {
      if (roomRef.current?.localParticipant) {
        const bytes = new TextEncoder().encode(JSON.stringify({ type: 'call-ended', sessionId: session.id }));
        await roomRef.current.localParticipant.publishData(bytes, { reliable: true });
      }
    } catch { /* the status watch still ends the other side */ }

    try {
      roomRef.current?.disconnect();
    } catch { /* ignore */ }
    try {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    } catch { /* ignore */ }

    try {
      await onEndSession(session.id, duration);
    } catch (err: any) {
      console.warn('End-session API call failed (session will be cleaned up by poll):', err?.message ?? err);
    }

    if (currentUser.role === 'interpreter') {
      onOpenCompletionModal(session.id);
    } else if (onCallFinished) {
      onCallFinished(session.id);
    } else {
      onClose();
    }
  };

  const interpreterHasAccepted = ['ready_to_join', 'active', 'completed'].includes(session.status);
  const remoteDisplayName =
    currentUser.role === 'interpreter'
      ? remoteParticipantName || session.clientName || 'Participant'
      : interpreterHasAccepted
        ? remoteParticipantName || session.interpreterName || 'Interpreter'
        : 'Interpreter';
  const initialsOf = (name: string) =>
    name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
  const ctrlBase = 'flex h-12 w-12 items-center justify-center rounded-full transition-all cursor-pointer';
  const ctrlIdle = 'bg-white/10 text-white hover:bg-white/20';

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0a1615] text-white select-none safe-inset">
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-[#0E9384]/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 right-0 h-[26rem] w-[26rem] rounded-full bg-[#0E9384]/15 blur-3xl" />

      {/* Remote Audio Track (Hidden) — must autoplay + playsInline for mobile/desktop */}
      <audio ref={remoteAudioRef} autoPlay playsInline />

      {/* Audio enable overlay — browser autoplay policy requires a user gesture */}
      {audioBlocked && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#0a1615]/85 backdrop-blur-md text-white">
          <div className="max-w-sm space-y-4 rounded-3xl border border-white/10 bg-white/[0.04] px-8 py-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 ring-1 ring-emerald-400/30">
              <Volume2 className="h-8 w-8 text-emerald-300" />
            </div>
            <h3 className="text-lg font-bold">Click to enable audio</h3>
            <p className="text-sm text-white/60">
              Your browser blocked automatic audio playback for security. Click below to hear the interpreter.
            </p>
            <button
              onClick={handleEnableAudio}
              className="h-12 rounded-full bg-emerald-500 px-8 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 cursor-pointer"
            >
              Enable Audio
            </button>
          </div>
        </div>
      )}

      {/* Top Header Bar */}
      <header className="relative z-10 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-black/20 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            {connectionState === 'connected' && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
            <span
              className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                connectionState === 'connected' ? 'bg-emerald-400' : connectionState === 'connecting' ? 'bg-amber-400 animate-pulse' : 'bg-[#F6F7F4]0'
              }`}
            />
          </span>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold tracking-tight sm:text-base">Live Interpretation Session</span>
              <span className="hidden shrink-0 whitespace-nowrap rounded-md bg-white/[0.08] px-2 py-0.5 font-mono text-[11px] text-white/70 sm:inline">
                {session.id}
              </span>
              <span className="hidden whitespace-nowrap rounded-md bg-white/[0.08] px-2 py-0.5 text-[11px] text-white/60 lg:inline">
                Ref: {session.requestReference}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-white/50">
              {session.organizationName} • {session.serviceCategory.replace('_', ' ').toUpperCase()} •{' '}
              <strong className="font-semibold text-[#E8C56A]">
                {session.sourceLanguage.toUpperCase()} ⇄ {session.targetLanguage.toUpperCase()}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {currentUser.role === 'interpreter' && pendingCompletionSessionIds.length > 0 && onOpenPendingCompletion && (
            <button
              type="button"
              onClick={() => onOpenPendingCompletion(pendingCompletionSessionIds[0])}
              className="flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer"
              title={`Fill completion report for previous session ${pendingCompletionSessionIds[0]}`}
            >
              <FileCheck className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">
                Report {pendingCompletionSessionIds[0]}
                {pendingCompletionSessionIds.length > 1 ? ` (+${pendingCompletionSessionIds.length - 1})` : ''}
              </span>
            </button>
          )}

          <div className="flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 font-mono text-xs">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
            <Clock className="h-3.5 w-3.5 text-white/50" />
            <span className="font-semibold tabular-nums">{formatTimer(duration)}</span>
          </div>

          <div
            className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold sm:flex ${
              connectionState === 'connected' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
            }`}
            title="Live media connection"
          >
            <Signal className="h-3.5 w-3.5" />
            <span>{connectionState === 'connected' ? 'Live Connected' : 'Connecting…'}</span>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 text-[11px] text-white/60 md:flex">
            <Shield className="h-3.5 w-3.5" />
            <span>Encrypted · No Recording</span>
          </div>

          <button
            onClick={() => setShowTerminology(!showTerminology)}
            aria-pressed={showTerminology}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              showTerminology ? 'bg-white text-[#0A1B33]' : 'bg-white/[0.08] text-white/80 hover:bg-white/15'
            }`}
            title="Linguistic Glossary"
          >
            <BookOpen className="h-4 w-4" />
            <span className="hidden lg:inline">Glossary</span>
          </button>
        </div>
      </header>

      {/* Connection / permission notices */}
      {connectionNotice && (
        <div className="relative z-10 flex items-center gap-2 border-b border-amber-400/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
          <span className="truncate">{connectionNotice}</span>
        </div>
      )}

      {/* Main Workspace Body */}
      <div className="relative z-10 flex flex-1 flex-col overflow-hidden xl:flex-row">
        {/* Stage + controls */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3 sm:p-5">
          <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-2 gap-3 sm:gap-4 xl:grid-cols-2 xl:grid-rows-1">
            {/* Remote participant */}
            <div className="group relative min-h-0 overflow-hidden rounded-3xl bg-[#0A1B33] ring-1 ring-white/10 shadow-2xl shadow-black/40 xl:order-2">
              <video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-cover" />
              {!hasRemoteVideo && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 pb-10 sm:gap-5 sm:pb-0 bg-[radial-gradient(circle_at_center,rgba(46,115,112,0.45),#0f2524_70%)]">
                  <div className="relative flex h-16 w-16 items-center justify-center sm:h-28 sm:w-28">
                    <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/10 [animation-duration:2.2s]" />
                    <span className="absolute inset-2 rounded-full bg-emerald-400/10" />
                    <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#2BB5A6] to-[#0F2B4D] text-base font-bold ring-4 ring-white/10 sm:h-20 sm:w-20 sm:text-2xl">
                      {initialsOf(remoteDisplayName)}
                    </span>
                  </div>
                  <div className="hidden h-6 items-end gap-1 sm:flex">
                    {[0.4, 0.7, 1.0, 0.6, 0.8, 0.5, 0.9].map((h, i) => (
                      <span key={i} className="w-1 animate-bounce rounded-full bg-emerald-300/80" style={{ height: `${Math.round(h * 20)}px`, animationDelay: `${i * 0.1}s`, animationDuration: '0.9s' }} />
                    ))}
                  </div>
                  <span className="hidden items-center gap-1.5 text-xs font-semibold text-emerald-200 sm:flex">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                    Live Audio
                  </span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
              <div className="absolute left-3 top-3 z-10 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow-sm backdrop-blur-sm sm:left-4 sm:top-4">
                {currentUser.role === 'interpreter' ? 'Caller' : 'Interpreter'}
              </div>
              <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-full bg-black/45 py-1.5 pl-1.5 pr-3.5 text-sm font-medium backdrop-blur-md sm:bottom-4 sm:left-4">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold">{initialsOf(remoteDisplayName)}</span>
                <span className="max-w-[12rem] truncate">{remoteDisplayName}</span>
                {remoteIsMuted ? <MicOff className="h-3.5 w-3.5 text-red-400" /> : <Mic className="h-3.5 w-3.5 text-emerald-300" />}
              </div>
            </div>

            {/* Local participant */}
            <div className="relative min-h-0 overflow-hidden rounded-3xl bg-[#0A1B33] ring-1 ring-white/10 shadow-2xl shadow-black/40 xl:order-1">
              <video ref={localVideoRef} autoPlay playsInline muted className="h-full w-full object-cover -scale-x-100" />
              {isVideoOff && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 pb-10 sm:pb-0 bg-[radial-gradient(circle_at_center,rgba(46,115,112,0.35),#0f2524_70%)]">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-base font-bold ring-4 ring-white/5 sm:h-20 sm:w-20 sm:text-2xl">
                    {initialsOf(currentUser.fullName)}
                  </span>
                  <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/70 sm:flex">
                    {isMuted ? <><MicOff className="h-3.5 w-3.5 text-red-400" /><span className="text-red-300">Muted</span></> : <><VideoOff className="h-3.5 w-3.5" />Camera Off</>}
                  </span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
              <div className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#0A1B33] shadow-sm sm:left-4 sm:top-4">
                {currentUser.role === 'interpreter' ? 'Interpreter (You)' : 'Caller (You)'}
              </div>
              <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-full bg-black/45 py-1.5 pl-1.5 pr-3.5 text-sm font-medium backdrop-blur-md sm:bottom-4 sm:left-4">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold">{initialsOf(currentUser.fullName)}</span>
                <span className="max-w-[12rem] truncate">{currentUser.fullName}</span>
                {isMuted ? <MicOff className="h-3.5 w-3.5 text-red-400" /> : <Mic className="h-3.5 w-3.5 text-emerald-300" />}
              </div>
            </div>
          </div>

          {/* Speakerphone banner */}
          {session.communicationMode === 'phone_assisted' && (
            <div className="flex items-center gap-2 rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-2.5 text-xs text-cyan-100">
              <Radio className="h-4 w-4 shrink-0 text-cyan-300" />
              <span><strong>Speakerphone Mode</strong> — Active on terminal speakerphone.</span>
            </div>
          )}

          {/* Control Bar */}
          <div className="flex flex-shrink-0 justify-center">
            <div className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-2 shadow-2xl shadow-black/40 backdrop-blur-xl sm:gap-3 sm:px-3">
              <button onClick={handleToggleMute} className={`${ctrlBase} ${isMuted ? 'bg-red-500 text-white hover:bg-red-400' : ctrlIdle}`} title={isMuted ? 'Unmute' : 'Mute'} aria-label={isMuted ? 'Unmute' : 'Mute'} aria-pressed={isMuted}>
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
              <button onClick={handleToggleVideo} className={`${ctrlBase} ${isVideoOff ? 'bg-red-500 text-white hover:bg-red-400' : ctrlIdle}`} title={isVideoOff ? 'Turn on camera' : 'Turn off camera'} aria-label={isVideoOff ? 'Turn on camera' : 'Turn off camera'} aria-pressed={isVideoOff}>
                {isVideoOff ? <VideoOff className="h-5 w-5" /> : <VideoIcon className="h-5 w-5" />}
              </button>
              <button
                onClick={() => setIsLowBandwidth(!isLowBandwidth)}
                aria-pressed={isLowBandwidth}
                title="Low-Bandwidth"
                className={`flex h-12 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all cursor-pointer sm:px-4 ${isLowBandwidth ? 'bg-[#E8C56A] text-[#0A1B33]' : ctrlIdle}`}
              >
                <Wifi className="h-4 w-4" />
                <span className="hidden sm:inline">Low-Bandwidth</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowRightPanel((prev) => !prev);
                  setRightTab('chat');
                  setUnreadChat(0);
                }}
                aria-pressed={showRightPanel && rightTab === 'chat'}
                className={`relative flex h-12 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all cursor-pointer sm:px-4 ${showRightPanel && rightTab === 'chat' ? 'bg-white text-[#0A1B33]' : ctrlIdle}`}
                title="Toggle Session Chat"
              >
                <MessageSquare className="h-4 w-4" />
                <span className="hidden sm:inline">Chat</span>
                {unreadChat > 0 && (!showRightPanel || rightTab !== 'chat') && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white ring-2 ring-[#0a1615]">
                    {unreadChat}
                  </span>
                )}
              </button>
              <span className="mx-0.5 hidden h-8 w-px bg-white/10 sm:block" aria-hidden />
              <button onClick={handleEndCall} disabled={endingCall} className="flex h-12 items-center gap-2 whitespace-nowrap rounded-full bg-red-500 px-5 text-sm font-semibold text-white shadow-lg shadow-red-500/30 transition hover:bg-red-600 disabled:opacity-60 cursor-pointer sm:px-6">
                <PhoneOff className="h-4 w-4" />
                <span>{endingCall ? 'Ending...' : 'End Call'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Waiting / Incoming Calls Card + Live Session Chat */}
        {(() => {
          const visibleWaiting = waitingCalls.filter((c) => !clearedWaitingRefs.includes(c.reference));
          const isInterpreter = currentUser.role === 'interpreter' && !endingCall;
          const hasWaiting = isInterpreter && visibleWaiting.length > 0;
          if (!showRightPanel && !hasWaiting) return null;
          const widthClass = chatWidth === 'narrow' ? 'xl:w-72' : chatWidth === 'wide' ? 'xl:w-[28rem] 2xl:w-[32rem]' : 'xl:w-80 2xl:w-96';
          const iconBtn = 'rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white disabled:opacity-30 cursor-pointer';
          return (
        <aside className={`w-full ${widthClass} flex max-h-[44vh] flex-shrink-0 flex-col gap-3 overflow-hidden border-t border-white/[0.08] bg-black/20 p-3 backdrop-blur-xl transition-all duration-200 xl:max-h-none xl:border-l xl:border-t-0`}>
          {/* Waiting / Incoming Calls (always visible for interpreters in live session) */}
          {isInterpreter && (
            <div className={`flex max-h-64 flex-shrink-0 flex-col gap-2.5 overflow-y-auto rounded-2xl border p-3 ${hasWaiting ? 'border-emerald-400/25 bg-emerald-500/[0.06]' : 'border-white/[0.08] bg-white/[0.03]'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${hasWaiting ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/[0.06] text-white/40'}`}>
                    <PhoneCall className={`h-3.5 w-3.5 ${hasWaiting ? 'animate-pulse' : ''}`} />
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wide text-white/90">
                    {hasWaiting ? `Incoming Call (${visibleWaiting.length})` : 'Waiting Calls (0)'}
                  </span>
                </div>
                {hasWaiting && (
                  <button
                    type="button"
                    onClick={() => addClearedWaitingRefs(visibleWaiting.map((c) => c.reference))}
                    className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>
              {!hasWaiting && (
                <p className="text-xs text-white/45">
                  No callers waiting right now. New matching calls will appear here.
                </p>
              )}
              {visibleWaiting.map((call) => {
                void tick;
                const expiresAt = call.assignmentExpiresAt ? new Date(call.assignmentExpiresAt).getTime() : 0;
                const createdMs = call.createdAt ? new Date(call.createdAt).getTime() : Date.now();
                const secondsLeft = expiresAt
                  ? Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
                  : Math.max(0, 60 - Math.max(0, Math.floor((Date.now() - createdMs) / 1000)));
                const isMissed = secondsLeft <= 0;
                return (
                  <div key={call.reference} className={`relative overflow-hidden rounded-xl border p-3 transition-colors ${isMissed ? 'border-red-400/25 bg-red-500/[0.08]' : 'border-emerald-400/30 bg-white/[0.05]'}`}>
                    <span className={`absolute inset-y-0 left-0 w-1 ${isMissed ? 'bg-red-500' : 'bg-emerald-400'}`} aria-hidden />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-white/50">{call.reference}</span>
                      <div className="flex items-center gap-1">
                        <span className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${isMissed ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                          {secondsLeft}s
                        </span>
                        <button
                          type="button"
                          onClick={() => addClearedWaitingRefs([call.reference])}
                          className="rounded-md p-1 text-white/40 hover:bg-white/10 hover:text-white cursor-pointer"
                          title="Clear card"
                          aria-label="Clear card"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold leading-tight text-white">
                      {call.requesterName}
                      {call.organizationName ? <span className="font-normal text-white/50"> · {call.organizationName}</span> : <span className="font-normal text-white/50"> wants to connect</span>}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                      <span className="font-semibold text-[#E8C56A]">{call.sourceLanguage?.toUpperCase()}</span>
                      <span className="text-white/30">→</span>
                      <span className="font-semibold text-white">{call.targetLanguage?.toUpperCase()}</span>
                      <span className="text-white/30">·</span>
                      <span className="truncate capitalize text-white/50">{call.serviceCategory?.replace(/_/g, ' ')}</span>
                      {call.urgency === 'emergency' && (
                        <span className="ml-auto rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Emergency</span>
                      )}
                    </div>
                    <div className="mt-2.5">
                      {isMissed ? (
                        <button
                          type="button"
                          disabled
                          className="flex h-9 w-full items-center justify-center rounded-lg bg-red-500/15 text-xs font-semibold text-red-300 cursor-not-allowed"
                        >
                          Missed Call
                        </button>
                      ) : (
                        <button
                          onClick={() => handleTakeCall(call.reference)}
                          disabled={takingCall === call.reference}
                          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 text-xs font-semibold text-white transition-all hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                        >
                          <PhoneCall className="h-3.5 w-3.5" />
                          {takingCall === call.reference ? 'Connecting...' : 'Take Call'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Session Chat & Participants */}
          <div className={`${chatHeight === 'short' ? 'mt-auto h-60 flex-shrink-0' : 'min-h-0 flex-1'} flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] transition-all duration-200`}>
            <div className="flex items-center gap-1 border-b border-white/[0.08] p-2">
              <div role="tablist" className="grid min-w-0 flex-1 grid-cols-2 gap-1 rounded-xl bg-black/20 p-1">
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'chat'}
                  onClick={() => setRightTab('chat')}
                  className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    rightTab === 'chat' ? 'bg-white text-[#0A1B33] shadow-sm' : 'text-white/60 hover:text-white'
                  }`}
                >
                  <MessageSquare className="hidden h-3.5 w-3.5 2xl:block" />
                  <span className="truncate">Session Chat</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'participants'}
                  onClick={() => setRightTab('participants')}
                  className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    rightTab === 'participants' ? 'bg-white text-[#0A1B33] shadow-sm' : 'text-white/60 hover:text-white'
                  }`}
                >
                  <Users className="hidden h-3.5 w-3.5 2xl:block" />
                  <span>Participants</span>
                </button>
              </div>
              <button type="button" onClick={() => setChatHeight((h) => (h === 'short' ? 'normal' : h === 'normal' ? 'tall' : 'tall'))} disabled={chatHeight === 'tall'} className={iconBtn} title="Make chat taller" aria-label="Make chat taller">
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setChatHeight((h) => (h === 'tall' ? 'normal' : h === 'normal' ? 'short' : 'short'))} disabled={chatHeight === 'short'} className={iconBtn} title="Make chat shorter" aria-label="Make chat shorter">
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setChatWidth((w) => (w === 'wide' ? 'normal' : w === 'normal' ? 'narrow' : 'normal'))} disabled={chatWidth === 'narrow'} className={`${iconBtn} hidden xl:inline-flex`} title="Make chat narrower" aria-label="Make chat narrower">
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setChatWidth((w) => (w === 'narrow' ? 'normal' : w === 'normal' ? 'wide' : 'wide'))} disabled={chatWidth === 'wide'} className={`${iconBtn} hidden xl:inline-flex`} title="Make chat wider" aria-label="Make chat wider">
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {rightTab === 'chat' ? (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto p-3">
                  {chatMessages.length === 0 && (
                    <div className="flex flex-col items-center gap-2 py-8 text-center text-xs text-white/40">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06]">
                        <MessageSquare className="h-4 w-4" />
                      </span>
                      Send a message to the other participant in this session.
                    </div>
                  )}
                  {chatMessages.map((msg) => {
                    const isMe = msg.senderId === currentUser.id;
                    return (
                      <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <span className="mb-1 px-1 text-[11px] text-white/40">
                          {isMe ? 'You' : msg.senderName} · {msg.timestamp}
                        </span>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                            isMe ? 'rounded-br-md bg-[#0E9384] text-white' : 'rounded-bl-md bg-white/10 text-white/90'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                <form onSubmit={handleSendChat} className="flex items-center gap-2 border-t border-white/[0.08] p-2.5">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type message..."
                    aria-label="Type message"
                    className="h-10 flex-1 rounded-full border border-white/10 bg-white/[0.06] px-4 text-sm text-white placeholder:text-white/35 focus:border-[#E8C56A]/50 focus:outline-none focus:ring-2 focus:ring-[#E8C56A]/20"
                  />
                  <button
                    type="submit"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0E9384] text-white transition hover:bg-[#0E9384] cursor-pointer"
                    title="Send message"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                <div className="flex items-center gap-3 rounded-xl bg-white/[0.05] p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E9384] text-xs font-bold">{initialsOf(currentUser.fullName)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{currentUser.fullName} (You)</p>
                    <p className="text-xs capitalize text-white/45">{currentUser.role}</p>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">Connected</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-white/[0.05] p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold">{initialsOf(remoteDisplayName)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{remoteDisplayName}</p>
                    <p className="truncate text-xs text-white/45">{session.organizationName}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${remoteParticipantName ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                    {remoteParticipantName ? 'Connected' : 'Waiting'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </aside>
          );
        })()}

        {/* Sidebar Glossary */}
        {showTerminology && (
          <div className="z-20 flex w-full flex-col justify-between overflow-y-auto border-t border-white/[0.08] bg-black/30 p-4 backdrop-blur-xl xl:w-80 xl:border-l xl:border-t-0">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center space-x-2">
                  <BookOpen className="w-4 h-4 text-[#E8C56A]" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    Linguistic Glossary
                  </h3>
                </div>
                <button
                  onClick={() => setShowTerminology(false)}
                  className="text-slate-400 hover:text-white text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="mt-4 space-y-3">
                <div className="rounded-xl bg-white/[0.05] p-3 text-xs">
                  <div className="font-semibold text-[#E8C56A]">Clinical Consent (የሕክምና ፈቃድ)</div>
                  <div className="mt-1.5 text-[12px] leading-5 text-white/70">
                    <strong>Amharic:</strong> የህክምና ስምምነት መስጠት
                    <br />
                    <strong>Oromo:</strong> Hayyama yaalaa kennuu
                    <br />
                    <strong>Tigrinya:</strong> ስምምዕ ሕክምና ምሃብ
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.05] p-3 text-xs">
                  <div className="font-semibold text-[#E8C56A]">Sworn Testimony (የመሃላ ቃል)</div>
                  <div className="mt-1.5 text-[12px] leading-5 text-white/70">
                    <strong>Amharic:</strong> የመሐላ ቃል መስጠት
                    <br />
                    <strong>Oromo:</strong> Kakuudhaan ragaa kennuu
                    <br />
                    <strong>English:</strong> Give sworn testimony
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.05] p-3 text-xs">
                  <div className="font-semibold text-[#E8C56A]">Triage / Emergency (አስቸኳይ ሕክምና)</div>
                  <div className="mt-1.5 text-[12px] leading-5 text-white/70">
                    <strong>Amharic:</strong> ድንገተኛ የሕክምና እርዳታ
                    <br />
                    <strong>Oromo:</strong> Yaala ariifachiisaa
                    <br />
                    <strong>Tigrinya:</strong> ህጹጽ ረድኤት ሕክምና
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-white/[0.08] pt-3 text-[11px] text-white/40">
              Verified clinical & legal terminology.
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
