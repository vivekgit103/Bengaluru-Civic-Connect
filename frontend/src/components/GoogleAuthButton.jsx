import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Loader2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchGoogleAuthConfig } from '../api/authApi';

const GIS_SCRIPT_ID = 'google-identity-services';
let gisPromise = null;

const loadGisScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gisPromise) return gisPromise;

  gisPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(GIS_SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () =>
        reject(new Error('Failed to load Google Sign-In'))
      );
      return;
    }

    const script = document.createElement('script');
    script.id = GIS_SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisPromise = null;
      script.remove();
      reject(new Error('Failed to load Google Sign-In'));
    };
    document.head.appendChild(script);
  });

  return gisPromise;
};

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
    />
  </svg>
);

/**
 * "Continue with Google" for citizen sign-up / sign-in.
 *
 * When GOOGLE_CLIENT_ID is configured on the backend, this renders the official
 * Google Identity Services button and sends the resulting ID token to
 * POST /api/auth/google. When it is not configured (local development/demo),
 * the backend exposes a clearly-labelled simulated Google account chooser so
 * the full account-linking flow remains testable without OAuth credentials.
 */
export default function GoogleAuthButton({
  disabled = false,
  showDivider = false,
}) {
  const { googleSignIn, googleDemoSignIn, getHomeRoute } = useAuth();
  const navigate = useNavigate();

  const [config, setConfig] = useState(null);
  const [busy, setBusy] = useState(false);
  const [gisError, setGisError] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoForm, setDemoForm] = useState({ name: '', email: '' });

  const gisButtonRef = useRef(null);
  const credentialHandlerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    fetchGoogleAuthConfig()
      .then((data) => {
        if (!cancelled) setConfig(data);
      })
      .catch(() => {
        if (!cancelled) setConfig({ enabled: false, demoMode: false });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const finishSignIn = useCallback(
    (user) => {
      toast.success(`Welcome, ${user.name}!`);
      navigate(getHomeRoute(user.role), { replace: true });
    },
    [navigate, getHomeRoute]
  );

  credentialHandlerRef.current = async (credential) => {
    if (!credential) return;
    setBusy(true);
    try {
      const user = await googleSignIn(credential);
      finishSignIn(user);
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Google sign-in failed. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Render the official Google Identity Services button when configured.
  useEffect(() => {
    if (!config?.enabled || !config.clientId) return undefined;

    let cancelled = false;
    setGisError(false);

    loadGisScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id || !gisButtonRef.current) {
          return;
        }
        window.google.accounts.id.initialize({
          client_id: config.clientId,
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: (response) =>
            credentialHandlerRef.current?.(response?.credential),
        });
        gisButtonRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(gisButtonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'continue_with',
          logo_alignment: 'left',
          width: Math.min(
            Math.max(gisButtonRef.current.offsetWidth || 320, 200),
            400
          ),
        });
      })
      .catch(() => {
        if (!cancelled) setGisError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [config]);

  useEffect(() => {
    if (!demoOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) setDemoOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [demoOpen, busy]);

  if (!config || (!config.enabled && !config.demoMode)) return null;

  const handleDemoSubmit = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      const user = await googleDemoSignIn({
        name: demoForm.name.trim(),
        email: demoForm.email.trim(),
      });
      setDemoOpen(false);
      finishSignIn(user);
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Google sign-in failed. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {config.enabled ? (
        <>
          <div className="flex min-h-[44px] w-full items-center justify-center">
            <div ref={gisButtonRef} className="flex w-full justify-center" />
          </div>
          {gisError && (
            <p className="mt-2 text-center text-xs text-red-600 dark:text-red-400">
              Could not load Google Sign-In. Check your connection and refresh the
              page.
            </p>
          )}
          {busy && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Signing in with Google...
            </p>
          )}
        </>
      ) : (
        <>
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => setDemoOpen(true)}
            className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <GoogleIcon />
            )}
            Continue with Google
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
              Demo
            </span>
          </button>
          <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Google OAuth is not configured on this server. Click to simulate a
            Google account locally.
          </p>
        </>
      )}

      {showDivider && (
        <div className="mt-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
            or continue with email
          </span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>
      )}

      {demoOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setDemoOpen(false);
          }}
        >
          <form
            onSubmit={handleDemoSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="google-demo-title"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white dark:border-slate-700">
                  <GoogleIcon />
                </div>
                <div>
                  <h3
                    id="google-demo-title"
                    className="text-base font-bold text-slate-900 dark:text-slate-100"
                  >
                    Continue with Google
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Local demo — no Google sign-in needed
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setDemoOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              This server does not have Google OAuth credentials configured, so
              this dialog simulates choosing a Google account. A new email
              creates a citizen account; an existing citizen email is linked and
              signed in.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Google account name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  autoFocus
                  value={demoForm.name}
                  onChange={(e) =>
                    setDemoForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g. Kavya Rao"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-civic-500 focus:outline-none focus:ring-2 focus:ring-civic-500/20 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Google email
                </label>
                <input
                  type="email"
                  required
                  value={demoForm.email}
                  onChange={(e) =>
                    setDemoForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="e.g. kavya.rao@gmail.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-civic-500 focus:outline-none focus:ring-2 focus:ring-civic-500/20 dark:border-slate-700"
                />
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setDemoOpen(false)}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-civic-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-700 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? 'Signing in...' : 'Continue'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
