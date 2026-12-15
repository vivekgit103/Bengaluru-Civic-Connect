import { Link } from 'react-router-dom';
import { MapPin, ThumbsUp, Building2, Star } from 'lucide-react';
import StatusBadge from './StatusBadge';
import SlaBadge from './SlaBadge';
import { formatShortDate, resolveImageUrl } from '../utils/formatters';

export default function ComplaintCard({ complaint }) {
  const imageSrc = resolveImageUrl(complaint.photoUrl);

  return (
    <Link
      to={`/complaints/${complaint._id}`}
      className="group flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm transition hover:border-civic-500/50 hover:shadow-md"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-civic-50 dark:bg-civic-900/30 px-2.5 py-1 text-xs font-semibold text-civic-700 dark:text-civic-300">
            {complaint.category}
          </span>
          <div className="flex items-center gap-2">
            <StatusBadge status={complaint.status} />
            <SlaBadge complaint={complaint} />
          </div>
        </div>

        <div className="mt-3 flex gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-civic-700 dark:group-hover:text-civic-300">
              {complaint.title}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
              {complaint.description}
            </p>
          </div>
          {imageSrc && (
            <img
              src={imageSrc}
              alt={complaint.title}
              className="h-16 w-20 shrink-0 rounded-lg border border-slate-200 dark:border-slate-800 object-cover"
            />
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {complaint.area}
          </span>
          <span className="inline-flex items-center gap-1">
            <Building2 className="h-3.5 w-3.5 text-slate-400" />
            {complaint.department}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {complaint.feedback?.rating && (
            <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              {complaint.feedback.rating}/5
            </span>
          )}
          <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
            <ThumbsUp className="h-3.5 w-3.5 text-civic-600 dark:text-civic-400" />
            {complaint.supportCount || 0}
          </span>
          <span>{formatShortDate(complaint.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}

