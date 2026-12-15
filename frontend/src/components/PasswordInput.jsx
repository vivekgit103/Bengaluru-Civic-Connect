import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const SIZE_CLASSES = {
  md: 'px-3.5 py-2.5 pr-11 text-sm',
  sm: 'px-3 py-2 pr-10 text-sm',
};

/**
 * Password input with an accessible show/hide toggle. Accepts the same props
 * as a normal <input> except `type`, which is controlled by the toggle.
 */
export default function PasswordInput({
  size = 'md',
  className = '',
  ...props
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative ${className}`}>
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 focus:border-civic-500 focus:outline-none focus:ring-2 focus:ring-civic-500/20 ${
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        }`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-slate-400 transition hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
