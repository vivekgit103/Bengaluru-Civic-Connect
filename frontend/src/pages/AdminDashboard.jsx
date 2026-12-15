import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import {
  getAdminStats,
  getOverdueComplaints,
  assignComplaint,
  triggerSlaCheck,
} from '../api/adminApi';
import { getComplaints, getMapComplaints } from '../api/complaintApi';
import {
  getUsers,
  getOfficials,
  createUser,
  updateUser,
  deleteUser,
} from '../api/userApi';
import { useNotifications } from '../context/NotificationContext';
import {
  CATEGORIES,
  COMPLAINT_STATUSES,
  DEPARTMENTS,
} from '../utils/constants';
import { formatShortDate } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import SlaBadge from '../components/SlaBadge';
import ComplaintsMap from '../components/ComplaintsMap';
import HeatmapLayer from '../components/HeatmapLayer';
import LoadingSpinner from '../components/LoadingSpinner';
import PasswordInput from '../components/PasswordInput';

const PIE_COLORS = {
  Pending: '#f59e0b',
  'In Progress': '#2563eb',
  Resolved: '#16a34a',
};

function ChartEmptyState({ message = 'Charts will populate as complaints are submitted.' }) {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-6 text-center dark:border-slate-800">
      <BarChart3 className="h-8 w-8 text-slate-300 dark:text-slate-600" />
      <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
        No complaint data yet
      </p>
      <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
        {message}
      </p>
    </div>
  );
}

