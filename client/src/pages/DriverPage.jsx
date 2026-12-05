import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getCrowdStyle } from '../lib/crowd';
import { socket } from '../lib/socket';

const CROWD_KEYS = ['low', 'medium', 'full'];

function computeSpeedKmh(rawSpeed) {
  if (typeof rawSpeed === 'number' && Number.isFinite(rawSpeed) && rawSpeed >= 0) {
    return Math.round(rawSpeed * 3.6 * 10) / 10;
  }
  return 0;
}

export default function DriverPage() {
  const { t } = useLanguage();

  const [buses, setBuses] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState('');
  const [loadingBuses, setLoadingBuses] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [tripPending, setTripPending] = useState(false);
  const [apiError, setApiError] = useState('');

  // GPS tracking state
  const [gpsStatus, setGpsStatus] = useState('idle'); // 'idle' | 'acquiring' | 'active' | 'error'
  const [gpsErrorType, setGpsErrorType] = useState(null); // 'https' | 'denied' | 'unavailable' | 'unsupported'
  const [gpsInfo, setGpsInfo] = useState(null);
  const [lastSentAt, setLastSentAt] = useState(null);

  const latestCoordsRef = useRef(null);
  const hasEmittedInitialRef = useRef(false);

  const selectedBus = useMemo(
    () => buses.find((b) => String(b._id) === String(selectedBusId)) || null,
    [buses, selectedBusId]
  );

  const isTripActive = Boolean(selectedBus?.active);
  const isSecure = typeof window === 'undefined' ? true : window.isSecureContext;

  const fetchBuses = useCallback(async () => {
    setLoadingBuses(true);
    setLoadError(false);
    try {
      const res = await fetch('/api/buses');
      if (!res.ok) throw new Error('Failed to load buses');
      const data = await res.json();
      const safeBuses = Array.isArray(data) ? data : [];
      setBuses(safeBuses);
      if (safeBuses.length > 0) {
        setSelectedBusId((prev) => prev || String(safeBuses[0]._id));
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoadingBuses(false);
    }
  }, []);

  useEffect(() => {
    fetchBuses();
  }, [fetchBuses]);

  // Keep buses synced via Socket.io
  useEffect(() => {
    const onBusUpdate = (updatedBus) => {
      if (!updatedBus?._id) return;
      const id = String(updatedBus._id);
      setBuses((prev) => {
        const exists = prev.some((b) => String(b._id) === id);
        if (exists) {
          return prev.map((b) => (String(b._id) === id ? updatedBus : b));
        }
        return [...prev, updatedBus];
      });
    };

    const onBusStopped = (payload) => {
      const stoppedId = payload?.busId ? String(payload.busId) : '';
      if (!stoppedId) return;
      setBuses((prev) =>
        prev.map((b) =>
          String(b._id) === stoppedId ? { ...b, active: false } : b
        )
      );
    };

    socket.on('bus:update', onBusUpdate);
    socket.on('bus:stopped', onBusStopped);
    return () => {
      socket.off('bus:update', onBusUpdate);
      socket.off('bus:stopped', onBusStopped);
    };
  }, []);

  // Watch GPS & emit driver:location every 5 seconds when trip is active
  useEffect(() => {
    if (!isTripActive || !selectedBusId) {
      setGpsStatus('idle');
      setGpsErrorType(!isSecure ? 'https' : null);
      latestCoordsRef.current = null;
      hasEmittedInitialRef.current = false;
      return;
    }

    if (!isSecure) {
      setGpsStatus('error');
      setGpsErrorType('https');
      return;
    }

    if (!('geolocation' in navigator)) {
      setGpsStatus('error');
      setGpsErrorType('unsupported');
      return;
    }

    setGpsStatus('acquiring');
    setGpsErrorType(null);
    hasEmittedInitialRef.current = false;

    const emitLocation = (coords) => {
      if (!coords) return;
      socket.emit('driver:location', {
        busId: selectedBusId,
        lat: coords.lat,
        lng: coords.lng,
        speed: coords.speed,
      });
      setLastSentAt(new Date());
    };

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const nextCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          speed: computeSpeedKmh(position.coords.speed),
          accuracy: Math.round(position.coords.accuracy || 0),
        };
        latestCoordsRef.current = nextCoords;
        setGpsInfo(nextCoords);
        setGpsStatus('active');
        setGpsErrorType(null);

        if (!hasEmittedInitialRef.current) {
          hasEmittedInitialRef.current = true;
          emitLocation(nextCoords);
        }
      },
      (error) => {
        setGpsStatus('error');
        if (!window.isSecureContext) {
          setGpsErrorType('https');
        } else if (error.code === error.PERMISSION_DENIED) {
          setGpsErrorType('denied');
        } else {
          setGpsErrorType('unavailable');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 15000,
      }
    );

    const intervalId = setInterval(() => {
      if (latestCoordsRef.current) {
        emitLocation(latestCoordsRef.current);
      }
    }, 5000);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      clearInterval(intervalId);
    };
  }, [isTripActive, selectedBusId, isSecure]);

  const handleToggleTrip = async () => {
    if (!selectedBus || tripPending) return;
    setTripPending(true);
    setApiError('');

    const action = selectedBus.active ? 'stop' : 'start';
    try {
      const res = await fetch(`/api/buses/${selectedBus._id}/${action}`, {
        method: 'POST',
      });
      if (!res.ok) {
        throw new Error('Trip update failed');
      }
      const updatedBus = await res.json();
      setBuses((prev) =>
        prev.map((b) =>
          String(b._id) === String(updatedBus._id) ? updatedBus : b
        )
      );
    } catch {
      setApiError(t.apiTripError);
    } finally {
      setTripPending(false);
    }
  };

  const handleCrowdChange = (crowd) => {
    if (!selectedBusId) return;

    // Optimistic update + socket emit
    setBuses((prev) =>
      prev.map((b) =>
        String(b._id) === String(selectedBusId) ? { ...b, crowd } : b
      )
    );
    socket.emit('driver:crowd', { busId: selectedBusId, crowd });
  };

  const gpsErrorMessage = useMemo(() => {
    if (gpsErrorType === 'https') return t.gpsHttpsError;
    if (gpsErrorType === 'denied') return t.gpsPermissionDenied;
    if (gpsErrorType === 'unavailable') return t.gpsUnavailable;
    if (gpsErrorType === 'unsupported') return t.gpsUnsupported;
    return '';
  }, [gpsErrorType, t]);

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-xl mx-auto px-4 py-5 pb-10 space-y-5">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {t.driverConsole}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.driverSubtitle}</p>
        </div>

        {/* Non-HTTPS proactive banner */}
        {!isSecure && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 text-sm font-semibold"
          >
            ⚠️ {t.gpsHttpsError}
          </div>
        )}

        {/* Load Error */}
        {loadError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-rose-800">
              {t.fetchError}
            </span>
            <button
              type="button"
              onClick={fetchBuses}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-bold shrink-0 cursor-pointer"
            >
              {t.retry}
            </button>
          </div>
        )}

        {/* Bus selector + Trip control card */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
          <div>
            <label
              htmlFor="driver-bus-select"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2"
            >
              {t.selectBus}
            </label>
            <select
              id="driver-bus-select"
              value={selectedBusId}
              onChange={(e) => setSelectedBusId(e.target.value)}
              disabled={loadingBuses || buses.length === 0}
              className="w-full min-h-[54px] px-4 py-3 rounded-2xl border-2 border-slate-200 bg-slate-50 text-slate-900 font-extrabold text-lg focus:outline-none focus:border-sky-500 focus:bg-white transition-colors"
            >
              {buses.length === 0 ? (
                <option value="">
                  {loadingBuses ? t.loadingData : t.noBusesFound}
                </option>
              ) : (
                buses.map((bus) => (
                  <option key={bus._id} value={bus._id}>
                    🚌 {t.busPrefix} {bus.number} (
                    {bus.active ? t.busActiveTag : t.busIdleTag})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Trip Status Indicator */}
          <div
            className={`flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-bold ${
              isTripActive
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                className={`w-3 h-3 rounded-full ${
                  isTripActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {isTripActive ? t.tripLive : t.tripStopped}
            </span>
            {selectedBus && (
              <span className="font-extrabold">
                {t.busPrefix} {selectedBus.number}
              </span>
            )}
          </div>

          {apiError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold"
            >
              {apiError}
            </div>
          )}

          {/* Big Start / Stop Trip button */}
          <button
            type="button"
            onClick={handleToggleTrip}
            disabled={!selectedBus || tripPending}
            className={`w-full min-h-[64px] px-6 py-4 rounded-2xl font-black text-xl tracking-tight text-white shadow-lg transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer ${
              isTripActive
                ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/25'
                : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25'
            }`}
          >
            {tripPending
              ? isTripActive
                ? t.stopping
                : t.starting
              : isTripActive
              ? `⏹ ${t.stopTrip}`
              : `▶ ${t.startTrip}`}
          </button>
        </section>

        {/* 3 Huge Crowd Buttons */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
              {t.crowdTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.crowdTapHint}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {CROWD_KEYS.map((key) => {
              const isSelected = selectedBus?.crowd === key;
              const style = getCrowdStyle(key);
              const optionText = t.crowdOptions[key];

              return (
                <button
                  key={key}
                  type="button"
                  disabled={!selectedBus}
                  onClick={() => handleCrowdChange(key)}
                  aria-pressed={isSelected}
                  className={`min-h-[76px] px-4 py-3.5 rounded-2xl border-2 text-left sm:text-center flex sm:flex-col items-center justify-between sm:justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer ${
                    isSelected ? style.driverActive : style.driverIdle
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-3.5 h-3.5 rounded-full border border-white/60 ${style.dotClass}`}
                    />
                    <span className="text-lg font-black">{optionText.title}</span>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      isSelected ? 'opacity-95' : 'text-slate-500'
                    }`}
                  >
                    {optionText.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* GPS Status Card */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
              {t.gpsTitle}
            </h2>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                gpsStatus === 'active'
                  ? 'bg-emerald-100 text-emerald-800'
                  : gpsStatus === 'acquiring'
                  ? 'bg-sky-100 text-sky-800'
                  : gpsStatus === 'error'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {gpsStatus === 'active'
                ? t.live
                : gpsStatus === 'acquiring'
                ? t.connecting
                : gpsStatus === 'error'
                ? '!'
                : t.busIdleTag}
            </span>
          </div>

          {gpsStatus === 'error' && gpsErrorMessage ? (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-sm font-semibold"
            >
              {gpsErrorMessage}
            </div>
          ) : gpsStatus === 'active' && gpsInfo ? (
            <div className="space-y-2.5">
              <p className="text-sm font-bold text-emerald-700">
                ✓ {t.gpsActive}
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="text-slate-500 font-semibold">{t.gpsCoords}</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {gpsInfo.lat.toFixed(5)}, {gpsInfo.lng.toFixed(5)}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="text-slate-500 font-semibold">{t.gpsSpeed}</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {gpsInfo.speed} {t.speedUnit}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="text-slate-500 font-semibold">{t.gpsAccuracy}</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    ±{gpsInfo.accuracy} m
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="text-slate-500 font-semibold">{t.gpsLastSent}</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {lastSentAt ? lastSentAt.toLocaleTimeString() : '—'}
                  </div>
                </div>
              </div>
            </div>
          ) : gpsStatus === 'acquiring' ? (
            <div className="flex items-center gap-2.5 text-sm font-semibold text-sky-800 bg-sky-50 p-3.5 rounded-2xl border border-sky-200">
              <span className="w-4 h-4 border-2 border-sky-300 border-t-sky-700 rounded-full animate-spin" />
              <span>{t.gpsAcquiring}</span>
            </div>
          ) : (
            <p className="text-sm text-slate-500 font-medium">{t.gpsIdle}</p>
          )}
        </section>
      </div>
    </main>
  );
}
