import { Link } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  Clock,
  Route,
  CopyCheck,
  BellRing,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Route,
    title: 'Smart Auto-Routing',
    desc: 'Complaints automatically route to BBMP Roads, Solid Waste, BWSSB, BESCOM, or Storm Water Drain.',
  },
  {
    icon: CopyCheck,
    title: '50m Duplicate Detection',
    desc: 'Geo-spatial queries warn citizens of nearby open tickets so they can upvote instead of duplicating.',
  },
  {
    icon: Clock,
    title: 'Automated SLA & Escalation',
    desc: 'Category SLAs (24h–72h) with live countdown badges and 15-minute cron escalation alerts.',
  },
  {
    icon: MapPin,
    title: 'Interactive City Map & Heatmap',
    desc: 'Leaflet + OpenStreetMap view with color-coded status pins and citywide density heatmaps.',
  },
  {
    icon: BellRing,
    title: 'Real-Time Notifications',
    desc: 'In-app alerts when complaints are submitted, assigned, updated, escalated, or resolved.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Citizen Feedback',
    desc: '1–5 star resolution ratings ensure accountability after every closed civic grievance.',
  },
];

const SERVICE_MATRIX = [
  { cat: 'Pothole', team: 'Roads & Infrastructure', sla: '72h SLA' },
  { cat: 'Garbage', team: 'Solid Waste Management', sla: '24h SLA' },
  { cat: 'Water Leakage', team: 'Water Supply (BWSSB)', sla: '48h SLA' },
  { cat: 'Streetlight', team: 'Electricity (BESCOM)', sla: '72h SLA' },
  { cat: 'Drainage', team: 'Storm Water Drain', sla: '48h SLA' },
];

export default function Landing() {
  const { isAuthenticated, user, getHomeRoute } = useAuth();

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      {/* Hero */}
      <section className="relative z-0 overflow-hidden bg-gradient-to-br from-civic-900 via-civic-800 to-slate-900 pb-24 pt-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-civic-100 ring-1 ring-white/20">
              <Building2 className="h-3.5 w-3.5" />
              Namma Bengaluru Smart Civic Portal
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Report civic issues in seconds. Track every step to resolution.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-200">
              Bengaluru Civic Connect connects citizens with city service teams—auto-routing
              potholes, garbage, water leaks, streetlight outages, and drainage issues
              with live SLA timers, geo-duplicate detection, and citywide heatmaps.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {isAuthenticated ? (
                <Link
                  to={getHomeRoute(user.role)}
                  className="inline-flex items-center gap-2 rounded-xl bg-civic-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-civic-600"
                >
                  Go to Your Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-civic-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-civic-600"
                  >
                    Report an Issue Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Auto-routing Matrix */}
      <section className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-md sm:grid-cols-2 lg:grid-cols-5">
          {SERVICE_MATRIX.map((item) => (
            <div
              key={item.cat}
              className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{item.cat}</span>
                <span className="rounded bg-civic-100 dark:bg-civic-900/50 px-2 py-0.5 text-[11px] font-semibold text-civic-800 dark:text-civic-200">
                  {item.sla}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400">{item.team}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Built for transparent, accountable Bengaluru governance
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Seamless civic issue reporting, real-time status tracking, and verified resolution.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-civic-50 dark:bg-civic-900/30 text-civic-600 dark:text-civic-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-slate-100">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

