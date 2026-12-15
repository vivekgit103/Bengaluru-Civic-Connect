import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Filter, RefreshCw } from 'lucide-react';
import { getMapComplaints } from '../api/complaintApi';
import {
  CATEGORIES,
  COMPLAINT_STATUSES,
  BENGALURU_AREAS,
  STATUS_PIN_COLORS,
} from '../utils/constants';
import ComplaintsMap from '../components/ComplaintsMap';
import LoadingSpinner from '../components/LoadingSpinner';

export default function MapView() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    area: '',
    overdue: '',
  });

  const loadPins = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getMapComplaints(filters);
      setComplaints(data.complaints || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load map complaints');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadPins();
  }, [loadPins]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Bengaluru Live Civic Map
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Click any color-coded pin to inspect the issue and jump to its
            timeline. Showing <strong>{complaints.length}</strong> complaints.
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 shadow-sm">
          {Object.entries(STATUS_PIN_COLORS).map(([label, color]) => (
            <span key={label} className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: color }}
              />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <Filter className="h-4 w-4 text-slate-400" />
        <select
          value={filters.category}
          onChange={(e) =>
            setFilters((p) => ({ ...p, category: e.target.value }))
          }
          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm focus:border-civic-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((p) => ({ ...p, status: e.target.value }))
          }
          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm focus:border-civic-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={filters.area}
          onChange={(e) => setFilters((p) => ({ ...p, area: e.target.value }))}
          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm focus:border-civic-500 focus:outline-none"
        >
          <option value="">All Areas</option>
          {BENGALURU_AREAS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={filters.overdue === 'true'}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                overdue: e.target.checked ? 'true' : '',
              }))
            }
            className="rounded text-civic-600 dark:text-civic-400"
          />
          Overdue Only
        </label>

        <button
          type="button"
          onClick={() =>
            setFilters({ category: '', status: '', area: '', overdue: '' })
          }
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reset Filters
        </button>
      </div>

      <div className="mt-5">
        {loading ? (
          <LoadingSpinner label="Loading city map pins..." />
        ) : (
          <ComplaintsMap complaints={complaints} heightClass="h-[580px]" />
        )}
      </div>
    </div>
  );
}

