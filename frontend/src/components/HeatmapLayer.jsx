import { useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

export default function HeatmapLayer({ points = [] }) {
  const map = useMap();
  const [heatReady, setHeatReady] = useState(
    () => typeof L.heatLayer === 'function'
  );

  useEffect(() => {
    if (heatReady) return;
    window.L = L;
    import('leaflet.heat').then(() => {
      setHeatReady(true);
    });
  }, [heatReady]);

  useEffect(() => {
    if (!map || !heatReady || !points.length || typeof L.heatLayer !== 'function') {
      return;
    }

    const heatData = points.map((p) => [p.lat, p.lng, p.intensity || 0.7]);
    // Scale the normalization ceiling with the number of reports so sparse
    // city data still renders visible hotspots instead of a near-blank canvas.
    const maxIntensity = Math.max(0.45, Math.min(1, points.length / 40));

    const heatLayer = L.heatLayer(heatData, {
      radius: 32,
      blur: 22,
      maxZoom: 15,
      max: maxIntensity,
      minOpacity: 0.35,
      gradient: {
        0.2: '#38bdf8',
        0.5: '#facc15',
        0.8: '#f97316',
        1.0: '#dc2626',
      },
    }).addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [map, heatReady, points]);

  return null;
}
