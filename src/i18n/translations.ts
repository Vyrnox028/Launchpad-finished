import { LanguageCode } from '../types/launchpad';

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español' },
  { code: 'fr', label: 'French', nativeLabel: 'Français' },
];

type TranslationDict = {
  appName: string;
  tagline: string;
  privacyPromise: string;
  navHome: string;
  navExplore: string;
  navCalendar: string;
  navMyEvents: string;
  navCollections: string;
  navSaved: string;
  navCommunities: string;
  navOrganisers: string;
  navLeaderboard: string;
  navInbox: string;
  navCompare: string;
  navResources: string;
  navHelp: string;
  navSettings: string;
  navProfile: string;
  navPortfolio: string;
  navWallet: string;
  navRewards: string;
  navAmbassador: string;
  navOrganiser: string;
  onboardingWelcomeTitle: string;
  onboardingWelcomeSubtitle: string;
  startOnboarding: string;
  quickDemo: string;
  step1Title: string;
  step1Subtitle: string;
  step2Title: string;
  step2Subtitle: string;
  step3Title: string;
  step3Subtitle: string;
  next: string;
  back: string;
  launchFeed: string;
  heroReadyPrefix: string;
  forYouFeed: string;
  closingSoon: string;
  trendingInCity: string;
  newToday: string;
  surpriseMe: string;
  howItWorks: string;
  searchPlaceholder: string;
  allCities: string;
  allInterests: string;
  sortBest: string;
  sortSoonest: string;
  sortNewest: string;
  freeOnly: string;
  thisWeekend: string;
  save: string;
  saved: string;
  compare: string;
  share: string;
  participate: string;
  alreadyRegistered: string;
  verifiedOrganiser: string;
  spotsLeft: string;
  registeredCount: string;
  copilotLabel: string;
  notificationsLabel: string;
  organiserStudio: string;
  emptyTitle: string;
  emptySubtitle: string;
  resetFilters: string;
  privacySettingsTitle: string;
  accessibilityTitle: string;
  offlineSavedNotice: string;
  continueBtn: string;
  backBtn: string;
  launchBtn: string;
  sortBestMatch: string;
  viewGrid: string;
  viewList: string;
  viewMap: string;
  safetyTitle: string;
  notificationsTitle: string;
  markAllRead: string;
  privacySectionTitle: string;
  growthPathTitle: string;
  matchSuffix: string;
  postOpportunity: string;
};

