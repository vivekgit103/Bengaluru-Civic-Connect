export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500 dark:text-slate-400">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-civic-200 dark:border-civic-800 border-t-civic-600" />
      <p className="mt-3 text-sm font-medium">{label}</p>
    </div>
  );
}

