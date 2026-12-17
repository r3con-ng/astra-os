import { useSettingsStore } from './settingsStore';

/**
 * Lightweight shell dictionary. App content is English-first for now, which is
 * stated openly in Settings → Language.
 */
const DICTIONARY: Record<string, { en: string; hi: string }> = {
  'lock.welcome': { en: 'Welcome back, Student', hi: 'वापसी पर स्वागत है, विद्यार्थी' },
  'lock.hint': { en: 'Click anywhere or press Enter to unlock', hi: 'अनलॉक करने के लिए कहीं क्लिक करें या Enter दबाएँ' },
  'lock.unlock': { en: 'Unlock demo', hi: 'डेमो अनलॉक करें' },
  'lock.demo': { en: 'Browser simulation — nothing here changes your device.', hi: 'ब्राउज़र सिमुलेशन — यह आपके डिवाइस को नहीं बदलता।' },
  'panel.activities': { en: 'Workspaces', hi: 'कार्यक्षेत्र' },
  'panel.astra': { en: 'Astra menu', hi: 'आस्ट्रा मेनू' },
  'panel.lock': { en: 'Lock demo', hi: 'डेमो लॉक करें' },
  'panel.restart': { en: 'Restart demo', hi: 'डेमो पुनः आरंभ करें' },
  'panel.quick': { en: 'Quick settings', hi: 'त्वरित सेटिंग्स' },
  'panel.notifications': { en: 'Notifications', hi: 'सूचनाएँ' },
  'panel.immersive': { en: 'Fullscreen', hi: 'पूर्ण स्क्रीन' },
  'panel.calendar': { en: 'Calendar', hi: 'कैलेंडर' },
  'panel.sim': { en: 'Browser simulation', hi: 'ब्राउज़र सिमुलेशन' },
  'launcher.title': { en: 'Applications', hi: 'अनुप्रयोग' },
  'launcher.search': { en: 'Search apps — try “notes” or “python”', hi: 'ऐप्स खोजें — “नोट्स” या “पाइथन” आज़माएँ' },
  'launcher.empty': { en: 'Nothing matched that search.', hi: 'इस खोज से कुछ मेल नहीं खाया।' },
  'launcher.recent': { en: 'Recently used', hi: 'हाल में उपयोग किए' },
  'launcher.hint': { en: '↑↓ browse · Enter open · Esc close', hi: '↑↓ चुनें · Enter खोलें · Esc बंद करें' },
  'launcher.all': { en: 'All apps', hi: 'सभी ऐप्स' },
  'launcher.site': { en: 'Back to site', hi: 'साइट पर लौटें' },
  'launcher.education': { en: 'Education', hi: 'शिक्षा' },
  'launcher.productivity': { en: 'Productivity', hi: 'उत्पादकता' },
  'launcher.system': { en: 'System', hi: 'सिस्टम' },
  'launcher.utilities': { en: 'Utilities', hi: 'उपयोगिताएँ' },
  'dock.showDesktop': { en: 'Show desktop', hi: 'डेस्कटॉप दिखाएँ' },
  'dock.overview': { en: 'Workspaces', hi: 'कार्यक्षेत्र' },
  'dock.launcher': { en: 'Open launcher', hi: 'लॉन्चर खोलें' },
  'dock.pin': { en: 'Pin to dock', hi: 'डॉक में पिन करें' },
  'dock.unpin': { en: 'Remove from dock', hi: 'डॉक से हटाएँ' },
  'dock.close': { en: 'Close window', hi: 'विंडो बंद करें' },
  'dock.minimize': { en: 'Minimize', hi: 'छोटा करें' },
  'dock.open': { en: 'Open', hi: 'खोलें' },
  'quick.title': { en: 'Quick settings', hi: 'त्वरित सेटिंग्स' },
  'quick.wifi': { en: 'Wi-Fi', hi: 'वाई-फ़ाई' },
  'quick.bluetooth': { en: 'Bluetooth', hi: 'ब्लूटूथ' },
  'quick.nightLight': { en: 'Night light', hi: 'रात की रोशनी' },
  'quick.motion': { en: 'Reduce motion', hi: 'गति कम करें' },
  'quick.brightness': { en: 'Brightness', hi: 'चमक' },
  'quick.volume': { en: 'Volume', hi: 'आवाज़' },
  'quick.simNote': { en: 'Toggles are simulated and only affect this demo.', hi: 'टॉगल केवल अनुकरण हैं और इस डेमो को प्रभावित करते हैं।' },
  'quick.openSettings': { en: 'All settings', hi: 'सभी सेटिंग्स' },
  'quick.editWallpaper': { en: 'Change wallpaper', hi: 'वॉलपेपर बदलें' },
  'notif.title': { en: 'Notifications', hi: 'सूचनाएँ' },
  'notif.markAll': { en: 'Mark all read', hi: 'सभी पढ़ी हुई चिह्नित करें' },
  'notif.clear': { en: 'Clear', hi: 'साफ़ करें' },
  'notif.empty': { en: 'You are all caught up.', hi: 'अभी कोई नई सूचना नहीं है।' },
  'overview.title': { en: 'Workspaces', hi: 'कार्यक्षेत्र' },
  'overview.hint': { en: 'Select a workspace to switch. Windows stay in their own space.', hi: 'बदलने के लिए कार्यक्षेत्र चुनें। विंडो अपने स्थान पर रहती हैं।' },
  'switcher.title': { en: 'Switch windows', hi: 'विंडो बदलें' },
  'calendar.today': { en: 'Today', hi: 'आज' },
  'settings.title': { en: 'Settings', hi: 'सेटिंग्स' },
  'settings.appearance': { en: 'Appearance', hi: 'दिखावट' },
  'settings.desktop': { en: 'Desktop & dock', hi: 'डेस्कटॉप और डॉक' },
  'settings.language': { en: 'Language & clock', hi: 'भाषा और घड़ी' },
  'settings.accessibility': { en: 'Accessibility', hi: 'सुगम्यता' },
  'settings.privacy': { en: 'Privacy & data', hi: 'निजता और डेटा' },
  'settings.about': { en: 'About demo', hi: 'डेमो के बारे में' },
  'common.close': { en: 'Close', hi: 'बंद करें' },
  'common.cancel': { en: 'Cancel', hi: 'रद्द करें' },
  'common.save': { en: 'Save', hi: 'सहेजें' },
  'common.back': { en: 'Back', hi: 'वापस' },
};

const APP_NAME_HI: Record<string, string> = {
  files: 'फ़ाइलें',
  terminal: 'टर्मिनल',
  notes: 'नोट्स',
  education: 'शिक्षा',
  planner: 'योजना',
  browser: 'ब्राउज़र',
  software: 'सॉफ़्टवेयर',
  media: 'मीडिया',
  settings: 'सेटिंग्स',
  assistant: 'सहायक',
  about: 'आस्ट्रा के बारे में',
};

export function translate(locale: 'en' | 'hi', key: string): string {
  const entry = DICTIONARY[key];
  if (!entry) return key;
  return entry[locale] ?? entry.en;
}

export function useI18n() {
  const locale = useSettingsStore((state) => state.locale);
  return {
    locale,
    t: (key: string) => translate(locale, key),
    appName: (appId: string, fallback: string) => (locale === 'hi' ? (APP_NAME_HI[appId] ?? fallback) : fallback),
  };
}
