import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  KeyRound,
  MailCheck,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { requestPasswordReset, resetUserPassword } from '../api/authApi';
import PasswordInput from '../components/PasswordInput';

const RESET_STEPS = ['Request code', 'Verify & reset'];

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devCode, setDevCode] = useState('');
  const [expiresInMinutes, setExpiresInMinutes] = useState(10);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const requestCode = async ({ resend = false } = {}) => {
    const targetEmail = (resend ? sentTo : email).trim();
    if (!targetEmail) {
      toast.error('Enter your email address');
      return;
    }

    try {
      if (resend) setResending(true);
      else setSubmitting(true);

      const data = await requestPasswordReset(targetEmail);
      setSentTo(targetEmail);
      setDevCode(data.devCode || '');
      setExpiresInMinutes(data.expiresInMinutes || 10);
      setStep('reset');

      if (data.devCode) {
        toast.success('Reset code generated. Use the demo code shown below.');
      } else if (resend) {
        toast.success(data.message || 'A new reset code has been sent.');
      } else {
        toast.success(data.message || 'Reset code sent. Check your email.');
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Could not send the reset code. Try again.'
      );
    } finally {
      setSubmitting(false);
      setResending(false);
    }
  };

  const handleRequestSubmit = (e) => {
    e.preventDefault();
    requestCode();
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();

    if (code.trim().length !== 6) {
      toast.error('Enter the 6-digit code from your email');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    try {
      setSubmitting(true);
      const data = await resetUserPassword({
        email: (sentTo || email).trim(),
        code: code.trim(),
        password,
      });
      toast.success(
        data.message || 'Password updated. You can now sign in with your new password.'
      );
      navigate('/login', { replace: true, state: { email: sentTo || email } });
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Could not reset your password. Try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUseCode = () => {
    setCode(devCode);
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-civic-50 text-civic-600 dark:bg-civic-900/30 dark:text-civic-400">
            {step === 'request' ? (
              <KeyRound className="h-6 w-6" />
            ) : (
              <MailCheck className="h-6 w-6" />
            )}
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {step === 'request' ? 'Forgot Password?' : 'Enter Reset Code'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {step === 'request'
              ? 'Enter your account email and we will send you a 6-digit verification code.'
              : `We sent a 6-digit code to ${sentTo}. Enter it below with your new password.`}
          </p>
        </div>

        <ol className="mt-5 flex items-center justify-center gap-2 text-[11px] font-semibold">
          {RESET_STEPS.map((label, index) => {
            const stepIndex = step === 'request' ? 0 : 1;
            const isActive = index === stepIndex;
            const isDone = index < stepIndex;
            return (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full ${
                    isActive || isDone
                      ? 'bg-civic-600 text-white'
                      : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {index + 1}
                </span>
                <span
                  className={
                    isActive
                      ? 'text-civic-700 dark:text-civic-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {label}
                </span>
                {index < RESET_STEPS.length - 1 && (
                  <span className="h-px w-6 bg-slate-200 dark:bg-slate-700" />
                )}
              </li>
            );
          })}
        </ol>

        {step === 'request' ? (
          <form onSubmit={handleRequestSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <input
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-civic-500 focus:outline-none focus:ring-2 focus:ring-civic-500/20 dark:border-slate-700"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-civic-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-700 disabled:opacity-60"
            >
              {submitting ? (
                'Sending Code...'
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Send Reset Code
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit} className="mt-6 space-y-4">
            {devCode && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-700/60 dark:bg-amber-950/30">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Development demo code
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-800/90 dark:text-amber-200/80">
                  Email delivery (SMTP) is not configured on this server, so the
                  code is shown here instead of being emailed. Configure SMTP
                  settings on the backend to send real emails.
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <span className="font-mono text-2xl font-bold tracking-[0.35em] text-amber-900 dark:text-amber-200">
                    {devCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleUseCode}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
                  >
                    Fill code
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                6-Digit Reset Code
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus={!devCode}
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="••••••"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.5em] focus:border-civic-500 focus:outline-none focus:ring-2 focus:ring-civic-500/20 dark:border-slate-700"
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                The code expires in {expiresInMinutes} minutes.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                New Password
              </label>
              <PasswordInput
                className="mt-1"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Confirm New Password
              </label>
              <PasswordInput
                className="mt-1"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-civic-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-700 disabled:opacity-60"
            >
              {submitting ? 'Updating Password...' : 'Update Password'}
            </button>

            <div className="flex items-center justify-between gap-3 text-xs">
              <button
                type="button"
                disabled={resending || submitting}
                onClick={() => requestCode({ resend: true })}
                className="font-semibold text-civic-700 hover:underline disabled:opacity-60 dark:text-civic-300"
              >
                {resending ? 'Sending new code...' : 'Resend code'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setStep('request');
                  setCode('');
                  setPassword('');
                  setConfirmPassword('');
                  setDevCode('');
                }}
                className="font-semibold text-slate-600 hover:underline disabled:opacity-60 dark:text-slate-400"
              >
                Change email
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-civic-700 hover:underline dark:text-civic-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
