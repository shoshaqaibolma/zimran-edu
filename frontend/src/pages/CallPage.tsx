import { ArrowLeft, LoaderCircle, Mic, MicOff, PhoneOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  RoomAudioRenderer,
  SessionProvider,
  StartAudio,
  useAgent,
  useLocalParticipant,
  useSession,
  useSessionMessages,
  useTrackVolume,
} from '@livekit/components-react';
import { TokenSource } from 'livekit-client';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';

type TokenResponse = {
  participant_token: string;
  room_name: string;
  server_url: string;
};

function AIAvatar({ isConnected, isLoading, volume }: { isConnected: boolean; isLoading: boolean; volume: number }) {
  const normalizedVolume = Number.isFinite(volume) ? Math.max(0, Math.min(volume, 1)) : 0;
  const pulse = isConnected ? Math.min(1, Math.pow(normalizedVolume * 2.6, 0.7)) : 0;
  const leftBubbleScale = 1 + pulse * 0.3;
  const rightBubbleScale = 1 + pulse * 0.45;
  const bottomBubbleScale = 1 + pulse * 0.5;
  const leftBubbleShiftY = -100 * pulse;
  const rightBubbleShiftX = 5 * pulse;
  const bottomBubbleShiftY = -8 * pulse;
  const glowOpacity = 0.35 + pulse * 0.55;
  const glowScale = 1 + pulse * 0.2;

  return (
    <div className="relative isolate">
      <div
        className={`absolute inset-[-12px] -z-10 rounded-full blur-xs ${
          isConnected
            ? 'bg-[radial-gradient(circle,_rgba(34,197,94,0.28)_0%,_rgba(56,189,248,0.18)_44%,_rgba(255,255,255,0)_74%)]'
            : 'bg-[radial-gradient(circle,_rgba(56,189,248,0.22)_0%,_rgba(236,72,153,0.18)_46%,_rgba(255,255,255,0)_74%)]'
        }`}
        style={{ opacity: glowOpacity, transform: `scale(${glowScale})` }}
      />
      <div
        className="relative size-[112px] overflow-hidden rounded-full bg-white shadow-[0_20px_50px_rgba(15,23,42,0.14)] transition-[filter] duration-150 ease-out"
        style={{ filter: `saturate(${1 + pulse * 1.2}) brightness(${1 + pulse * 0.12})` }}
      >
        <div
          className="absolute -left-[10%] top-0 h-[172px] w-[172px] rounded-full bg-[radial-gradient(circle,_rgba(255,38,156,1)_0%,_rgba(255,38,156,0)_72%)] transition-transform duration-150 ease-out"
          style={{ transform: `translateY(${leftBubbleShiftY}px) scale(${leftBubbleScale})` }}
        />
        <div
          className="absolute right-[-18%] top-[-8%] h-[78px] w-[92px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(36,215,255,1)_0%,_rgba(36,215,255,0)_74%)] transition-transform duration-150 ease-out"
          style={{ transform: `translateX(${rightBubbleShiftX}px) scale(${rightBubbleScale})` }}
        />
        <div
          className="absolute bottom-[-24%] left-1/2 h-[88px] w-[96px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(255,181,226,0.98)_0%,_rgba(255,181,226,0)_76%)] transition-transform duration-150 ease-out"
          style={{ transform: `translateX(-50%) translateY(${bottomBubbleShiftY}px) scale(${bottomBubbleScale})` }}
        />
        {isLoading && (
          <div className="absolute inset-0 bg-white/60 transition-opacity duration-300" />
        )}
      </div>
    </div>
  );
}

// Settings chosen in the "Start new call" dialog on the dashboard.
type CallSettings = {
  customPrompt?: string;
  questionCount?: number;
  errorReview?: boolean;
  reviewCall?: { room_id: string } | null;
};

async function fetchToken(token: string, settings: CallSettings, signal: AbortSignal): Promise<TokenResponse> {
  const backendUrl = ((import.meta.env.VITE_BACKEND_URL as string) ?? '').replace(/\/$/, '');
  const response = await fetch(`${backendUrl}/api/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      participant_name: 'Student',
      custom_prompt: settings.customPrompt || null,
      question_count: settings.questionCount ?? null,
      retry_room_name: settings.errorReview && settings.reviewCall ? settings.reviewCall.room_id : null,
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Token request failed with status ${response.status}`);
  }

  return response.json() as Promise<TokenResponse>;
}

const BACKEND_URL = ((import.meta.env.VITE_BACKEND_URL as string) ?? '').replace(/\/$/, '');

type TranscriptEntry = { role: 'user' | 'assistant'; text: string; timestamp: string };

async function endCall(roomName: string, token: string, transcript: TranscriptEntry[]) {
  await fetch(`${BACKEND_URL}/api/calls/${roomName}/end`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript }),
  });
}

