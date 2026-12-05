export const CROWD_STYLES = {
  low: {
    hex: '#16a34a',
    textHex: '#ffffff',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dotClass: 'bg-emerald-500',
    markerBg: 'bg-emerald-600 text-white border-white',
    driverActive:
      'bg-emerald-600 text-white border-emerald-700 shadow-lg shadow-emerald-600/25 ring-4 ring-emerald-200',
    driverIdle:
      'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50',
  },
  medium: {
    hex: '#eab308',
    textHex: '#0f172a',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    dotClass: 'bg-amber-400',
    markerBg: 'bg-amber-400 text-slate-950 border-white',
    driverActive:
      'bg-amber-400 text-slate-950 border-amber-500 shadow-lg shadow-amber-400/30 ring-4 ring-amber-200',
    driverIdle:
      'bg-white text-amber-900 border-amber-200 hover:bg-amber-50',
  },
  full: {
    hex: '#dc2626',
    textHex: '#ffffff',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    dotClass: 'bg-rose-500',
    markerBg: 'bg-rose-600 text-white border-white',
    driverActive:
      'bg-rose-600 text-white border-rose-700 shadow-lg shadow-rose-600/25 ring-4 ring-rose-200',
    driverIdle:
      'bg-white text-rose-800 border-rose-200 hover:bg-rose-50',
  },
};

export function getCrowdStyle(crowd) {
  return CROWD_STYLES[crowd] || CROWD_STYLES.low;
}
