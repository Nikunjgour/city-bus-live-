import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { socket } from '../lib/socket';

export default function Navbar() {
  const { toggleLang, t } = useLanguage();
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  const navLinkClass = ({ isActive }) =>
    [
      'min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center whitespace-nowrap',
      isActive
        ? 'bg-sky-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 active:bg-slate-200',
    ].join(' ');

  return (
    <header className="sticky top-0 z-[500] bg-white/95 backdrop-blur border-b border-slate-200 px-3 sm:px-4">
      <div className="max-w-5xl mx-auto h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center text-lg shrink-0 shadow-sm"
            aria-hidden="true"
          >
            🚌
          </span>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 text-sm sm:text-base leading-tight truncate">
              {t.brand}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  connected ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                }`}
              />
              <span>{connected ? t.live : t.offline}</span>
            </div>
          </div>
        </div>

        <nav className="flex items-center gap-1.5" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            {t.navPassenger}
          </NavLink>
          <NavLink to="/driver" className={navLinkClass}>
            {t.navDriver}
          </NavLink>
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t.toggleLangAria}
            className="min-h-[40px] min-w-[64px] px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-800 text-sm font-bold transition-colors cursor-pointer"
          >
            {t.toggleLangLabel}
          </button>
        </nav>
      </div>
    </header>
  );
}
