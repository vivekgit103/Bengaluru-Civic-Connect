import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { BENGALURU_CENTER, STATUS_PIN_COLORS } from '../utils/constants';
import { getSlaBadgeInfo } from '../utils/formatters';

const createColoredPin = (color) =>
  L.divIcon({
    className: 'civic-status-pin',
    html: `<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 22],
    popupAnchor: [0, -22],
  });

export default function ComplaintsMap({
  complaints = [],
  heightClass = 'h-[540px]',
  children = null,
  showPins = true,
}) {
  return (
    <div
      className={`${heightClass} w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm`}
    >
      <MapContainer center={BENGALURU_CENTER} zoom={12} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {children}
        {showPins &&
          complaints.map((c) => {
            const coords = c.location?.coordinates;
            if (!coords || coords.length !== 2) return null;
            const [lng, lat] = coords;
            const sla = getSlaBadgeInfo(c);
            const pinColor = sla.isOverdue
              ? STATUS_PIN_COLORS.Overdue
              : STATUS_PIN_COLORS[c.status] || '#64748b';

            return (
              <Marker
                key={c._id}
                position={[lat, lng]}
                icon={createColoredPin(pinColor)}
              >
                <Popup>
                  <div className="min-w-[200px] space-y-1.5 text-slate-800 dark:text-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold">
                        {c.category}
                      </span>
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: pinColor }}
                      >
                        {sla.isOverdue ? 'Overdue' : c.status}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
                      {c.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {c.area} · {c.department}
                    </p>
                    <Link
                      to={`/complaints/${c._id}`}
                      className="inline-block pt-1 text-xs font-semibold text-civic-700 dark:text-civic-300 hover:underline"
                    >
                      View full details &rarr;
                    </Link>
                  </div>
                </Popup>
              </Marker>
            );
          })}
      </MapContainer>
    </div>
  );
}

