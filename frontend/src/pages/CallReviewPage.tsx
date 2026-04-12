import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  ArrowLeft,
  MessageSquare,
  ClipboardList,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Quote,
  LoaderCircle,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';

type Message = {
  role: 'user' | 'agent';
  text: string;
  timestamp: string;
};

type Transcript = {
  room_name: string;
  created_at: string;
  messages: Message[];
};

type StarDimension = {
  score: number;
  label: string;
  feedback: string;
  quote?: string;
};

type QuestionReview = {
  question: string;
  overall_score: number;
  summary: string;
  star: {
    situation: StarDimension;
    task: StarDimension;
    action: StarDimension;
    result: StarDimension;
  };
  strengths: string[];
  improvements: string[];
};

type Review = {
  questions: QuestionReview[];
};

const BACKEND_URL = ((import.meta.env.VITE_BACKEND_URL as string) ?? '').replace(/\/$/, '');

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
}

function scoreColor(score: number): string {
  if (score >= 8) return 'text-emerald-400';
  if (score >= 6) return 'text-amber-400';
  return 'text-red-400';
}

function scoreBg(score: number): string {
  if (score >= 8) return 'bg-emerald-500/10 border-emerald-500/20';
  if (score >= 6) return 'bg-amber-500/10 border-amber-500/20';
  return 'bg-red-500/10 border-red-500/20';
}

