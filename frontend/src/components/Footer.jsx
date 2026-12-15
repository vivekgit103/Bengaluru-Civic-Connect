export default function Footer() {
  return (
    <footer className="border-t border-red-900/40 bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
        <p className="font-medium text-slate-200">
          Bengaluru <span className="text-yellow-400">Civic Connect</span> — Smart Civic Issue Reporting &amp; SLA Tracking
        </p>
        <p>Built with MERN Stack, Leaflet + OpenStreetMap &amp; Automated SLA Escalation</p>
      </div>
    </footer>
  );
}