const EN: TranslationDict = {
  appName: 'Launchpad',
  tagline: 'Your next launch, minus the noise.',
  privacyPromise: 'Your personal info stays private.',
  navHome: 'Home',
  navExplore: 'Explore',
  navCalendar: 'Calendar',
  navMyEvents: 'My Events',
  navCollections: 'Collections',
  navSaved: 'Saved',
  navCommunities: 'Communities',
  navOrganisers: 'Organisers',
  navLeaderboard: 'Leaderboard',
  navInbox: 'Inbox',
  navCompare: 'Compare',
  navResources: 'Learn',
  navHelp: 'Help Center',
  navSettings: 'Settings',
  navProfile: 'Profile',
  navPortfolio: 'Portfolio',
  navWallet: 'Wallet',
  navRewards: 'Rewards Store',
  navAmbassador: 'Ambassador',
  navOrganiser: 'Organiser Studio',
  onboardingWelcomeTitle: 'Discover opportunities made for you.',
  onboardingWelcomeSubtitle:
    'Launchpad matches you with verified events, hackathons, workshops, and internships—while keeping your personal details private.',
  startOnboarding: 'Personalize My Launchpad',
  quickDemo: 'Preview Sample Feed',
  step1Title: 'What excites you?',
  step1Subtitle: 'Pick 2 or more interests to calibrate your personalized feed.',
  step2Title: 'What skills do you bring?',
  step2Subtitle: 'Select or add custom skills—we use these to explain every match.',
  step3Title: 'Preferences & City',
  step3Subtitle: 'Tell us how and where you want to participate.',
  next: 'Continue',
  back: 'Back',
  launchFeed: 'Launch My Feed',
  heroReadyPrefix: 'Ready for launch,',
  forYouFeed: 'Matched For You',
  closingSoon: 'Closing Soon',
  trendingInCity: 'Trending in',
  newToday: 'New Today',
  surpriseMe: 'Surprise me',
  howItWorks: 'How matching works',
  searchPlaceholder: 'Search opportunities, skills, or organisers...',
  allCities: 'All Cities',
  allInterests: 'All Interests',
  sortBest: 'Best match',
  sortSoonest: 'Soonest',
  sortNewest: 'Newest',
  freeOnly: 'Free only',
  thisWeekend: 'This weekend',
  save: 'Save',
  saved: 'Saved',
  compare: 'Compare',
  share: 'Share',
  participate: 'Participate & Register',
  alreadyRegistered: 'Registered',
  verifiedOrganiser: 'Verified',
  spotsLeft: 'spots left',
  registeredCount: 'registered',
  copilotLabel: 'NOVA AI',
  notificationsLabel: 'Notifications',
  organiserStudio: 'Organiser Studio',
  emptyTitle: 'No opportunities match these filters',
  emptySubtitle: 'Try clearing a filter or switching cities to discover more.',
  resetFilters: 'Reset filters',
  privacySettingsTitle: 'Privacy Controls',
  accessibilityTitle: 'Accessibility',
  offlineSavedNotice: 'Offline mode — showing your saved opportunities and tickets.',
  continueBtn: 'Continue',
  backBtn: 'Back',
  launchBtn: 'Launch My Feed',
  sortBestMatch: 'Best match',
  viewGrid: 'Grid',
  viewList: 'List',
  viewMap: 'Map',
  safetyTitle: 'Trust & Safety',
  notificationsTitle: 'Notifications',
  markAllRead: 'Mark all read',
  privacySectionTitle: 'Privacy Controls',
  growthPathTitle: 'Skill Growth Roadmap',
  matchSuffix: 'match',
  postOpportunity: 'Post Opportunity',
};

