import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100vh-10rem)] flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-extrabold text-civic-600 dark:text-civic-400">404</p>
      <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
        The civic portal page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-civic-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-civic-700"
      >
        Return Home
      </Link>
    </div>
  );
}

