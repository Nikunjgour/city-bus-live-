import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BusMap from '../components/BusMap';
import { useLanguage } from '../context/LanguageContext';
import { getCrowdStyle } from '../lib/crowd';
import { socket } from '../lib/socket';

export default function PassengerPage() {
  const { t } = useLanguage();

  const [routes, setRoutes] = useState([]);
  const [activeBuses, setActiveBuses] = useState([]);
  const [selectedStopId, setSelectedStopId] = useState('');
  const [etaList, setEtaList] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [etaLoading, setEtaLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(true);
  const [recenterSignal, setRecenterSignal] = useState(0);

  const selectedStopRef = useRef(selectedStopId);
  selectedStopRef.current = selectedStopId;

  const allStops = useMemo(() => {
    const multiRoute = routes.length > 1;
    return routes.flatMap((route) =>
      (route.stops || []).map((stop) => ({
        ...stop,
        routeName: route.name,
        label: multiRoute ? `${route.name} — ${stop.name}` : stop.name,
      }))
    );
  }, [routes]);

  const fetchInitialData = useCallback(async () => {
    setInitialLoading(true);
    setLoadError(false);
    try {
      const [routesRes, busesRes] = await Promise.all([
        fetch('/api/routes'),
        fetch('/api/buses'),
      ]);

      if (!routesRes.ok || !busesRes.ok) {
        throw new Error('Failed to load initial data');
      }

      const [routesData, busesData] = await Promise.all([
        routesRes.json(),
        busesRes.json(),
      ]);

      const safeRoutes = Array.isArray(routesData) ? routesData : [];
      const safeBuses = Array.isArray(busesData) ? busesData : [];

      setRoutes(safeRoutes);
      setActiveBuses(safeBuses.filter((bus) => Boolean(bus.active)));

      const firstStopId = safeRoutes[0]?.stops?.[0]?._id;
      if (firstStopId) {
        setSelectedStopId((prev) => prev || String(firstStopId));
      }
    } catch {
      setLoadError(true);
    } finally {
      setInitialLoading(false);
    }
  }, []);

  const fetchEta = useCallback(async (stopId, { showSpinner = false } = {}) => {
    if (!stopId) {
      setEtaList([]);
      return;
    }
    if (showSpinner) setEtaLoading(true);
    try {
      const res = await fetch(`/api/eta?stopId=${encodeURIComponent(stopId)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) {
        setEtaList(data);
      }
    } catch {
      // Keep last known ETA on transient network blip
    } finally {
      if (showSpinner) setEtaLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Refetch ETA on stop change and every 5 seconds
  useEffect(() => {
    if (!selectedStopId) return;
    fetchEta(selectedStopId, { showSpinner: true });

    const intervalId = setInterval(() => {
      fetchEta(selectedStopId);
    }, 5000);

    return () => clearInterval(intervalId);
  }, [selectedStopId, fetchEta]);

  // Subscribe to live bus updates over Socket.io
  useEffect(() => {
    const handleBusUpdate = (updatedBus) => {
      if (!updatedBus || !updatedBus._id) return;
      const id = String(updatedBus._id);

      setActiveBuses((prev) => {
        if (!updatedBus.active) {
          return prev.filter((b) => String(b._id) !== id);
        }
        const exists = prev.some((b) => String(b._id) === id);
        if (exists) {
          return prev.map((b) => (String(b._id) === id ? updatedBus : b));
        }
        return [...prev, updatedBus];
      });

      if (selectedStopRef.current) {
        fetchEta(selectedStopRef.current);
      }
    };

    const handleBusStopped = (payload) => {
      const stoppedId = payload?.busId ? String(payload.busId) : '';
      if (!stoppedId) return;

      setActiveBuses((prev) => prev.filter((b) => String(b._id) !== stoppedId));

      if (selectedStopRef.current) {
        fetchEta(selectedStopRef.current);
      }
    };

    socket.on('bus:update', handleBusUpdate);
    socket.on('bus:stopped', handleBusStopped);

    return () => {
      socket.off('bus:update', handleBusUpdate);
      socket.off('bus:stopped', handleBusStopped);
    };
  }, [fetchEta]);

  const nearestBus = etaList[0] || null;
  const otherBuses = etaList.slice(1);
  const activeCount = activeBuses.length;

  return (
    <div className="relative flex-1 w-full overflow-hidden flex flex-col">
      {/* Full-screen map */}
      <div className="absolute inset-0">
        <BusMap
          routes={routes}
          activeBuses={activeBuses}
          selectedStopId={selectedStopId}
          onSelectStop={(id) => setSelectedStopId(String(id))}
          recenterSignal={recenterSignal}
        />
      </div>

      {/* Top floating status + recenter controls */}
      <div className="relative z-[450] pointer-events-none px-3 pt-3 flex items-start justify-between gap-2">
        <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 backdrop-blur shadow-md border border-slate-200 text-xs sm:text-sm font-bold text-slate-800">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              activeCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
            }`}
          />
          {initialLoading ? (
            <span>{t.loadingData}</span>
          ) : activeCount > 0 ? (
            <span>
              {activeCount}{' '}
              {activeCount === 1 ? t.activeBusSingular : t.activeBusPlural}
            </span>
          ) : (
            <span>{t.noActiveBuses}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setRecenterSignal((n) => n + 1)}
          className="pointer-events-auto min-h-[42px] px-3.5 py-2 rounded-full bg-white/95 backdrop-blur shadow-md border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
        >
          📍 {t.recenterMap}
        </button>
      </div>

      {/* Initial loading / error overlay */}
      {initialLoading && (
        <div className="relative z-[450] mx-auto mt-6 px-4 py-2.5 rounded-2xl bg-slate-900/85 text-white text-sm font-semibold shadow-lg flex items-center gap-2.5">
          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
          <span>{t.loadingData}</span>
        </div>
      )}

      {loadError && !initialLoading && (
        <div className="relative z-[450] mx-3 mt-4 max-w-md sm:mx-auto p-4 rounded-2xl bg-rose-50 border border-rose-200 shadow-lg flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-rose-800">{t.fetchError}</p>
          <button
            type="button"
            onClick={fetchInitialData}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-bold shrink-0 cursor-pointer"
          >
            {t.retry}
          </button>
        </div>
      )}

      {/* Bottom sheet card */}
      <div className="mt-auto relative z-[460] w-full max-w-2xl mx-auto px-2 sm:px-4 pb-2 sm:pb-4 pointer-events-none">
        <section
          aria-label={t.selectStop}
          className="pointer-events-auto bg-white/98 backdrop-blur rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden"
        >
          {/* Sheet header + stop selector */}
          <div className="px-4 pt-3 pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="stop-select"
                className="text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                {t.selectStop}
              </label>

              {otherBuses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSheetExpanded((v) => !v)}
                  className="text-xs font-bold text-sky-700 hover:text-sky-900 px-2.5 py-1 rounded-lg bg-sky-50 cursor-pointer"
                >
                  {sheetExpanded ? t.collapseSheet : t.expandSheet} (
                  {otherBuses.length})
                </button>
              )}
            </div>

            <select
              id="stop-select"
              value={selectedStopId}
              onChange={(e) => setSelectedStopId(e.target.value)}
              disabled={allStops.length === 0}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl border-2 border-slate-200 bg-slate-50 text-slate-900 font-bold text-base focus:outline-none focus:border-sky-500 focus:bg-white transition-colors"
            >
              {allStops.map((stop) => (
                <option key={stop._id} value={stop._id}>
                  {stop.label}
                </option>
              ))}
            </select>
          </div>

          {/* ETA Content */}
          <div className="p-4">
            {initialLoading || (etaLoading && etaList.length === 0) ? (
              <div className="py-5 flex items-center justify-center gap-2.5 text-slate-500 text-sm font-semibold">
                <span className="w-4 h-4 border-2 border-slate-300 border-t-sky-600 rounded-full animate-spin" />
                <span>{t.loadingData}</span>
              </div>
            ) : !nearestBus ? (
              <div className="py-4 px-3 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center">
                <div className="text-2xl mb-1" aria-hidden="true">
                  🚏
                </div>
                <p className="font-bold text-slate-800 text-base">
                  {t.noActiveBuses}
                </p>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {t.noActiveBusesHint}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Nearest bus highlight card */}
                {(() => {
                  const crowdStyle = getCrowdStyle(nearestBus.crowd);
                  const etaText =
                    nearestBus.etaMinutes <= 0
                      ? t.arrivingNow
                      : `${nearestBus.etaMinutes} ${t.min}`;

                  return (
                    <div className="rounded-2xl bg-slate-900 text-white p-4 flex items-center justify-between gap-3 shadow-md">
                      <div className="min-w-0 space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                          {t.nearestBus}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/15 text-white font-extrabold text-base">
                            🚌 {t.busPrefix} {nearestBus.number}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${crowdStyle.badgeClass}`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${crowdStyle.dotClass}`}
                            />
                            {t.crowdShort[nearestBus.crowd] ||
                              t.crowdShort.low}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-300 font-medium">
                          {nearestBus.distanceKm} {t.kmAway}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-3xl sm:text-4xl font-black tracking-tight text-emerald-400 leading-none">
                          {etaText}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Other active buses */}
                {sheetExpanded && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      {t.otherBuses}
                    </div>
                    {otherBuses.length === 0 ? (
                      <p className="text-xs text-slate-500 font-medium py-1">
                        {t.noOtherBuses}
                      </p>
                    ) : (
                      <ul className="space-y-2 max-h-40 overflow-y-auto pr-1">
                        {otherBuses.map((bus) => {
                          const crowdStyle = getCrowdStyle(bus.crowd);
                          const etaText =
                            bus.etaMinutes <= 0
                              ? t.arrivingNow
                              : `${bus.etaMinutes} ${t.min}`;

                          return (
                            <li
                              key={bus.busId}
                              className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/80"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="font-extrabold text-slate-900 text-sm sm:text-base whitespace-nowrap">
                                  🚌 {t.busPrefix} {bus.number}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-bold ${crowdStyle.badgeClass}`}
                                >
                                  <span
                                    className={`w-2 h-2 rounded-full ${crowdStyle.dotClass}`}
                                  />
                                  {t.crowdShort[bus.crowd] || t.crowdShort.low}
                                </span>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                                  {bus.distanceKm} {t.kmAway}
                                </span>
                                <span className="font-extrabold text-slate-900 text-base">
                                  {etaText}
                                </span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