const HI: TranslationDict = {
  ...EN,
  tagline: 'आपका अगला कदम, बिना किसी शोर के।',
  privacyPromise: 'आपकी व्यक्तिगत जानकारी निजी रहती है।',
  navHome: 'होम',
  navExplore: 'खोजें',
  navCalendar: 'कैलेंडर',
  navMyEvents: 'मेरे इवेंट्स',
  navCollections: 'संग्रह',
  navSaved: 'सहेजे गए',
  navCommunities: 'समुदाय',
  navOrganisers: 'आयोजक',
  navLeaderboard: 'लीडरबोर्ड',
  navInbox: 'इनबॉक्स',
  navCompare: 'तुलना',
  navResources: 'सीखें',
  navHelp: 'सहायता',
  navSettings: 'सेटिंग्स',
  navProfile: 'प्रोफ़ाइल',
  navPortfolio: 'पोर्टफोलियो',
  navWallet: 'वॉलेट',
  navRewards: 'रिवॉर्ड्स स्टोर',
  navAmbassador: 'एंबेसडर',
  navOrganiser: 'आयोजक स्टूडियो',
  onboardingWelcomeTitle: 'अपने लिए बने अवसर खोजें।',
  onboardingWelcomeSubtitle:
    'Launchpad आपकी रुचियों के अनुसार सत्यापित इवेंट्स और कार्यशालाएँ दिखाता है—आपकी जानकारी निजी रखते हुए।',
  startOnboarding: 'प्रोफ़ाइल शुरू करें',
  quickDemo: 'डेमो फ़ीड देखें',
  step1Title: 'आपकी रुचियाँ क्या हैं?',
  step1Subtitle: 'अपना फ़ीड तैयार करने के लिए 2 या अधिक विषय चुनें।',
  step2Title: 'आपके कौशल क्या हैं?',
  step2Subtitle: 'कौशल चुनें या जोड़ें—हर मैच स्पष्ट रूप से समझाया जाएगा।',
  step3Title: 'प्राथमिकताएँ और शहर',
  step3Subtitle: 'बताएँ कि आप कहाँ और कैसे जुड़ना चाहते हैं।',
  next: 'आगे बढ़ें',
  back: 'पीछे',
  launchFeed: 'फ़ीड शुरू करें',
  heroReadyPrefix: 'उड़ान के लिए तैयार,',
  forYouFeed: 'आपके लिए चुने गए',
  closingSoon: 'जल्द बंद होने वाले',
  trendingInCity: 'आपके शहर में ट्रेंडिंग:',
  newToday: 'आज नए',
  surpriseMe: 'सरप्राइज़ पिक',
  howItWorks: 'मैच कैसे काम करता है',
  searchPlaceholder: 'अवसर, कौशल या आयोजक खोजें...',
  allCities: 'सभी शहर',
  allInterests: 'सभी विषय',
  sortBest: 'सर्वश्रेष्ठ मैच',
  sortSoonest: 'सबसे जल्दी',
  sortNewest: 'नवीनतम',
  freeOnly: 'केवल मुफ़्त',
  thisWeekend: 'इस सप्ताहांत',
  save: 'सहेजें',
  saved: 'सहेजा गया',
  compare: 'तुलना',
  share: 'साझा करें',
  participate: 'भाग लें और पंजीकरण करें',
  alreadyRegistered: 'पंजीकृत',
  verifiedOrganiser: 'सत्यापित',
  spotsLeft: 'सीटें शेष',
  registeredCount: 'पंजीकृत',
  copilotLabel: 'नोवा AI',
  notificationsLabel: 'सूचनाएँ',
  organiserStudio: 'आयोजक स्टूडियो',
  emptyTitle: 'इस फ़िल्टर से कोई अवसर नहीं मिला',
  emptySubtitle: 'अधिक अवसर देखने के लिए फ़िल्टर रीसेट करें।',
  resetFilters: 'फ़िल्टर रीसेट करें',
  privacySettingsTitle: 'गोपनीयता नियंत्रण',
  accessibilityTitle: 'सुगम्यता',
  offlineSavedNotice: 'ऑफ़लाइन मोड — आपके सहेजे गए अवसर दिख रहे हैं।',
  continueBtn: 'आगे बढ़ें',
  backBtn: 'पीछे',
  launchBtn: 'फ़ीड शुरू करें',
  sortBestMatch: 'सर्वश्रेष्ठ मैच',
  viewGrid: 'ग्रिड',
  viewList: 'सूची',
  viewMap: 'मैप',
  safetyTitle: 'विश्वास और सुरक्षा',
  notificationsTitle: 'सूचनाएँ',
  markAllRead: 'सभी पढ़ा हुआ चिह्नित करें',
  privacySectionTitle: 'गोपनीयता नियंत्रण',
  growthPathTitle: 'कौशल विकास रोडमैप',
  matchSuffix: 'मैच',
  postOpportunity: 'अवसर पोस्ट करें',
};

const MR: TranslationDict = {
  ...EN,
  navHome: 'मुख्यपृष्ठ',
  navExplore: 'शोधा',
  navCalendar: 'दिनदर्शिका',
  navMyEvents: 'माझे कार्यक्रम',
  navCollections: 'संग्रह',
  navSaved: 'जतन केलेले',
  navCommunities: 'समुदाय',
  navOrganisers: 'आयोजक',
  navLeaderboard: 'लीडरबोर्ड',
  navInbox: 'संदेश',
  navSettings: 'सेटिंग्ज',
  navProfile: 'प्रोफाइल',
  forYouFeed: 'तुमच्यासाठी जुळणारे',
  closingSoon: 'लवकरच बंद होणार',
  save: 'जतन करा',
  saved: 'जतन केले',
  participate: 'सहभागी व्हा',
  privacyPromise: 'तुमची वैयक्तिक माहिती खाजगी राहते.',
};

