export default function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
        <p className="font-medium text-slate-600 dark:text-slate-400">
          Bengaluru Civic Connect — Smart Civic Issue Reporting & SLA Tracking
        </p>
        <p>Built with MERN Stack, Leaflet + OpenStreetMap &amp; Automated SLA Escalation</p>
      </div>
    </footer>
  );
}

