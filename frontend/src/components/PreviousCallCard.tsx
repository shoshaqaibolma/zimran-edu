import { useNavigate } from 'react-router';

type PreviousCall = {
  id: string;
  room_id: string;
  status: string;
  score: number | null;
  created_at: string | null;
  ended_at: string | null;
};

type PreviousCallCardProps = {
  call: PreviousCall;
  isFirst?: boolean;
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isToday) return `Today, ${time}`;
  if (isYesterday) return `Yesterday, ${time}`;
  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`;
}

function formatDuration(start: string, end: string): string {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes} min`;
}

function statusLabel(status: string): { text: string; className: string } {
  switch (status) {
    case 'reviewed':
      return { text: 'Reviewed', className: 'bg-green-500/10 text-green-500' };
    case 'completed':
      return { text: 'Completed', className: 'bg-yellow-500/10 text-yellow-500' };
    case 'active':
      return { text: 'Active', className: 'bg-blue-500/10 text-blue-500' };
    default:
      return { text: status, className: 'bg-muted text-muted-foreground' };
  }
}

function PreviousCallCard({ call, isFirst = false }: PreviousCallCardProps) {
  const navigate = useNavigate();
  const { text, className } = statusLabel(call.status);

  function handleClick() {
    if (call.status === 'completed' || call.status === 'reviewed') {
      navigate(`/review/${call.room_id}`);
    }
  }

  return (
    <article
      onClick={handleClick}
      className={`border-b cursor-pointer border-l border-r border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-muted/20 hover:shadow-lg ${
        isFirst ? 'border-t' : ''
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-card-foreground">{call.room_id}</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}>{text}</span>
          {call.score != null && (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              Score: {call.score}
            </span>
          )}
        </div>

        <div className="text-sm text-muted-foreground sm:text-right">
          {call.created_at && <p>{formatDate(call.created_at)}</p>}
          {call.created_at && call.ended_at && (
            <p className="mt-1 font-medium text-foreground">{formatDuration(call.created_at, call.ended_at)}</p>
          )}
        </div>
      </div>
    </article>
  );
}

export { PreviousCallCard };
export type { PreviousCall };
