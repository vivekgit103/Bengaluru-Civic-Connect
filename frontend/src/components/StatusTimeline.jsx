import { CheckCircle2, Clock, AlertTriangle, PlayCircle } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

const ICON_MAP = {
  Pending: { icon: Clock, color: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700' },
  'In Progress': {
    icon: PlayCircle,
    color: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700',
  },
  Resolved: {
    icon: CheckCircle2,
    color: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700',
  },
  Escalated: {
    icon: AlertTriangle,
    color: 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700',
  },
};

export default function StatusTimeline({ history = [] }) {
  if (!history.length) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">No status history recorded yet.</p>;
  }

  return (
    <ol className="relative space-y-6 border-l-2 border-slate-200 dark:border-slate-800 pl-6">
      {history.map((entry, idx) => {
        const meta = ICON_MAP[entry.status] || ICON_MAP.Pending;
        const Icon = meta.icon;
        return (
          <li key={`${entry.timestamp}-${idx}`} className="relative">
            <span
              className={`absolute -left-[35px] flex h-7 w-7 items-center justify-center rounded-full border ${meta.color}`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {entry.status}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {formatDateTime(entry.timestamp)}
                </span>
              </div>
              {entry.remark && (
                <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">{entry.remark}</p>
              )}
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Updated by:{' '}
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {entry.changedBy?.name
                    ? `${entry.changedBy.name} (${entry.changedBy.role})`
                    : 'Automated SLA System'}
                </span>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

