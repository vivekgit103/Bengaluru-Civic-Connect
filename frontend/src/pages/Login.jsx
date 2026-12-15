import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LogIn, User, Briefcase, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import GoogleAuthButton from '../components/GoogleAuthButton';
import PasswordInput from '../components/PasswordInput';

const SHOW_DEMO_LOGINS = import.meta.env.VITE_SHOW_DEMO_LOGINS === 'true';

const LOGIN_PORTALS = [
  {
    id: 'citizen',
    label: 'Citizen',
    icon: User,
    placeholder: 'citizen@example.com',
  },
  {
    id: 'official',
    label: 'Official',
    icon: Briefcase,
    placeholder: 'official@bengalurucivic.in',
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: ShieldCheck,
    placeholder: 'admin@bengalurucivic.in',
  },
];

const DEMO_ACCOUNTS = {
  citizen: { label: 'Demo Citizen', email: 'arjun@citizen.in', password: 'Password@123' },
  official: { label: 'Demo Official (Roads)', email: 'roads@bengalurucivic.in', password: 'Password@123' },
  admin: { label: 'Demo Admin', email: 'admin@bengalurucivic.in', password: 'Password@123' },
};

export default function Login() {
  const { login, getHomeRoute } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialRole = ['citizen', 'official', 'admin'].includes(
    searchParams.get('role')
  )
    ? searchParams.get('role')
    : 'citizen';

  const [portalRole, setPortalRole] = useState(initialRole);
  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activePortal =
    LOGIN_PORTALS.find((p) => p.id === portalRole) || LOGIN_PORTALS[0];

  const performLogin = async (creds) => {
    try {
      setSubmitting(true);
      const user = await login(creds);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(getHomeRoute(user.role), { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin({
      email: email.trim(),
      password,
      portalRole,
    });
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-civic-50 dark:bg-civic-900/30 text-civic-600 dark:text-civic-400">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">Sign In</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Choose your login option to continue
          </p>
        </div>

        {/* Role Login Selector */}
        <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          {LOGIN_PORTALS.map((portal) => {
            const Icon = portal.icon;
            const isSelected = portalRole === portal.id;
            return (
              <button
                key={portal.id}
                type="button"
                onClick={() => setPortalRole(portal.id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? 'bg-white dark:bg-slate-900 text-civic-700 dark:text-civic-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {portal.label}
              </button>
            );
          })}
        </div>

        {portalRole === 'citizen' && (
          <div className="mt-5">
            <GoogleAuthButton disabled={submitting} showDivider />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={activePortal.placeholder}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm focus:border-civic-500 focus:outline-none focus:ring-2 focus:ring-civic-500/20"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-civic-700 dark:text-civic-300 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              className="mt-1"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-civic-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-700 disabled:opacity-60"
          >
            {submitting ? 'Signing In...' : `Sign In as ${activePortal.label}`}
          </button>
        </form>

        {SHOW_DEMO_LOGINS && DEMO_ACCOUNTS[portalRole] && (
          <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 text-center">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                const demo = DEMO_ACCOUNTS[portalRole];
                setEmail(demo.email);
                setPassword(demo.password);
                performLogin({
                  email: demo.email,
                  password: demo.password,
                  portalRole,
                });
              }}
              className="text-xs font-semibold text-civic-700 dark:text-civic-300 hover:underline"
            >
              Use {DEMO_ACCOUNTS[portalRole].label} Credentials
            </button>
          </div>
        )}

        {portalRole === 'citizen' ? (
          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
            New citizen?{' '}
            <Link
              to="/register"
              className="font-semibold text-civic-700 dark:text-civic-300 hover:underline"
            >
              Create an account
            </Link>
          </p>
        ) : (
          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {activePortal.label} accounts are provisioned by the system administrator.
          </p>
        )}
      </div>
    </div>
  );
}
