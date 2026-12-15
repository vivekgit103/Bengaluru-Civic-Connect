import { AlertTriangle, Clock, CheckCircle2 } from 'lucide-react';
import { getSlaBadgeInfo } from '../utils/formatters';

export default function SlaBadge({ complaint }) {
  const sla = getSlaBadgeInfo(complaint);

  if (sla.isResolved) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-900/30 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Closed
      </span>
    );
  }

  if (sla.isOverdue) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-900/40 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
        <AlertTriangle className="h-3.5 w-3.5" />
        {sla.text}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
      <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
      {sla.text}
    </span>
  );
}

