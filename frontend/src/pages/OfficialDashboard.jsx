import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Building2, Search, CheckCircle2, ExternalLink } from 'lucide-react';
import { getComplaints, updateComplaintStatus } from '../api/complaintApi';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { COMPLAINT_STATUSES, CATEGORIES } from '../utils/constants';
import { formatShortDate } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import SlaBadge from '../components/SlaBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function OfficialDashboard() {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();

  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    category: '',
    overdue: '',
    page: 1,
  });

  // Modal state for updating status
  const [activeComplaint, setActiveComplaint] = useState(null);
  const [nextStatus, setNextStatus] = useState('In Progress');
  const [remark, setRemark] = useState('');
  const [saving, setSaving] = useState(false);

  const loadQueue = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getComplaints({ ...filters, limit: 10 });
      setComplaints(data.complaints || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load department queue');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const openUpdateModal = (complaint) => {
    setActiveComplaint(complaint);
    setNextStatus(complaint.status);
    setRemark('');
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!activeComplaint) return;
    try {
      setSaving(true);
      await updateComplaintStatus(activeComplaint._id, {
        status: nextStatus,
        remark: remark.trim(),
      });
      toast.success(`Updated to ${nextStatus}`);
      setActiveComplaint(null);
      await Promise.all([loadQueue(), refreshNotifications()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-civic-200 dark:border-civic-800 bg-gradient-to-r from-civic-900 to-civic-700 p-6 text-white shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <Building2 className="h-3.5 w-3.5" />
            {user?.department || 'Department'} Portal
          </span>
          <h1 className="mt-2 text-2xl font-bold">
            Department Complaint Queue
          </h1>
          <p className="mt-1 text-sm text-civic-100">
            Showing civic complaints routed to{' '}
            <strong>{user?.department}</strong> ({pagination.total} total).
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, area, address..."
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 py-2 pl-9 pr-3 text-sm focus:border-civic-500 focus:outline-none"
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))
          }
          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={filters.category}
          onChange={(e) =>
            setFilters((p) => ({ ...p, category: e.target.value, page: 1 }))
          }
          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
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
                page: 1,
              }))
            }
          />
          Overdue Only
        </label>
      </div>

      {/* Queue List */}
      <div className="mt-6">
        {loading ? (
          <LoadingSpinner label="Loading department complaints..." />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No complaints in your department queue"
            description="All routed grievances matching your filters have been handled."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-950 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Complaint</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">SLA</th>
                    <th className="px-4 py-3">Upvotes</th>
                    <th className="px-4 py-3">Filed</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {complaints.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/complaints/${c._id}`}
                          className="font-semibold text-slate-900 dark:text-slate-100 hover:text-civic-700 dark:hover:text-civic-300"
                        >
                          {c.title}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {c.category} · By {c.createdBy?.name || 'Citizen'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">{c.area}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <SlaBadge complaint={c} />
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                        {c.supportCount || 0}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatShortDate(c.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openUpdateModal(c)}
                            className="inline-flex items-center gap-1 rounded-lg bg-civic-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-civic-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Update
                          </button>
                          <Link
                            to={`/complaints/${c._id}`}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="View Details"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-sm font-medium disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-slate-600 dark:text-slate-400">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-sm font-medium disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* Status Update Modal */}
      {activeComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleSaveStatus}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Update Complaint Status
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {activeComplaint.title} ({activeComplaint.area})
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Status
                </label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Resolution / Progress Remark
                </label>
                <textarea
                  rows={3}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Describe field work done or next action..."
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveComplaint(null)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-civic-600 px-5 py-2 text-sm font-semibold text-white hover:bg-civic-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Update Status'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