function ActiveCall({ credentials, token }: { credentials: TokenResponse; token: string }) {
  const navigate = useNavigate();
  const [tokenSource] = useState(() =>
    TokenSource.literal({
      serverUrl: credentials.server_url,
      participantToken: credentials.participant_token,
    }),
  );
  const [error, setError] = useState<string | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const session = useSession(tokenSource);
  const { end, start } = session;
  const { microphoneTrack: audioTrack, state } = useAgent(session);
  const volume = useTrackVolume(audioTrack);
  const { isMicrophoneEnabled, localParticipant } = useLocalParticipant({ room: session.room });
  const { messages } = useSessionMessages(session);

  // Keep the latest transcript in a ref so it is still available after the session ends.
  const transcriptRef = useRef<TranscriptEntry[]>([]);
  useEffect(() => {
    transcriptRef.current = messages.flatMap((m): TranscriptEntry[] => {
      if (m.type !== 'userTranscript' && m.type !== 'agentTranscript') return [];
      const text = m.message.trim();
      if (!text) return [];
      return [{
        role: m.type === 'userTranscript' ? 'user' : 'assistant',
        text,
        timestamp: new Date(m.timestamp).toISOString(),
      }];
    });
  }, [messages]);

  useEffect(() => {
    let isCancelled = false;

    start().catch(err => {
      if (!isCancelled) {
        setError(err instanceof Error ? err.message : 'Failed to start the call');
      }
    });

    return () => {
      isCancelled = true;
      end().catch(() => undefined);
    };
  }, [end, start]);

  useEffect(() => {
    console.log('Agent audio', { state, volume });
  }, [state, volume]);

  const isAgentActive = state != null && state !== 'connecting' && state !== 'pre-connect-buffering' && state !== 'initializing';

  useEffect(() => {
    if (!isAgentActive) return;
    setElapsed(0);
    const id = setInterval(() => setElapsed(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [isAgentActive]);

  async function handleMicrophoneToggle() {
    try {
      setError(null);
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change microphone state');
    }
  }

  async function handleLeave() {
    try {
      setIsLeaving(true);
      const transcript = transcriptRef.current;
      await end();
      await endCall(credentials.room_name, token, transcript);
      navigate(`/review/${credentials.room_name}`);
    } catch (err) {
      setIsLeaving(false);
      setError(err instanceof Error ? err.message : 'Unable to leave the call');
    }
  }

  return (
    <SessionProvider session={session}>
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 py-10">
        <RoomAudioRenderer />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute left-4 top-4 rounded-full"
          aria-label="Back to dashboard"
          disabled={isLeaving}
          onClick={async () => {
            try {
              setIsLeaving(true);
              const transcript = transcriptRef.current;
              await end();
              await endCall(credentials.room_name, token, transcript);
            } catch {
              // best-effort
            }
            navigate('/dashboard');
          }}
        >
          <ArrowLeft className="size-5" />
        </Button>

        <div className="absolute inset-x-0 top-8 flex flex-col items-center gap-2 px-6">
          <p className="text-center text-sm font-semibold uppercase tracking-[0.24em] text-muted-foreground">
            {
              {
                null: 'Connecting',
                connecting: 'Connecting',
                initializing: 'Initializing',
                idle: 'Ready',
                'pre-connect-buffering': 'Preparing',
                listening: 'Listening',
                thinking: 'Thinking',
                speaking: 'Speaking',
                disconnected: 'Disconnected',
                failed: 'Failed',
              }[state ?? 'null'] ?? state
            }
          </p>
          {isAgentActive && (
            <p className="text-center text-xs tabular-nums text-muted-foreground/60">
              {String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center gap-6">
          <AIAvatar
            isConnected={session.isConnected}
            isLoading={state == null || state === 'connecting' || state === 'pre-connect-buffering'}
            volume={volume}
          />

          {(state == null || state === 'connecting' || state === 'pre-connect-buffering') && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              <span>Connecting to agent…</span>
            </div>
          )}

          <StartAudio
            label="Enable audio"
            className="rounded-full border border-border bg-background/90 px-4 py-2 text-sm font-medium text-foreground shadow-lg backdrop-blur"
          />

          {error ? (
            <div className="max-w-sm rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-200">
              {error}
            </div>
          ) : null}
        </div>

        <div className="absolute inset-x-0 bottom-8 flex justify-center px-6">
          <div className="flex items-center gap-3 rounded-full border border-border bg-background/90 p-2 shadow-lg backdrop-blur">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="rounded-full"
              aria-label={isMicrophoneEnabled ? 'Mute microphone' : 'Unmute microphone'}
              onClick={handleMicrophoneToggle}
            >
              {isMicrophoneEnabled ? <Mic className="size-5" /> : <MicOff className="size-5" />}
            </Button>
            <Button
              type="button"
              size="icon"
              className="rounded-full bg-red-500 text-white hover:bg-red-600"
              aria-label="Leave call"
              onClick={handleLeave}
              disabled={isLeaving}
            >
              {isLeaving ? <LoaderCircle className="size-5 animate-spin" /> : <PhoneOff className="size-5" />}
            </Button>
          </div>
        </div>
      </main>
    </SessionProvider>
  );
}

function CallPage() {
  const { token } = useAuth();
  const location = useLocation();
  const [settings] = useState<CallSettings>(() => (location.state as CallSettings | null) ?? {});
  const [credentials, setCredentials] = useState<TokenResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();

    fetchToken(token, settings, controller.signal)
      .then(setCredentials)
      .catch(err => {
        if (controller.signal.aborted) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Failed to fetch LiveKit credentials');
      });

    return () => {
      controller.abort();
    };
  }, []);

  if (credentials && token) {
    return <ActiveCall credentials={credentials} token={token} />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-border bg-card/80 px-6 py-8 text-center shadow-xl backdrop-blur">
        <LoaderCircle className="size-8 animate-spin text-primary" />
        <h1 className="text-xl font-semibold text-card-foreground">Starting call</h1>
        <p className="text-sm text-muted-foreground">
          {error ?? 'Requesting a room token from the backend and connecting your microphone.'}
        </p>
      </div>
    </main>
  );
}

export { CallPage };
