import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { AppHeader } from '@/components/AppHeader';
import { PreviousCallCard, type PreviousCall } from '@/components/PreviousCallCard';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { useAuth } from '@/lib/auth';

const BACKEND_URL = ((import.meta.env.VITE_BACKEND_URL as string) ?? '').replace(/\/$/, '');

function DashboardPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [calls, setCalls] = useState<PreviousCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [errorReview, setErrorReview] = useState(false);
  const [selectedReviewCallId, setSelectedReviewCallId] = useState('');
  const [questionCount, setQuestionCount] = useState(5);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();

    setLoading(true);
    fetch(`${BACKEND_URL}/api/calls`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(res => {
        if (!res.ok) throw new Error(`Failed to fetch calls (${res.status})`);
        return res.json() as Promise<PreviousCall[]>;
      })
      .then(setCalls)
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load calls');
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [token]);

  const selectedReviewCall = calls.find(call => call.id === selectedReviewCallId) ?? null;

  function handleStartCall() {
    navigate('/call', {
      state: {
        customPrompt: customPrompt.trim(),
        errorReview,
        questionCount,
        reviewCall: errorReview ? selectedReviewCall : null,
      },
    });
    setIsDialogOpen(false);
  }

  return (
    <main className="relative min-h-screen bg-background px-6 py-10">
      <AppHeader />
      <div className="mx-auto flex flex-col">
        <div className="mb-8 pt-20 flex justify-between items-center">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">Dashboard</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Previous calls</h1>
          </div>

          <Button
            type="button"
            onClick={() => setIsDialogOpen(true)}
            className="group w-[200px] self-center  relative  h-12 overflow-hidden rounded-full bg-white px-6 text-sm font-semibold text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.14)] transition-transform hover:-translate-y-0.5 hover:bg-white"
          >
            <>
              <span className="absolute -left-[0%] top-[-85%] h-48 w-40 rounded-full bg-[radial-gradient(circle,_rgba(255,38,156,1)_0%,_rgba(255,38,156,0)_72%)] opacity-80 transition-opacity group-hover:opacity-100" />
              <span className="absolute right-[-12%] top-[-35%] h-20 w-24 rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(36,215,255,1)_0%,_rgba(36,215,255,0)_74%)] opacity-90 transition-opacity group-hover:opacity-100" />
              <span className="absolute -left-[20%] top-[-35%] h-16 w-16 rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(36,215,255,1)_0%,_rgba(36,215,255,0)_74%)] opacity-90 transition-opacity group-hover:opacity-100" />

             <span className="relative z-10">Start new Call</span>
            </>
          </Button>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="gap-5 sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Start new call</DialogTitle>
              <DialogDescription>Set an optional prompt before joining the next session.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <label className="block space-y-2">
                <span className="text-sm  font-medium text-foreground">Custom Prompt (Optional)</span>
                <textarea
                  value={customPrompt}
                  onChange={event => setCustomPrompt(event.target.value)}
                  placeholder="Describe what the assistant should focus on"
                  rows={5}
                  className="flex min-h-32 w-full mt-2 resize-y rounded-lg border border-border bg-background px-3 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-foreground/30 focus:ring-2 focus:ring-foreground/10"
                />
              </label>

              <div className="space-y-3 rounded-lg border border-border bg-muted/20 px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-foreground">Number of questions</span>
                  <span className="rounded-full bg-background px-2.5 py-1 text-xs font-semibold text-foreground">
                    {questionCount}
                  </span>
                </div>
                <Slider
                  min={1}
                  max={10}
                  step={1}
                  value={[questionCount]}
                  onValueChange={value => setQuestionCount(value[0] ?? 1)}
                  aria-label="Number of questions"
                />
                <div className="grid grid-cols-10 text-center text-xs text-muted-foreground">
                  {Array.from({ length: 10 }, (_, index) => (
                    <span key={index + 1}>{index + 1}</span>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-3 py-3 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={errorReview}
                  onChange={event => {
                    const checked = event.target.checked;
                    setErrorReview(checked);
                    if (!checked) {
                      setSelectedReviewCallId('');
                    }
                  }}
                  className="size-4 rounded border-border text-foreground focus:ring-2 focus:ring-foreground/10"
                />
                <span>Error Review</span>
              </label>

              {errorReview && (
                <div className="mt-2">
                  <Select value={selectedReviewCallId} onValueChange={setSelectedReviewCallId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a previous call" />
                    </SelectTrigger>
                    <SelectContent>
                      {calls.map(call => (
                        <SelectItem key={call.id} value={call.id}>
                          {call.room_id} — {call.status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <DialogFooter showCloseButton>
              <Button type="button" onClick={handleStartCall} disabled={errorReview && !selectedReviewCall}>
                Start call
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div>
          {loading && (
            <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
              <LoaderCircle className="size-5 animate-spin" />
              <span className="text-sm">Loading calls…</span>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-400">
              {error}
            </div>
          )}

          {!loading && !error && calls.length === 0 && (
            <p className="py-16 text-center text-sm text-muted-foreground">
              No previous calls yet. Start your first call!
            </p>
          )}

          {!loading && !error && calls.map((call, index) => (
            <PreviousCallCard key={call.id} call={call} isFirst={index === 0} />
          ))}
        </div>
      </div>
    </main>
  );
}

export { DashboardPage };
