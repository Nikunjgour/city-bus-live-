import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import { getCrowdStyle } from '../lib/crowd';
import { useLanguage } from '../context/LanguageContext';

const INDORE_FALLBACK = [22.7196, 75.8577];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createBusIcon(number, crowd) {
  const style = getCrowdStyle(crowd);
  const safeNum = escapeHtml(number);

  return L.divIcon({
    className: 'bus-marker-icon',
    iconSize: [56, 36],
    iconAnchor: [28, 18],
    popupAnchor: [0, -18],
    html: `
      <div style="position:relative;display:flex;align-items:center;justify-content:center;width:56px;height:36px;">
        <span class="bus-pulse-ring" style="position:absolute;inset:2px;border-radius:9999px;background:${style.hex};opacity:0.3;"></span>
        <div style="position:relative;display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:9999px;background:${style.hex};color:${style.textHex};border:2.5px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.35);font-weight:800;font-size:13px;line-height:1;white-space:nowrap;">
          <span style="font-size:12px;">🚌</span>
          <span>${safeNum}</span>
        </div>
      </div>
    `,
  });
}

function MapViewController({ center, recenterSignal }) {
  const map = useMap();
  const hasCenteredRef = useRef(false);

  useEffect(() => {
    if (!center) return;
    if (!hasCenteredRef.current) {
      map.setView(center, 14, { animate: false });
      hasCenteredRef.current = true;
    }
  }, [center, map]);

  useEffect(() => {
    if (recenterSignal > 0 && center) {
      map.flyTo(center, 14, { duration: 0.6 });
    }
  }, [recenterSignal, center, map]);

  return null;
}

export default function BusMap({
  routes,
  activeBuses,
  selectedStopId,
  onSelectStop,
  recenterSignal,
}) {
  const { t } = useLanguage();

  const firstStopCenter = useMemo(() => {
    const firstStop = routes?.[0]?.stops?.[0];
    if (
      firstStop &&
      Number.isFinite(firstStop.lat) &&
      Number.isFinite(firstStop.lng)
    ) {
      return [firstStop.lat, firstStop.lng];
    }
    return INDORE_FALLBACK;
  }, [routes]);

  return (
    <MapContainer
      center={firstStopCenter}
      zoom={14}
      zoomControl={false}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />

      <MapViewController
        center={firstStopCenter}
        recenterSignal={recenterSignal}
      />

      {/* Route polylines and stop markers */}
      {routes.map((route) => {
        const positions = (route.stops || []).map((stop) => [stop.lat, stop.lng]);
        return (
          <div key={route._id}>
            {positions.length > 1 && (
              <Polyline
                positions={positions}
                pathOptions={{
                  color: '#0284c7',
                  weight: 5,
                  opacity: 0.8,
                }}
              />
            )}

            {(route.stops || []).map((stop) => {
              const isSelected = String(stop._id) === String(selectedStopId);
              return (
                <CircleMarker
                  key={stop._id}
                  center={[stop.lat, stop.lng]}
                  radius={isSelected ? 9 : 6}
                  pathOptions={{
                    color: isSelected ? '#0f172a' : '#0369a1',
                    weight: isSelected ? 3 : 2,
                    fillColor: isSelected ? '#38bdf8' : '#ffffff',
                    fillOpacity: 1,
                  }}
                  eventHandlers={{
                    click: () => onSelectStop?.(stop._id),
                  }}
                >
                  <Tooltip direction="top" offset={[0, -6]}>
                    <span className="font-semibold text-xs">{stop.name}</span>
                  </Tooltip>
                  <Popup>
                    <div className="text-xs font-medium text-slate-800">
                      <div className="text-[11px] uppercase tracking-wide text-slate-400">
                        {t.stopLabel}
                      </div>
                      <div className="font-bold text-sm">{stop.name}</div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </div>
        );
      })}

      {/* Active live bus markers */}
      {activeBuses.map((bus) => {
        if (!Number.isFinite(bus.lat) || !Number.isFinite(bus.lng)) return null;
        const style = getCrowdStyle(bus.crowd);
        const crowdLabel = t.crowdLong[bus.crowd] || t.crowdLong.low;
        const speedVal = Math.round(Number(bus.speed) || 0);

        return (
          <Marker
            key={bus._id}
            position={[bus.lat, bus.lng]}
            icon={createBusIcon(bus.number, bus.crowd)}
            zIndexOffset={500}
          >
            <Popup>
              <div className="min-w-[140px] space-y-1.5 py-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-base text-slate-900">
                    {t.busPrefix} {bus.number}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {speedVal} {t.speedUnit}
                  </span>
                </div>
                <div
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-xs font-semibold ${style.badgeClass}`}
                >
                  <span className={`w-2 h-2 rounded-full ${style.dotClass}`} />
                  <span>{crowdLabel}</span>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
