export const LANG_STORAGE_KEY = 'citybus_lang';

export const translations = {
  en: {
    brand: 'CityBus Live',
    navPassenger: 'Passenger',
    navDriver: 'Driver',
    toggleLangLabel: 'हिंदी',
    toggleLangAria: 'Switch language to Hindi',
    live: 'Live',
    offline: 'Offline',
    connecting: 'Connecting...',

    // Passenger page
    loadingData: 'Loading live buses and routes...',
    fetchError: 'Unable to load bus data. Check connection and retry.',
    retry: 'Retry',
    noActiveBuses: 'No active buses right now',
    noActiveBusesHint: 'Buses will appear live as soon as a driver starts a trip.',
    activeBusSingular: 'active bus',
    activeBusPlural: 'active buses',
    selectStop: 'Select Your Stop',
    nearestBus: 'Nearest Bus',
    min: 'min',
    arrivingNow: 'Arriving',
    busPrefix: 'Bus',
    kmAway: 'km away',
    otherBuses: 'Other Active Buses',
    noOtherBuses: 'No other active buses right now',
    recenterMap: 'Center',
    expandSheet: 'Show all buses',
    collapseSheet: 'Minimize',
    stopLabel: 'Stop',
    speedUnit: 'km/h',
    crowdShort: {
      low: 'Khali',
      medium: 'Medium',
      full: 'Full',
    },
    crowdLong: {
      low: 'Khali · Seats Available',
      medium: 'Medium Crowd',
      full: 'Full · No Seats',
    },

    // Driver page
    driverConsole: 'Driver Console',
    driverSubtitle: 'Broadcast live GPS location and crowd level to passengers',
    selectBus: 'Select Your Bus',
    noBusesFound: 'No buses available in database',
    busActiveTag: 'Active',
    busIdleTag: 'Off duty',
    startTrip: 'Start Trip',
    stopTrip: 'Stop Trip',
    starting: 'Starting...',
    stopping: 'Stopping...',
    tripLive: 'Trip is Live',
    tripStopped: 'Trip Not Started',
    crowdTitle: 'Crowd Level',
    crowdTapHint: 'Tap to update passengers immediately',
    crowdOptions: {
      low: { title: 'Khali', desc: 'Low · Seats empty' },
      medium: { title: 'Medium', desc: 'Moderate crowd' },
      full: { title: 'Full', desc: 'Packed · Standing only' },
    },
    gpsTitle: 'GPS Status',
    gpsIdle: 'GPS standby — press Start Trip to share location',
    gpsAcquiring: 'Waiting for GPS signal...',
    gpsActive: 'Sharing live GPS every 5 sec',
    gpsCoords: 'Coordinates',
    gpsSpeed: 'Speed',
    gpsLastSent: 'Last sent',
    gpsAccuracy: 'Accuracy',
    gpsHttpsError:
      'Location access requires HTTPS (or localhost). Open this page over HTTPS to broadcast GPS.',
    gpsPermissionDenied:
      'Location permission denied. Enable location access in browser settings and retry.',
    gpsUnavailable:
      'GPS signal unavailable or timed out. Ensure device GPS is turned on.',
    gpsUnsupported: 'Geolocation is not supported on this device/browser.',
    apiTripError: 'Failed to update trip status. Please check server connection.',
  },
  hi: {
    brand: 'सिटीबस लाइव',
    navPassenger: 'यात्री',
    navDriver: 'ड्राइवर',
    toggleLangLabel: 'English',
    toggleLangAria: 'भाषा बदलकर अंग्रेज़ी करें',
    live: 'लाइव',
    offline: 'ऑफ़लाइन',
    connecting: 'कनेक्ट हो रहा है...',

    // Passenger page
    loadingData: 'लाइव बसें और रूट लोड हो रहे हैं...',
    fetchError: 'बस डेटा लोड नहीं हो सका। कनेक्शन जांचें और पुनः प्रयास करें।',
    retry: 'पुनः प्रयास करें',
    noActiveBuses: 'अभी कोई बस सक्रिय नहीं है',
    noActiveBusesHint: 'ड्राइवर द्वारा ट्रिप शुरू करते ही बसें यहाँ लाइव दिखेंगी।',
    activeBusSingular: 'सक्रिय बस',
    activeBusPlural: 'सक्रिय बसें',
    selectStop: 'अपना स्टॉप चुनें',
    nearestBus: 'सबसे नज़दीकी बस',
    min: 'मिनट',
    arrivingNow: 'पहुँच रही है',
    busPrefix: 'बस',
    kmAway: 'किमी दूर',
    otherBuses: 'अन्य सक्रिय बसें',
    noOtherBuses: 'अभी कोई अन्य सक्रिय बस नहीं है',
    recenterMap: 'केंद्रित करें',
    expandSheet: 'सभी बसें देखें',
    collapseSheet: 'छोटा करें',
    stopLabel: 'स्टॉप',
    speedUnit: 'किमी/घंटा',
    crowdShort: {
      low: 'खाली',
      medium: 'मध्यम',
      full: 'भरी हुई',
    },
    crowdLong: {
      low: 'खाली · सीटें उपलब्ध',
      medium: 'मध्यम भीड़',
      full: 'भरी हुई · जगह नहीं',
    },

    // Driver page
    driverConsole: 'ड्राइवर कंसोल',
    driverSubtitle: 'यात्रियों के साथ लाइव GPS लोकेशन और भीड़ की स्थिति साझा करें',
    selectBus: 'अपनी बस चुनें',
    noBusesFound: 'डेटाबेस में कोई बस नहीं मिली',
    busActiveTag: 'चालू',
    busIdleTag: 'बंद',
    startTrip: 'ट्रिप शुरू करें',
    stopTrip: 'ट्रिप बंद करें',
    starting: 'शुरू हो रहा है...',
    stopping: 'बंद हो रहा है...',
    tripLive: 'ट्रिप लाइव है',
    tripStopped: 'ट्रिप शुरू नहीं हुई',
    crowdTitle: 'बस में भीड़ का स्तर',
    crowdTapHint: 'यात्रियों को तुरंत अपडेट करने के लिए टैप करें',
    crowdOptions: {
      low: { title: 'खाली', desc: 'कम भीड़ · सीटें खाली' },
      medium: { title: 'मध्यम', desc: 'सामान्य भीड़' },
      full: { title: 'भरी हुई', desc: 'पूरी भरी · केवल खड़े होने की जगह' },
    },
    gpsTitle: 'GPS स्थिति',
    gpsIdle: 'GPS तैयार — लोकेशन साझा करने के लिए ट्रिप शुरू करें दबाएं',
    gpsAcquiring: 'GPS सिग्नल खोजा जा रहा है...',
    gpsActive: 'हर 5 सेकंड में लाइव GPS साझा हो रहा है',
    gpsCoords: 'लोकेशन',
    gpsSpeed: 'गति',
    gpsLastSent: 'अंतिम अपडेट',
    gpsAccuracy: 'सटीकता',
    gpsHttpsError:
      'लोकेशन साझा करने के लिए HTTPS (या localhost) आवश्यक है। कृपया इस पेज को HTTPS पर खोलें।',
    gpsPermissionDenied:
      'लोकेशन की अनुमति अस्वीकार कर दी गई है। कृपया ब्राउज़र सेटिंग्स में लोकेशन चालू करें।',
    gpsUnavailable:
      'GPS सिग्नल नहीं मिल रहा है। कृपया सुनिश्चित करें कि डिवाइस का GPS चालू है।',
    gpsUnsupported: 'यह ब्राउज़र या डिवाइस GPS लोकेशन का समर्थन नहीं करता है।',
    apiTripError: 'ट्रिप स्थिति अपडेट नहीं हो सकी। कृपया सर्वर कनेक्शन जांचें।',
  },
};

export function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors in restricted environments
  }
  return 'en';
}