const TA: TranslationDict = {
  ...EN,
  navHome: 'முகப்பு',
  navExplore: 'தேடுக',
  navCalendar: 'நாள்காட்டி',
  navMyEvents: 'என் நிகழ்வுகள்',
  navCollections: 'தொகுப்புகள்',
  navSaved: 'சேமித்தது',
  navCommunities: 'சமூகங்கள்',
  navOrganisers: 'அமைப்பாளர்கள்',
  navLeaderboard: 'தரவரிசை',
  navInbox: 'அஞ்சல்',
  navSettings: 'அமைப்புகள்',
  navProfile: 'சுயவிவரம்',
  forYouFeed: 'உங்களுக்கான வாய்ப்புகள்',
  closingSoon: 'விரைவில் முடிவடைகிறது',
  save: 'சேமி',
  saved: 'சேமிக்கப்பட்டது',
  participate: 'பங்கேற்கவும்',
  privacyPromise: 'உங்கள் தனிப்பட்ட தகவல் பாதுகாப்பாக இருக்கும்.',
};

const BN: TranslationDict = {
  ...EN,
  navHome: 'হোম',
  navExplore: 'খুঁজুন',
  navCalendar: 'ক্যালেন্ডার',
  navMyEvents: 'আমার ইভেন্ট',
  navCollections: 'সংগ্রহ',
  navSaved: 'সংরক্ষিত',
  navCommunities: 'কমিউনিটি',
  navOrganisers: 'আয়োজক',
  navLeaderboard: 'লিডারবোর্ড',
  navInbox: 'ইনবক্স',
  navSettings: 'সেটিংস',
  navProfile: 'প্রোফাইল',
  forYouFeed: 'আপনার জন্য বাছাইকৃত',
  closingSoon: 'শীঘ্রই শেষ হচ্ছে',
  save: 'সংরক্ষণ',
  saved: 'সংরক্ষিত',
  participate: 'অংশগ্রহণ করুন',
  privacyPromise: 'আপনার ব্যক্তিগত তথ্য গোপন থাকে।',
};

const ES: TranslationDict = {
  ...EN,
  tagline: 'Tu próximo lanzamiento, sin el ruido.',
  privacyPromise: 'Tu información personal permanece privada.',
  navHome: 'Inicio',
  navExplore: 'Explorar',
  navCalendar: 'Calendario',
  navMyEvents: 'Mis Eventos',
  navCollections: 'Colecciones',
  navSaved: 'Guardados',
  navCommunities: 'Comunidades',
  navOrganisers: 'Organizadores',
  navLeaderboard: 'Clasificación',
  navInbox: 'Mensajes',
  navCompare: 'Comparar',
  navResources: 'Aprender',
  navHelp: 'Ayuda',
  navSettings: 'Ajustes',
  navProfile: 'Perfil',
  forYouFeed: 'Recomendado para ti',
  closingSoon: 'Cierra pronto',
  trendingInCity: 'Tendencia en',
  newToday: 'Nuevo hoy',
  surpriseMe: 'Sorpréndeme',
  save: 'Guardar',
  saved: 'Guardado',
  participate: 'Participar y registrarse',
  resetFilters: 'Restablecer filtros',
};

const FR: TranslationDict = {
  ...EN,
  tagline: 'Votre prochain projet, sans le bruit.',
  privacyPromise: 'Vos informations personnelles restent privées.',
  navHome: 'Accueil',
  navExplore: 'Explorer',
  navCalendar: 'Calendrier',
  navMyEvents: 'Mes Événements',
  navCollections: 'Collections',
  navSaved: 'Enregistrés',
  navCommunities: 'Communautés',
  navOrganisers: 'Organisateurs',
  navLeaderboard: 'Classement',
  navInbox: 'Messages',
  navCompare: 'Comparer',
  navResources: 'Apprendre',
  navHelp: 'Aide',
  navSettings: 'Paramètres',
  navProfile: 'Profil',
  forYouFeed: 'Sélectionné pour vous',
  closingSoon: 'Clôture bientôt',
  trendingInCity: 'Populaire à',
  newToday: 'Nouveau aujourd’hui',
  surpriseMe: 'Surprenez-moi',
  save: 'Enregistrer',
  saved: 'Enregistré',
  participate: 'Participer & s’inscrire',
  resetFilters: 'Réinitialiser',
};

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  en: EN,
  hi: HI,
  mr: MR,
  ta: TA,
  bn: BN,
  es: ES,
  fr: FR,
};

export type TranslationKey = keyof TranslationDict;

export function t(lang: LanguageCode, key: TranslationKey): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key];
}
