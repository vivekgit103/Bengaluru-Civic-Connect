import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Menu,
  X,
  LogOut,
  PlusCircle,
  LayoutDashboard,
  Map,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationDropdown from './NotificationDropdown';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const { user, isAuthenticated, logout, getHomeRoute } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-red-600/20 text-yellow-300 ring-1 ring-red-500/40'
        : 'text-slate-300 hover:bg-white/10 hover:text-yellow-200'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-red-800/60 bg-slate-950/95 backdrop-blur">
      <div className="h-1 w-full bg-gradient-to-r from-red-600 via-yellow-400 to-red-600" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to={isAuthenticated ? getHomeRoute(user.role) : '/'}
          className="flex shrink-0 items-center gap-2.5"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-red-700 text-yellow-300 shadow-sm shadow-red-900/40 ring-1 ring-yellow-400/30">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <span className="block whitespace-nowrap text-base font-bold tracking-tight text-white">
              Bengaluru <span className="text-yellow-400">Civic Connect</span>
            </span>
            <span className="hidden text-[11px] font-medium text-slate-400 sm:block">
              Smart Grievance Redressal Portal
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {isAuthenticated ? (
            <>
              {user.role === 'citizen' && (
                <>
                  <NavLink to="/dashboard" className={navLinkClass}>
                    <LayoutDashboard className="h-4 w-4" />
                    My Complaints
                  </NavLink>
                  <NavLink to="/submit" className={navLinkClass}>
                    <PlusCircle className="h-4 w-4" />
                    Report Issue
                  </NavLink>
                </>
              )}

              {user.role === 'official' && (
                <NavLink to="/official" className={navLinkClass}>
                  <Briefcase className="h-4 w-4" />
                  Department Queue
                </NavLink>
              )}

              {user.role === 'admin' && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin Console
                </NavLink>
              )}

              <NavLink to="/map" className={navLinkClass}>
                <Map className="h-4 w-4" />
                Live City Map
              </NavLink>

              <ThemeToggle className="ml-1" />

              <div className="ml-1 flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-3">
                <NotificationDropdown />
                <div className="text-right">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {user.name}
                  </p>
                  <p className="text-[11px] capitalize text-slate-500 dark:text-slate-400">
                    {user.role}
                    {user.department ? ` · ${user.department}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg p-2 text-slate-500 dark:text-slate-400 transition hover:bg-rose-50 dark:hover:bg-rose-900/30 hover:text-rose-600 dark:hover:text-rose-400"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                to="/login"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-civic-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-civic-700"
              >
                Register
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile menu button */}
        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle />
          {isAuthenticated && <NotificationDropdown />}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 lg:hidden">
          {isAuthenticated ? (
            <div className="space-y-1">
              <div className="mb-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>
                <p className="text-xs capitalize text-slate-500 dark:text-slate-400">
                  {user.role}
                  {user.department ? ` · ${user.department}` : ''}
                </p>
              </div>
              {user.role === 'citizen' && (
                <>
                  <NavLink
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass}
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    My Complaints
                  </NavLink>
                  <NavLink
                    to="/submit"
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass}
                  >
                    <PlusCircle className="h-4 w-4" />
                    Report Issue
                  </NavLink>
                </>
              )}
              {user.role === 'official' && (
                <NavLink
                  to="/official"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <Briefcase className="h-4 w-4" />
                  Department Queue
                </NavLink>
              )}
              {user.role === 'admin' && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Console
                </NavLink>
              )}
              <NavLink
                to="/map"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Map className="h-4 w-4" />
                Live City Map
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-2 text-center text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-civic-600 px-4 py-2 text-center text-sm font-semibold text-white"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

