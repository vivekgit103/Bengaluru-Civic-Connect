import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair } from 'lucide-react';
import toast from 'react-hot-toast';
import { BENGALURU_CENTER } from '../utils/constants';

const pinIcon = L.divIcon({
  className: 'custom-picker-pin',
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#0284c7;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#fff;transform:rotate(45deg);"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function RecenterMap({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.flyTo([position.lat, position.lng], Math.max(map.getZoom(), 15), {
        duration: 0.6,
      });
    }
  }, [position, map]);
  return null;
}

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function MapPicker({ value, onChange, onAddressSuggest }) {
  const reverseGeocode = async (lat, lng) => {
    if (!onAddressSuggest) return;
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`
      );
      if (!resp.ok) return;
      const data = await resp.json();
      const addr = data.address || {};
      const areaGuess =
        addr.suburb ||
        addr.neighbourhood ||
        addr.city_district ||
        addr.town ||
        '';
      const displayAddress = data.display_name
        ? data.display_name.split(',').slice(0, 3).join(', ')
        : '';
      onAddressSuggest({ address: displayAddress, area: areaGuess });
    } catch {
      // Optional enrichment; manual fields remain editable
    }
  };

  const handleSelect = (lat, lng) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    onChange({ lat: roundedLat, lng: roundedLng });
    reverseGeocode(roundedLat, roundedLng);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    const toastId = toast.loading('Detecting your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        toast.dismiss(toastId);
        handleSelect(pos.coords.latitude, pos.coords.longitude);
        toast.success('Location pinned!');
      },
      () => {
        toast.dismiss(toastId);
        toast.error('Unable to retrieve location. Please click directly on the map.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Click anywhere on the Bengaluru map to drop a pin, or use GPS:
        </p>
        <button
          type="button"
          onClick={handleUseMyLocation}
          className="inline-flex items-center gap-1.5 rounded-lg border border-civic-200 dark:border-civic-800 bg-civic-50 dark:bg-civic-900/30 px-3 py-1.5 text-xs font-semibold text-civic-700 dark:text-civic-300 transition hover:bg-civic-100 dark:hover:bg-civic-900/40"
        >
          <Crosshair className="h-3.5 w-3.5" />
          Use My Current Location
        </button>
      </div>

      <div className="h-72 w-full overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700 shadow-inner">
        <MapContainer
          center={value ? [value.lat, value.lng] : BENGALURU_CENTER}
          zoom={13}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={handleSelect} />
          <RecenterMap position={value} />
          {value && <Marker position={[value.lat, value.lng]} icon={pinIcon} />}
        </MapContainer>
      </div>

      {value ? (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
          Selected Coordinates: {value.lat}, {value.lng}
        </p>
      ) : (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          No pin placed yet. Click on the map to select exact location.
        </p>
      )}
    </div>
  );
}