export default function AdminDashboard() {
  const { refreshNotifications } = useNotifications();
  const [activeTab, setActiveTab] = useState('analytics');

  const [statsData, setStatsData] = useState(null);
  const [heatmapCategory, setHeatmapCategory] = useState('');
  const [mapMode, setMapMode] = useState('heatmap'); // 'heatmap' | 'pins'
  const [mapPins, setMapPins] = useState([]);

  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [complaintFilters, setComplaintFilters] = useState({
    search: '',
    category: '',
    status: '',
    department: '',
    page: 1,
  });

  const [overdueList, setOverdueList] = useState([]);
  const [officials, setOfficials] = useState([]);
  const [users, setUsers] = useState([]);
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Assignment modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignForm, setAssignForm] = useState({
    assignedTo: '',
    department: '',
    remark: '',
  });
  const [assignSaving, setAssignSaving] = useState(false);

  // New user modal
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'official',
    department: DEPARTMENTS[0],
    phone: '',
  });
  const [userSaving, setUserSaving] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, pinsRes, overdueRes, officialsRes, usersRes] =
        await Promise.all([
          getAdminStats({ category: heatmapCategory }),
          getMapComplaints({ category: heatmapCategory }),
          getOverdueComplaints(),
          getOfficials(),
          getUsers({ role: userRoleFilter }),
        ]);

      setStatsData(statsRes);
      setMapPins(pinsRes.complaints || []);
      setOverdueList(overdueRes.complaints || []);
      setOfficials(officialsRes.officials || []);
      setUsers(usersRes.users || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load admin metrics');
    } finally {
      setLoading(false);
    }
  }, [heatmapCategory, userRoleFilter]);

  const loadComplaints = useCallback(async () => {
    try {
      const res = await getComplaints({ ...complaintFilters, limit: 10 });
      setComplaints(res.complaints || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load complaints');
    }
  }, [complaintFilters]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleRunSlaCheck = async () => {
    try {
      const res = await triggerSlaCheck();
      toast.success(res.message);
      await Promise.all([loadOverview(), loadComplaints(), refreshNotifications()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'SLA check failed');
    }
  };

  const openAssignModal = (complaint) => {
    setAssignTarget(complaint);
    setAssignForm({
      assignedTo: complaint.assignedTo?._id || '',
      department: complaint.department || DEPARTMENTS[0],
      remark: '',
    });
  };

  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    try {
      setAssignSaving(true);
      await assignComplaint(assignTarget._id, assignForm);
      toast.success('Complaint assignment updated');
      setAssignTarget(null);
      await Promise.all([loadOverview(), loadComplaints(), refreshNotifications()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed');
    } finally {
      setAssignSaving(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      setUserSaving(true);
      await createUser(newUserForm);
      toast.success('User account created');
      setShowCreateUser(false);
      setNewUserForm({
        name: '',
        email: '',
        password: '',
        role: 'official',
        department: DEPARTMENTS[0],
        phone: '',
      });
      await loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    } finally {
      setUserSaving(false);
    }
  };

  const handleToggleActive = async (u) => {
    try {
      await updateUser(u._id, { isActive: !u.isActive });
      toast.success(`${u.name} ${!u.isActive ? 'activated' : 'deactivated'}`);
      await loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Delete user "${u.name}" (${u.email})?`)) return;
    try {
      await deleteUser(u._id);
      toast.success('User deleted');
      await loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    }
  };

  if (loading && !statsData) {
    return <LoadingSpinner label="Loading Admin Command Center..." />;
  }

  const stats = statsData?.stats || {
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    overdue: 0,
    avgRating: 0,
  };
  const charts = statsData?.charts || {
    byCategory: [],
    byStatus: [],
    trendOverTime: [],
  };
  const heatmapPoints = statsData?.heatmapPoints || [];

  const statCards = [
    { label: 'Total Complaints', value: stats.total, icon: Layers, tone: 'bg-slate-900 dark:bg-slate-800 text-white border-slate-900 dark:border-slate-700' },
    { label: 'Pending', value: stats.pending, icon: Clock, tone: 'bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800' },
    { label: 'In Progress', value: stats.inProgress, icon: RefreshCw, tone: 'bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800' },
    { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, tone: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800' },
    { label: 'SLA Overdue', value: stats.overdue, icon: AlertTriangle, tone: 'bg-rose-50 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800' },
    { label: 'Avg Rating', value: `${stats.avgRating || '—'} / 5`, icon: Star, tone: 'bg-purple-50 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200 border-purple-200 dark:border-purple-800' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            BBMP Admin Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Citywide analytics, SLA escalations, spatial heatmaps, assignments &amp; user governance.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunSlaCheck}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/30 px-4 py-2.5 text-sm font-semibold text-rose-700 dark:text-rose-300 transition hover:bg-rose-100 dark:hover:bg-rose-900/40"
        >
          <AlertTriangle className="h-4 w-4" />
          Run SLA Escalation Check
        </button>
      </div>

      {/* Stat Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border p-4 shadow-sm ${card.tone}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide opacity-80">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 opacity-75" />
              </div>
              <p className="mt-2 text-2xl font-extrabold">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'analytics', label: 'Analytics & Heatmap', icon: BarChart3 },
          { id: 'complaints', label: `All Complaints (${pagination.total})`, icon: Layers },
          { id: 'overdue', label: `Overdue / Escalated (${overdueList.length})`, icon: AlertTriangle },
          { id: 'users', label: `Users & Officials (${users.length})`, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? 'bg-civic-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS & HEATMAP */}
      {activeTab === 'analytics' && (
        <div className="mt-6 space-y-6">
          {/* Charts Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* By Category */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Complaints by Category
              </h2>
              <div className="mt-4 h-72">
                {charts.byCategory.length === 0 ? (
                  <ChartEmptyState message="Category totals appear once citizens report civic issues." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.byCategory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0284c7" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* By Status */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Complaints by Status
              </h2>
              <div className="mt-4 h-72">
                {charts.byStatus.length === 0 ? (
                  <ChartEmptyState message="Pending, in-progress, and resolved totals are tracked automatically." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.byStatus}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        outerRadius={95}
                        label={({ status, count }) => `${status}: ${count}`}
                      >
                        {charts.byStatus.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={PIE_COLORS[entry.status] || '#64748b'}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Trend Over Time */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm lg:col-span-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                30-Day Submission vs Resolution Trend
              </h2>
              <div className="mt-4 h-72">
                {charts.trendOverTime.length === 0 ? (
                  <ChartEmptyState message="A 30-day submission and resolution trend appears after the first report." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={charts.trendOverTime}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="Submitted"
                        stroke="#0284c7"
                        fill="#bae6fd"
                      />
                      <Area
                        type="monotone"
                        dataKey="resolved"
                        name="Resolved"
                        stroke="#16a34a"
                        fill="#bbf7d0"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Spatial Heatmap / Pins Toggle */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Bengaluru Spatial Density Heatmap &amp; Pins
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Identify high-concentration grievance hotspots across wards.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={heatmapCategory}
                  onChange={(e) => setHeatmapCategory(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm"
                >
                  <option value="">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
                  <button
                    type="button"
                    onClick={() => setMapMode('heatmap')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                      mapMode === 'heatmap'
                        ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    Heatmap
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapMode('pins')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                      mapMode === 'pins'
                        ? 'bg-white dark:bg-slate-900 text-civic-700 dark:text-civic-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Pins
                  </button>
                </div>
              </div>
            </div>

            <ComplaintsMap
              complaints={mapPins}
              showPins={mapMode === 'pins'}
              heightClass="h-[460px]"
            >
              {mapMode === 'heatmap' && <HeatmapLayer points={heatmapPoints} />}
            </ComplaintsMap>
          </div>
        </div>
      )}

      {/* TAB 2: ALL COMPLAINTS & ASSIGNMENT */}
      {activeTab === 'complaints' && (
        <div className="mt-6 space-y-4">
          <div className="grid gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search complaints..."
                value={complaintFilters.search}
                onChange={(e) =>
                  setComplaintFilters((p) => ({
                    ...p,
                    search: e.target.value,
                    page: 1,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <select
              value={complaintFilters.category}
              onChange={(e) =>
                setComplaintFilters((p) => ({
                  ...p,
                  category: e.target.value,
                  page: 1,
                }))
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

            <select
              value={complaintFilters.status}
              onChange={(e) =>
                setComplaintFilters((p) => ({
                  ...p,
                  status: e.target.value,
                  page: 1,
                }))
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
              value={complaintFilters.department}
              onChange={(e) =>
                setComplaintFilters((p) => ({
                  ...p,
                  department: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            >
              <option value="">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setComplaintFilters({
                  search: '',
                  category: '',
                  status: '',
                  department: '',
                  page: 1,
                })
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              Reset Filters
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-950 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Complaint</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Assigned Official</th>
                    <th className="px-4 py-3">Status &amp; SLA</th>
                    <th className="px-4 py-3 text-right">Assign / Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {complaints.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-14 text-center">
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                          No complaints yet
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          New citizen reports will appear here automatically.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    complaints.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                      <td className="px-4 py-3">
                        <Link
                          to={`/complaints/${c._id}`}
                          className="font-semibold text-slate-900 dark:text-slate-100 hover:text-civic-700 dark:hover:text-civic-300"
                        >
                          {c.title}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {c.category} · {c.area} · {formatShortDate(c.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {c.department}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                        {c.assignedTo?.name || (
                          <span className="italic text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={c.status} />
                          <SlaBadge complaint={c} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openAssignModal(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-civic-200 dark:border-civic-800 bg-civic-50 dark:bg-civic-900/30 px-3 py-1.5 text-xs font-semibold text-civic-700 dark:text-civic-300 hover:bg-civic-100 dark:hover:bg-civic-900/40"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Assign
                        </button>
                      </td>
                    </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() =>
                  setComplaintFilters((p) => ({ ...p, page: p.page - 1 }))
                }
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
                onClick={() =>
                  setComplaintFilters((p) => ({ ...p, page: p.page + 1 }))
                }
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-sm font-medium disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: OVERDUE / ESCALATED */}
      {activeTab === 'overdue' && (
        <div className="mt-6">
          {overdueList.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/30 p-8 text-center text-sm font-medium text-emerald-800 dark:text-emerald-200">
              No overdue complaints! Every active ticket is within its SLA window.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-left text-sm">
                  <thead className="bg-rose-50 dark:bg-rose-900/30 text-xs font-semibold uppercase text-rose-800 dark:text-rose-200">
                    <tr>
                      <th className="px-4 py-3">Complaint</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">SLA Breach</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {overdueList.map((c) => (
                      <tr key={c._id} className="hover:bg-rose-50/30 dark:hover:bg-rose-900/20">
                        <td className="px-4 py-3">
                          <Link
                            to={`/complaints/${c._id}`}
                            className="font-semibold text-slate-900 dark:text-slate-100 hover:text-civic-700 dark:hover:text-civic-300"
                          >
                            {c.title}
                          </Link>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {c.category} · {c.area}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                          {c.department}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3">
                          <SlaBadge complaint={c} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openAssignModal(c)}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                          >
                            Reassign
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="">All Roles</option>
              <option value="citizen">Citizens</option>
              <option value="official">Officials</option>
              <option value="admin">Admins</option>
            </select>

            <button
              type="button"
              onClick={() => setShowCreateUser(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-civic-600 px-4 py-2 text-sm font-semibold text-white hover:bg-civic-700"
            >
              <Plus className="h-4 w-4" />
              Add Official / User
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-950 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Name &amp; Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{u.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-700 dark:text-slate-300">
                        {u.role}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {u.department || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.isActive
                              ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="rounded-lg p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30"
                            title="Delete User"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Assign Complaint Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleSaveAssignment}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Assign / Reassign Complaint
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{assignTarget.title}</p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Department (Override)
                </label>
                <select
                  value={assignForm.department}
                  onChange={(e) =>
                    setAssignForm((p) => ({ ...p, department: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Assign Official
                </label>
                <select
                  value={assignForm.assignedTo}
                  onChange={(e) =>
                    setAssignForm((p) => ({ ...p, assignedTo: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  <option value="">-- Unassigned (Department Queue) --</option>
                  {officials.map((off) => (
                    <option key={off._id} value={off._id}>
                      {off.name} ({off.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Assignment Remark
                </label>
                <input
                  type="text"
                  value={assignForm.remark}
                  onChange={(e) =>
                    setAssignForm((p) => ({ ...p, remark: e.target.value }))
                  }
                  placeholder="Optional note for official and citizen..."
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={assignSaving}
                className="rounded-lg bg-civic-600 px-5 py-2 text-sm font-semibold text-white hover:bg-civic-700 disabled:opacity-60"
              >
                {assignSaving ? 'Saving...' : 'Save Assignment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Create User / Department Official
            </h3>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newUserForm.name}
                  onChange={(e) =>
                    setNewUserForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={newUserForm.email}
                  onChange={(e) =>
                    setNewUserForm((p) => ({ ...p, email: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password *
                </label>
                <PasswordInput
                  size="sm"
                  className="mt-1"
                  required
                  minLength={6}
                  value={newUserForm.password}
                  onChange={(e) =>
                    setNewUserForm((p) => ({ ...p, password: e.target.value }))
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Role *
                  </label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, role: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  >
                    <option value="official">Official</option>
                    <option value="admin">Admin</option>
                    <option value="citizen">Citizen</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={newUserForm.phone}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {newUserForm.role === 'official' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Department *
                  </label>
                  <select
                    value={newUserForm.department}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, department: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateUser(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={userSaving}
                className="rounded-lg bg-civic-600 px-5 py-2 text-sm font-semibold text-white hover:bg-civic-700 disabled:opacity-60"
              >
                {userSaving ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