function ScoreBar({ score }: { score: number }) {
  const pct = (score / 10) * 100;
  const barColor = score >= 8 ? 'bg-emerald-400' : score >= 6 ? 'bg-amber-400' : 'bg-red-400';
  return (
    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
      <div className={`h-full rounded-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
    </div>
  );
}

const STAR_ICONS: Record<string, React.ReactNode> = {
  Situation: <span className="text-base">🔍</span>,
  Task: <span className="text-base">🎯</span>,
  Action: <span className="text-base">⚡</span>,
  Result: <span className="text-base">📊</span>,
};

function QuestionReviewCard({ qr, index }: { qr: QuestionReview; index: number }) {
  const dims = Object.values(qr.star) as StarDimension[];

  return (
    <div className="flex flex-col gap-4">
      {/* Question header */}
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
          Q{index + 1}
        </span>
        <p className="text-sm font-medium leading-snug">{qr.question}</p>
      </div>

      {/* Score + summary */}
      <div className="flex items-center gap-5 rounded-2xl border border-border bg-muted/30 px-6 py-5">
        <div className="flex flex-col items-center">
          <span className={`text-5xl font-bold tabular-nums leading-none ${scoreColor(qr.overall_score)}`}>
            {qr.overall_score.toFixed(1)}
          </span>
          <span className="mt-1 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
            / 10
          </span>
        </div>
        <div className="h-12 w-px bg-border" />
        <p className="text-sm leading-relaxed text-muted-foreground">{qr.summary}</p>
      </div>

      {/* STAR breakdown */}
      <div>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          STAR Breakdown
        </h3>
        <div className="flex flex-col gap-3">
          {dims.map((dim) => (
            <div key={dim.label} className={`rounded-2xl border px-4 py-4 ${scoreBg(dim.score)}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {STAR_ICONS[dim.label]}
                  <span className="text-sm font-semibold">{dim.label}</span>
                </div>
                <span className={`text-lg font-bold tabular-nums ${scoreColor(dim.score)}`}>
                  {dim.score}<span className="text-xs font-normal text-muted-foreground">/10</span>
                </span>
              </div>
              <ScoreBar score={dim.score} />
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{dim.feedback}</p>
              {dim.quote && (
                <div className="mt-3 flex gap-2 rounded-lg bg-background/40 px-3 py-2">
                  <Quote className="mt-0.5 size-3 shrink-0 text-muted-foreground/50" />
                  <p className="text-xs italic leading-relaxed text-muted-foreground/70">{dim.quote}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Strengths & Improvements */}
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-4">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-400" />
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-400">Strengths</h4>
          </div>
          <ul className="flex flex-col gap-2">
            {qr.strengths.map((s, i) => (
              <li key={i} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-emerald-400/60" />
                {s}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 px-4 py-4">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="size-4 text-amber-400" />
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-400">To Improve</h4>
          </div>
          <ul className="flex flex-col gap-2">
            {qr.improvements.map((s, i) => (
              <li key={i} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                <AlertCircle className="mt-0.5 size-3 shrink-0 text-amber-400/70" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ReviewPanel({ review }: { review: Review }) {
  return (
    <div className="flex flex-col gap-10">
      {review.questions.map((qr, i) => (
        <div key={i} className="flex flex-col gap-4">
          <QuestionReviewCard qr={qr} index={i} />
          {i < review.questions.length - 1 && (
            <div className="border-t border-border" />
          )}
        </div>
      ))}
    </div>
  );
}

function TranscriptPanel({ transcript }: { transcript: Transcript }) {
  if (transcript.messages.length === 0) {
    return (
      <p className="py-24 text-center text-sm text-muted-foreground">No messages recorded.</p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {transcript.messages.map((msg, i) => {
        const isUser = msg.role === 'user';
        return (
          <div key={i} className={`flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                isUser
                  ? 'rounded-br-sm bg-foreground text-background'
                  : 'rounded-bl-sm bg-muted/50 text-foreground'
              }`}
            >
              {msg.text}
            </div>
            <span className="px-1 text-[11px] text-muted-foreground/50">
              {formatTime(msg.timestamp)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

type Tab = 'review' | 'transcript';

function CallReviewPage() {
  const navigate = useNavigate();
  const { roomName } = useParams<{ roomName: string }>();
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('review');
  const [review, setReview] = useState<Review | null>(null);
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !roomName) return;

    const headers = { Authorization: `Bearer ${token}` };
    let attempts = 0;
    const MAX_ATTEMPTS = 30;
    const POLL_INTERVAL = 3000;
    let timerId: ReturnType<typeof setTimeout>;
    let cancelled = false;

    async function poll() {
      if (cancelled) return;
      attempts++;

      try {
        const [revRes, transRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/reviews/${roomName}`, { headers }),
          fetch(`${BACKEND_URL}/api/transcripts/${roomName}`, { headers }),
        ]);

        if (cancelled) return;

        if (revRes.status === 404 || transRes.status === 404) {
          if (attempts >= MAX_ATTEMPTS) {
            setError('Review is taking too long to generate. Please try again later.');
            return;
          }
          timerId = setTimeout(poll, POLL_INTERVAL);
          return;
        }

        if (!revRes.ok) throw new Error(`Review failed: ${revRes.status}`);
        if (!transRes.ok) throw new Error(`Transcript failed: ${transRes.status}`);

        const [rev, trans] = await Promise.all([
          revRes.json() as Promise<Review>,
          transRes.json() as Promise<Transcript>,
        ]);

        if (!cancelled) {
          setReview(rev);
          setTranscript(trans);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load review');
        }
      }
    }

    void poll();

    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [token, roomName]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
        <div className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-red-500/30 bg-red-500/10 px-6 py-8 text-center">
          <p className="text-sm text-red-400">{error}</p>
          <Button variant="outline" onClick={() => navigate('/dashboard')}>Go back</Button>
        </div>
      </main>
    );
  }

  if (!review || !transcript) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
        <div className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-border bg-card/80 px-6 py-8 text-center shadow-xl backdrop-blur">
          <LoaderCircle className="size-8 animate-spin text-primary" />
          <h1 className="text-xl font-semibold text-card-foreground">Generating review</h1>
          <p className="text-sm text-muted-foreground">Analysing your interview transcript…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-6 py-10">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-8 flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={() => navigate('/dashboard')}
            aria-label="Go back"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Review</p>
            <h1 className="mt-0.5 text-xl font-semibold tracking-tight">{transcript.room_name}</h1>
          </div>
          <p className="ml-auto text-sm text-muted-foreground">{formatDate(transcript.created_at)}</p>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-1 rounded-xl border border-border bg-muted/30 p-1">
          <button
            onClick={() => setActiveTab('review')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'review'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ClipboardList className="size-4" />
            Review
          </button>
          <button
            onClick={() => setActiveTab('transcript')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'transcript'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <MessageSquare className="size-4" />
            Transcript
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
              {transcript.messages.length}
            </span>
          </button>
        </div>

        {activeTab === 'review' && <ReviewPanel review={review} />}
        {activeTab === 'transcript' && <TranscriptPanel transcript={transcript} />}
      </div>
    </main>
  );
}

export { CallReviewPage };
