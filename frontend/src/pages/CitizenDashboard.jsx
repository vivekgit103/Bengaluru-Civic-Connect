import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PlusCircle, Search, Filter } from 'lucide-react';
import { getComplaints } from '../api/complaintApi';
import { CATEGORIES, COMPLAINT_STATUSES, BENGALURU_AREAS } from '../utils/constants';
import ComplaintCard from '../components/ComplaintCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function CitizenDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    category: '',
    status: '',
    area: '',
    startDate: '',
    endDate: '',
    page: 1,
  });

  const loadComplaints = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getComplaints({
        ...filters,
        mine: 'true',
        limit: 8,
      });
      setComplaints(data.complaints || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load complaints');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      category: '',
      status: '',
      area: '',
      startDate: '',
      endDate: '',
      page: 1,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">My Complaints</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track status timelines, SLA countdowns, and submit feedback once resolved.
          </p>
        </div>
        <Link
          to="/submit"
          className="inline-flex items-center gap-2 rounded-xl bg-civic-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-700"
        >
          <PlusCircle className="h-4 w-4" />
          Report New Issue
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, address, area..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 py-2 pl-9 pr-3 text-sm focus:border-civic-500 focus:outline-none"
            />
          </div>

          <select
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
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
            onChange={(e) => updateFilter('status', e.target.value)}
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
            onChange={(e) => updateFilter('area', e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm focus:border-civic-500 focus:outline-none"
          >
            <option value="">All Bengaluru Areas</option>
            {BENGALURU_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60"
          >
            <Filter className="h-4 w-4" />
            Reset
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-600 dark:text-slate-400">
          <span className="font-medium">Date Range:</span>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => updateFilter('startDate', e.target.value)}
            className="rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1"
          />
          <span>to</span>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => updateFilter('endDate', e.target.value)}
            className="rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1"
          />
          <span className="ml-auto font-medium text-slate-700 dark:text-slate-300">
            Total: {pagination.total} complaint(s)
          </span>
        </div>
      </div>

      {/* Results */}
      <div className="mt-6">
        {loading ? (
          <LoadingSpinner label="Loading your complaints..." />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No complaints match your criteria"
            description="Submit a new civic grievance or clear your active filters."
            action={
              <Link
                to="/submit"
                className="inline-flex items-center gap-2 rounded-lg bg-civic-600 px-4 py-2 text-sm font-semibold text-white hover:bg-civic-700"
              >
                <PlusCircle className="h-4 w-4" />
                Submit First Complaint
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {complaints.map((c) => (
              <ComplaintCard key={c._id} complaint={c} />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() =>
              setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
            }
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-slate-600 dark:text-slate-400">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() =>
              setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
            }
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

