import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Meeting, User } from '../types';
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
} from 'livekit-client';
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  Signal,
  Clock,
  User as UserIcon,
  Users,
  Volume2,
} from 'lucide-react';

interface ParticipantInfo {
  identity: string;
  name: string;
  hasVideo: boolean;
  isMuted: boolean;
}

/** Equal columns and rows so every person stays the same size and fits on one screen. */
function meetingGrid(count: number) {
  if (count <= 1) return { cols: 1, rows: 1 };
  if (count === 2) return { cols: 2, rows: 1 };
  if (count <= 4) return { cols: 2, rows: 2 };
  if (count <= 6) return { cols: 3, rows: 2 };
  if (count <= 9) return { cols: 3, rows: 3 };
  if (count <= 12) return { cols: 4, rows: 3 };
  if (count <= 16) return { cols: 4, rows: 4 };
  const cols = Math.ceil(Math.sqrt(count));
  return { cols, rows: Math.ceil(count / cols) };
}

interface MeetingRoomProps {
  meeting: Meeting;
  currentUser: User;
  onEnd: (meetingId: string) => Promise<void>;
  onClose: () => void;
}

export const MeetingRoom: React.FC<MeetingRoomProps> = ({
  meeting,
  currentUser,
  onEnd,
  onClose,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(meeting.communicationMode !== 'video');
  const [duration, setDuration] = useState(0);
  const [connectionState, setConnectionState] = useState<string>('initializing');
  useCallScreen();
  const [connectionNotice, setConnectionNotice] = useState<string | null>(null);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [endingMeeting, setEndingMeeting] = useState(false);
  const [participants, setParticipants] = useState<ParticipantInfo[]>([]);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  // Single shared audio element for all remote audio (works for group calls)
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const roomRef = useRef<Room | null>(null);

  // Map: identity → DOM video element (populated by ref callbacks)
  const remoteVideoRefs = useRef<Map<string, HTMLVideoElement | null>>(new Map());
  // Map: identity → pending video track waiting for a DOM element
  const pendingTracks = useRef<Map<string, RemoteTrack>>(new Map());

  // Timer
  useEffect(() => {
    const timer = setInterval(() => setDuration((p) => p + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Keep both sides synchronized: when the HOST ends the meeting,
  // all peers disconnect as soon as the meeting status is updated.
  useEffect(() => {
    if (meeting.creatorId === currentUser.id) return; // host controls their own close
    let stopped = false;
    const watch = async () => {
      try {
        const res = await api.getMeetingDetail(meeting.id);
        if (stopped || res.meeting.status !== 'ended') return;
        stopped = true;
        try { roomRef.current?.disconnect(); } catch {}
        localStreamRef.current?.getTracks().forEach((track) => track.stop());
        onClose();
      } catch {
        // A missed status check should not drop a live call.
      }
    };
    const timer = window.setInterval(watch, 1500);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [meeting.id, meeting.creatorId, currentUser.id, onClose]);

  const formatTimer = (s: number) => {
    const m = Math.floor(s / 60);
    return `${m.toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;
  };

  // Called by ref callback when a remote video element mounts — attach any pending track
  const onRemoteVideoMount = useCallback((identity: string, el: HTMLVideoElement | null) => {
    remoteVideoRefs.current.set(identity, el);
    if (el) {
      const pending = pendingTracks.current.get(identity);
      if (pending) {
        pending.attach(el);
        void el.play?.().catch(() => undefined);
        pendingTracks.current.delete(identity);
        // Mark as having video
        setParticipants((prev) =>
          prev.map((p) => p.identity === identity ? { ...p, hasVideo: true } : p),
        );
      }
    }
  }, []);

  const attachRemoteTrack = useCallback((track: RemoteTrack, participant: RemoteParticipant) => {
    if (track.kind === Track.Kind.Audio) {
      // Use LiveKit's own element as fallback — works better for multi-participant
      track.attach();
      setParticipants((prev) =>
        prev.map((p) => p.identity === participant.identity ? { ...p, isMuted: false } : p),
      );
    } else if (track.kind === Track.Kind.Video) {
      // Add participant tile first
      setParticipants((prev) => {
        if (prev.find((p) => p.identity === participant.identity)) {
          return prev.map((p) =>
            p.identity === participant.identity ? { ...p, hasVideo: true } : p,
          );
        }
        return [
          ...prev,
          {
            identity: participant.identity,
            name: participant.name || participant.identity,
            hasVideo: true,
            isMuted: false,
          },
        ];
      });

      // Try to attach immediately if element already mounted
      const el = remoteVideoRefs.current.get(participant.identity);
      if (el) {
        track.attach(el);
        void el.play?.().catch(() => undefined);
      } else {
        // Store for when the DOM element mounts
        pendingTracks.current.set(participant.identity, track);
      }
    }
  }, []);

  // Join meeting on mount
  useEffect(() => {
    let active = true;

    async function join() {
      try {
        setConnectionState('connecting');
        setConnectionNotice('Joining meeting...');

        const tokenRes = await api.joinMeeting(meeting.id);
        if (!active) return;

        const room = new Room({
          adaptiveStream: true,
          dynacast: true,
          videoCaptureDefaults: { resolution: { width: 1280, height: 720, frameRate: 24 } },
        });
        roomRef.current = room;

        room.on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
          if (!active) return;
          if (state === ConnectionState.Connected) {
            setConnectionState('connected');
            setConnectionNotice(null);
          } else if (state === ConnectionState.Reconnecting) {
            setConnectionState('reconnecting');
            setConnectionNotice('Network changed — reconnecting to the meeting...');
          } else if (state === ConnectionState.Disconnected) {
            setConnectionState('disconnected');
          }
        });

        room.on(
          RoomEvent.TrackSubscribed,
          (track: RemoteTrack, _pub: RemoteTrackPublication, participant: RemoteParticipant) => {
            if (!active) return;
            attachRemoteTrack(track, participant);
          },
        );

        room.on(
          RoomEvent.TrackPublished,
          (pub: RemoteTrackPublication, participant: RemoteParticipant) => {
            if (!active) return;
            try { pub.setSubscribed(true); } catch {}
            if (pub.track) attachRemoteTrack(pub.track, participant);
          },
        );

        room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
          track.detach();
        });

        room.on(RoomEvent.TrackMuted, (pub, participant) => {
          if (!active) return;
          if (participant instanceof RemoteParticipant && pub.kind === Track.Kind.Audio) {
            setParticipants((prev) =>
              prev.map((p) => p.identity === participant.identity ? { ...p, isMuted: true } : p),
            );
          }
        });

        room.on(RoomEvent.TrackUnmuted, (pub, participant) => {
          if (!active) return;
          if (participant instanceof RemoteParticipant && pub.kind === Track.Kind.Audio) {
            setParticipants((prev) =>
              prev.map((p) => p.identity === participant.identity ? { ...p, isMuted: false } : p),
            );
          }
        });

        room.on(RoomEvent.ParticipantConnected, (participant: RemoteParticipant) => {
          if (!active) return;
          setParticipants((prev) => {
            if (prev.find((p) => p.identity === participant.identity)) return prev;
            return [
              ...prev,
              {
                identity: participant.identity,
                name: participant.name || participant.identity,
                hasVideo: false,
                isMuted: false,
              },
            ];
          });
          participant.trackPublications.forEach((pub) => {
            try { pub.setSubscribed(true); } catch {}
            if (pub.track) attachRemoteTrack(pub.track, participant);
          });
        });

        room.on(RoomEvent.ParticipantDisconnected, (participant: RemoteParticipant) => {
          setParticipants((prev) => prev.filter((p) => p.identity !== participant.identity));
          pendingTracks.current.delete(participant.identity);
          remoteVideoRefs.current.delete(participant.identity);
        });

        // Seed existing participants before connect resolves
        room.remoteParticipants.forEach((participant) => {
          setParticipants((prev) => {
            if (prev.find((p) => p.identity === participant.identity)) return prev;
            return [
              ...prev,
              {
                identity: participant.identity,
                name: participant.name || participant.identity,
                hasVideo: false,
                isMuted: false,
              },
            ];
          });
          participant.trackPublications.forEach((pub) => {
            try { pub.setSubscribed(true); } catch {}
            if (pub.track) attachRemoteTrack(pub.track, participant);
          });
        });

        await room.connect(tokenRes.url, tokenRes.token, { autoSubscribe: true });
        if (!active) return;

        setConnectionState('connected');
        setConnectionNotice(null);

        // Re-bind after connect settles (second-joiner path)
        room.remoteParticipants.forEach((participant) => {
          participant.trackPublications.forEach((pub) => {
            try { pub.setSubscribed(true); } catch {}
            if (pub.track) attachRemoteTrack(pub.track, participant);
          });
        });

        // Publish local tracks
        try {
          await room.localParticipant.setMicrophoneEnabled(true);
          if (meeting.communicationMode === 'video') {
            await room.localParticipant.setCameraEnabled(true);
            setIsVideoOff(false);
          } else {
            await room.localParticipant.setCameraEnabled(false);
          }
        } catch (mediaErr: any) {
          console.warn('Media publish error:', mediaErr);
          setConnectionNotice(mediaErr?.message || 'Microphone/camera permission required.');
        }

        // Local video preview
        const attachLocal = () => {
          if (!room.localParticipant || !localVideoRef.current) return;
          const pubs = Array.from(room.localParticipant.trackPublications.values());
          const stream = new MediaStream();
          for (const pub of pubs) {
            const media = pub.track?.mediaStreamTrack;
            if (media) stream.addTrack(media);
          }
          if (stream.getTracks().length) {
            localStreamRef.current = stream;
            localVideoRef.current.srcObject = stream;
          }
        };
        attachLocal();
        // Also attach after a short delay in case camera stream is slightly delayed
        window.setTimeout(attachLocal, 500);

      } catch (err: any) {
        if (!active) return;
        console.warn('Meeting join error:', err);
        setConnectionState('error');
        setConnectionNotice(err?.message || 'Failed to join the meeting.');
      }
    }

    join();

    return () => {
      active = false;
      if (roomRef.current) {
        roomRef.current.disconnect();
        roomRef.current = null;
      }
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      pendingTracks.current.clear();
    };
  }, [meeting.id, attachRemoteTrack]);

  const handleToggleMute = async () => {
    const next = !isMuted;
    setIsMuted(next);
    try { await roomRef.current?.localParticipant.setMicrophoneEnabled(!next); } catch {}
  };

  const handleToggleVideo = async () => {
    const next = !isVideoOff;
    setIsVideoOff(next);
    try {
      await roomRef.current?.localParticipant.setCameraEnabled(!next);
      // Refresh local preview
      if (localVideoRef.current && roomRef.current) {
        const pubs = Array.from(roomRef.current.localParticipant.trackPublications.values());
        const stream = new MediaStream();
        for (const pub of pubs) {
          const media = pub.track?.mediaStreamTrack;
          if (media) stream.addTrack(media);
        }
        if (stream.getTracks().length) localVideoRef.current.srcObject = stream;
      }
    } catch (e: any) {
      console.warn('Camera toggle:', e);
      setIsVideoOff(true);
    }
  };

  const handleEnableAudio = async () => {
    try {
      if (remoteAudioRef.current) await remoteAudioRef.current.play();
      setAudioBlocked(false);
    } catch {}
  };

  const handleEndMeeting = async () => {
    if (endingMeeting) return;
    setEndingMeeting(true);

    try { roomRef.current?.disconnect(); } catch { /* ignore */ }
    try { localStreamRef.current?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }

    const isHost = meeting.creatorId === currentUser.id;
    if (isHost) {
      // Host ends the meeting for everyone — status watcher closes all peers.
      try {
        await onEnd(meeting.id);
      } catch (err: any) {
        console.warn('End-meeting API call failed:', err?.message ?? err);
      }
    }
    // Non-hosts just disconnect locally — the meeting continues for others.
    onClose();
  };

  const initialsOf = (name: string) =>
    name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
  const isHost = meeting.creatorId === currentUser.id;
  const total = participants.length + 1;
  const { cols, rows } = meetingGrid(total);
  const compact = total > 4;
  const tileClass =
    'relative h-full min-h-0 w-full min-w-0 overflow-hidden rounded-2xl bg-[#13302f] ring-1 ring-white/10';
  const avatarBg = ['from-[#4f9b96] to-[#1f4a48]', 'from-[#7fbbb6] to-[#245b58]', 'from-[#8E989E] to-[#4b5563]', 'from-[#3a8580] to-[#13302f]'];
  const ctrlBase = 'flex h-12 w-12 items-center justify-center rounded-full transition-all cursor-pointer';

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0a1615] text-white select-none safe-inset">
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-[#2E7370]/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 right-0 h-[26rem] w-[26rem] rounded-full bg-[#2E7370]/15 blur-3xl" />

      {/* Hidden audio element as fallback */}
      <audio ref={remoteAudioRef} autoPlay playsInline />

      {audioBlocked && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#0a1615]/85 backdrop-blur-md">
          <div className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.04] px-8 py-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 ring-1 ring-emerald-400/30">
              <Volume2 className="h-8 w-8 text-emerald-300" />
            </div>
            <h3 className="text-lg font-bold">Click to enable audio</h3>
            <button
              onClick={handleEnableAudio}
              className="h-12 rounded-full bg-emerald-500 px-8 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 cursor-pointer"
            >
              Enable Audio
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-black/20 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2E7370]/40 text-[#a6eee4] ring-1 ring-white/10">
            <Users className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold sm:text-base">{meeting.title}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <div className="flex -space-x-1.5">
                {[currentUser.fullName, ...participants.map((p) => p.name)].slice(0, 4).map((name, i) => (
                  <span key={`${name}-${i}`} className={`flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br ${avatarBg[i % avatarBg.length]} text-[8px] font-bold ring-2 ring-[#0a1615]`}>
                    {initialsOf(name)}
                  </span>
                ))}
              </div>
              <span className="text-xs text-white/50">
                {participants.length + 1} participant{participants.length !== 0 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 font-mono text-xs">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
            <Clock className="h-3.5 w-3.5 text-white/50" />
            <span className="font-semibold tabular-nums">{formatTimer(duration)}</span>
          </div>
          <div className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
            connectionState === 'connected' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
          }`}>
            <Signal className="h-3.5 w-3.5" />
            <span>{connectionState === 'connected' ? 'Live' : 'Connecting…'}</span>
          </div>
        </div>
      </header>

      {connectionNotice && (
        <div className="relative z-10 flex items-center gap-2 border-b border-amber-400/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
          <span className="truncate">{connectionNotice}</span>
        </div>
      )}

      {/* Participant Grid — every tile shares the same cell, and the grid shrinks to fit the screen */}
      <div className="relative z-10 min-h-0 flex-1 overflow-hidden p-2 sm:p-4">
        <div
          className="grid h-full w-full min-h-0 gap-2 sm:gap-3"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          }}
        >
          {/* Local participant tile */}
          <div className={tileClass}>
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 h-full w-full object-contain -scale-x-100"
            />
            {isVideoOff && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-[radial-gradient(circle_at_center,rgba(46,115,112,0.45),#0f2524_70%)]">
                <span className={`flex items-center justify-center rounded-full bg-gradient-to-br ${avatarBg[0]} font-bold ring-4 ring-white/10 ${compact ? 'h-12 w-12 text-base' : 'h-20 w-20 text-2xl'}`}>
                  {initialsOf(currentUser.fullName)}
                </span>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
            {isHost && (
              <span className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#13302f]">Host</span>
            )}
            <div className={`absolute bottom-2 left-2 z-10 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full bg-black/45 py-1 pl-1 pr-2.5 font-medium backdrop-blur-md ${compact ? 'text-[11px]' : 'bottom-3 left-3 text-sm'}`}>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold">{initialsOf(currentUser.fullName)}</span>
              <span className="truncate">{currentUser.fullName} (You)</span>
              {isMuted ? <MicOff className="h-3.5 w-3.5 text-red-400" /> : <Mic className="h-3.5 w-3.5 text-emerald-300" />}
            </div>
          </div>

          {/* Remote participant tiles */}
          {participants.map((p, index) => (
            <div key={p.identity} className={tileClass}>
              {/* Always render video element so ref is populated before track arrives */}
              <video
                ref={(el) => onRemoteVideoMount(p.identity, el)}
                autoPlay
                playsInline
                className="absolute inset-0 h-full w-full object-contain"
              />

              {/* Avatar overlay when no video */}
              {!p.hasVideo && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-[radial-gradient(circle_at_center,rgba(46,115,112,0.35),#0f2524_70%)]">
                  <span className={`flex items-center justify-center rounded-full bg-gradient-to-br ${avatarBg[(index + 1) % avatarBg.length]} font-bold ring-4 ring-white/10 ${compact ? 'h-12 w-12 text-base' : 'h-20 w-20 text-2xl'}`}>
                    {initialsOf(p.name)}
                  </span>
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              {p.identity === meeting.creatorId && (
                <span className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#13302f]">Host</span>
              )}
              <div className={`absolute bottom-2 left-2 z-10 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full bg-black/45 py-1 pl-1 pr-2.5 font-medium backdrop-blur-md ${compact ? 'text-[11px]' : 'bottom-3 left-3 text-sm'}`}>
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold">{initialsOf(p.name)}</span>
                <span className="truncate">{p.name}</span>
                {p.isMuted ? <MicOff className="h-3.5 w-3.5 text-red-400" /> : <Mic className="h-3.5 w-3.5 text-emerald-300" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Control Bar */}
      <div className="relative z-10 flex items-center justify-center p-4 pb-5">
        <div className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-2 shadow-2xl shadow-black/40 backdrop-blur-xl sm:gap-3 sm:px-3">
          <button
            onClick={handleToggleMute}
            aria-pressed={isMuted}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className={`${ctrlBase} ${isMuted ? 'bg-red-500 text-white hover:bg-red-400' : 'bg-white/10 text-white hover:bg-white/20'}`}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <button
            onClick={handleToggleVideo}
            aria-pressed={isVideoOff}
            aria-label={isVideoOff ? 'Turn on camera' : 'Turn off camera'}
            className={`${ctrlBase} ${isVideoOff ? 'bg-red-500 text-white hover:bg-red-400' : 'bg-white/10 text-white hover:bg-white/20'}`}
            title={isVideoOff ? 'Turn on camera' : 'Turn off camera'}
          >
            {isVideoOff ? <VideoOff className="h-5 w-5" /> : <VideoIcon className="h-5 w-5" />}
          </button>

          <span className="mx-0.5 h-8 w-px bg-white/10" aria-hidden />

          <button
            onClick={handleEndMeeting}
            disabled={endingMeeting}
            className="flex h-12 items-center gap-2 whitespace-nowrap rounded-full bg-red-500 px-5 text-sm font-semibold text-white shadow-lg shadow-red-500/30 transition hover:bg-red-600 disabled:opacity-60 cursor-pointer sm:px-6"
          >
            <PhoneOff className="h-4 w-4" />
            <span>
              {endingMeeting
                ? (meeting.creatorId === currentUser.id ? 'Ending...' : 'Leaving...')
                : (meeting.creatorId === currentUser.id ? 'End Meeting' : 'Leave Meeting')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
