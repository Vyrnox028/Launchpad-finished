import { BadgeDefinition, CityInfo, EventType, InterestCategory, LaunchPerk } from '../types/launchpad';

export interface CategoryMeta {
  id: InterestCategory;
  labelHi: string;
  gradientFrom: string;
  gradientTo: string;
  pinColor: string;
  accentHex: string;
  iconName:
    | 'Cpu'
    | 'Palette'
    | 'Music'
    | 'Trophy'
    | 'Briefcase'
    | 'HeartHandshake'
    | 'Brush'
    | 'Atom'
    | 'Gamepad2'
    | 'PenTool'
    | 'Camera'
    | 'Rocket';
}

export const INTEREST_CATEGORIES: CategoryMeta[] = [
  {
    id: 'Tech',
    labelHi: 'टेक',
    gradientFrom: '#7C3AED',
    gradientTo: '#22D3EE',
    pinColor: '#22D3EE',
    accentHex: '#22D3EE',
    iconName: 'Cpu',
  },
  {
    id: 'Design',
    labelHi: 'डिज़ाइन',
    gradientFrom: '#EC4899',
    gradientTo: '#F97316',
    pinColor: '#EC4899',
    accentHex: '#EC4899',
    iconName: 'Palette',
  },
  {
    id: 'Music',
    labelHi: 'संगीत',
    gradientFrom: '#8B5CF6',
    gradientTo: '#EC4899',
    pinColor: '#A855F7',
    accentHex: '#A855F7',
    iconName: 'Music',
  },
  {
    id: 'Sports',
    labelHi: 'खेल',
    gradientFrom: '#10B981',
    gradientTo: '#2DD4BF',
    pinColor: '#2DD4BF',
    accentHex: '#2DD4BF',
    iconName: 'Trophy',
  },
  {
    id: 'Business',
    labelHi: 'बिज़नेस',
    gradientFrom: '#3B82F6',
    gradientTo: '#2DD4BF',
    pinColor: '#3B82F6',
    accentHex: '#3B82F6',
    iconName: 'Briefcase',
  },
  {
    id: 'Volunteering',
    labelHi: 'स्वयंसेवा',
    gradientFrom: '#14B8A6',
    gradientTo: '#84CC16',
    pinColor: '#14B8A6',
    accentHex: '#14B8A6',
    iconName: 'HeartHandshake',
  },
  {
    id: 'Art',
    labelHi: 'कला',
    gradientFrom: '#F43F5E',
    gradientTo: '#FACC15',
    pinColor: '#F43F5E',
    accentHex: '#F43F5E',
    iconName: 'Brush',
  },
  {
    id: 'Science',
    labelHi: 'विज्ञान',
    gradientFrom: '#06B6D4',
    gradientTo: '#6366F1',
    pinColor: '#06B6D4',
    accentHex: '#06B6D4',
    iconName: 'Atom',
  },
  {
    id: 'Gaming',
    labelHi: 'गेमिंग',
    gradientFrom: '#9333EA',
    gradientTo: '#38BDF8',
    pinColor: '#9333EA',
    accentHex: '#9333EA',
    iconName: 'Gamepad2',
  },
  {
    id: 'Writing',
    labelHi: 'लेखन',
    gradientFrom: '#F59E0B',
    gradientTo: '#EC4899',
    pinColor: '#F59E0B',
    accentHex: '#F59E0B',
    iconName: 'PenTool',
  },
  {
    id: 'Photography',
    labelHi: 'फोटोग्राफी',
    gradientFrom: '#F97316',
    gradientTo: '#FACC15',
    pinColor: '#F97316',
    accentHex: '#F97316',
    iconName: 'Camera',
  },
  {
    id: 'Entrepreneurship',
    labelHi: 'उद्यमिता',
    gradientFrom: '#7C3AED',
    gradientTo: '#F97316',
    pinColor: '#7C3AED',
    accentHex: '#7C3AED',
    iconName: 'Rocket',
  },
];

export const CATEGORY_MAP: Record<InterestCategory, CategoryMeta> = INTEREST_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<InterestCategory, CategoryMeta>
);

export const EVENT_TYPES: { id: EventType; label: string; labelHi: string }[] = [
  { id: 'workshop', label: 'Workshop', labelHi: 'कार्यशाला' },
  { id: 'hackathon', label: 'Hackathon', labelHi: 'हैकथॉन' },
  { id: 'internship', label: 'Internship', labelHi: 'इंटर्नशिप' },
  { id: 'competition', label: 'Competition', labelHi: 'प्रतियोगिता' },
  { id: 'meetup', label: 'Meetup', labelHi: 'मीटअप' },
  { id: 'volunteering', label: 'Volunteering', labelHi: 'स्वयंसेवा' },
];

export const SUGGESTED_SKILLS: string[] = [
  'React',
  'TypeScript',
  'Python',
  'Figma',
  'UI/UX Design',
  'Product Strategy',
  'Public Speaking',
  'Data Analysis',
  'Audio Production',
  'Photography',
  'Content Writing',
  'Community Building',
  'Project Management',
  'Video Editing',
  'Machine Learning',
  'Illustration',
  '3D Modeling',
  'Unity / Unreal',
  'Financial Modeling',
  'Pitching',
  'Sustainability',
  'Event Operations',
  'Prompt Engineering',
  'Motion Graphics',
];

export const CITIES: CityInfo[] = [
  { name: 'Bengaluru', country: 'India', lat: 12.9716, lng: 77.5946 },
  { name: 'Mumbai', country: 'India', lat: 19.076, lng: 72.8777 },
  { name: 'Delhi NCR', country: 'India', lat: 28.6139, lng: 77.209 },
  { name: 'Hyderabad', country: 'India', lat: 17.385, lng: 78.4867 },
  { name: 'Pune', country: 'India', lat: 18.5204, lng: 73.8567 },
  { name: 'Chennai', country: 'India', lat: 13.0827, lng: 80.2707 },
  { name: 'Kolkata', country: 'India', lat: 22.5726, lng: 88.3639 },
  { name: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198 },
  { name: 'London', country: 'UK', lat: 51.5072, lng: -0.1276 },
  { name: 'San Francisco', country: 'USA', lat: 37.7749, lng: -122.4194 },
  { name: 'Berlin', country: 'Germany', lat: 52.52, lng: 13.405 },
  { name: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503 },
];

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-liftoff',
    name: 'First Liftoff',
    nameHi: 'पहली उड़ान',
    description: 'Completed your Launchpad profile & preferences',
    descriptionHi: 'प्रोफ़ाइल और प्राथमिकताएँ पूरी कीं',
    pointsRequired: 50,
    iconName: 'Rocket',
  },
  {
    id: 'explorer',
    name: 'City Explorer',
    nameHi: 'सिटी एक्सप्लोरर',
    description: 'Saved or viewed 3+ opportunities across your city',
    descriptionHi: '3+ अवसर सहेजे या देखे',
    pointsRequired: 90,
    iconName: 'Compass',
  },
  {
    id: 'action-taker',
    name: 'Launch Ready',
    nameHi: 'लॉन्च रेडी',
    description: 'Registered for your first verified opportunity',
    descriptionHi: 'अपने पहले सत्यापित अवसर के लिए पंजीकरण किया',
    pointsRequired: 140,
    iconName: 'CalendarCheck',
  },
  {
    id: 'community-star',
    name: 'Community Star',
    nameHi: 'कम्युनिटी स्टार',
    description: 'Reached 220+ Launch Points exploring & joining events',
    descriptionHi: '220+ लॉन्च पॉइंट्स हासिल किए',
    pointsRequired: 220,
    iconName: 'Award',
  },
  {
    id: 'privacy-guardian',
    name: 'Privacy Pro',
    nameHi: 'प्राइवेसी प्रो',
    description: 'Reviewed privacy sharing controls before registering',
    descriptionHi: 'पंजीकरण से पहले प्राइवेसी नियंत्रण जाँचे',
    pointsRequired: 100,
    iconName: 'ShieldCheck',
  },
];

export const LAUNCH_PERKS: LaunchPerk[] = [
  {
    id: 'radar-boost',
    name: 'Super-Match Radar',
    nameHi: 'सुपर-मैच रडार',
    description:
      'Unlocks the Hidden Gems & Skill-Stretch Spotlight row on your Home page with tailored career growth picks.',
    descriptionHi:
      'आपके होम पेज पर छिपे हुए रत्न और कौशल-वृद्धि अनुभाग को अनलॉक करता है।',
    cost: 40,
    repeatable: false,
  },
  {
    id: 'priority-pass',
    name: 'Priority Registration Pass',
    nameHi: 'प्राथमिकता पंजीकरण पास',
    description:
      'Fast-track your registration on filling-up events and mark your application as Priority in the organiser log.',
    descriptionHi:
      'जल्द भरने वाले इवेंट में तेज़ पंजीकरण और आयोजक सूची में प्राथमिकता टैग।',
    cost: 50,
    repeatable: true,
  },
  {
    id: 'skill-spotlight',
    name: 'Verified Skill Spotlight',
    nameHi: 'कौशल स्पॉटलाइट',
    description:
      'Highlights your matched skills prominently when applying to selective internships and hackathons.',
    descriptionHi:
      'इंटर्नशिप और हैकथॉन में आवेदन करते समय आपके शीर्ष कौशल को प्रमुखता से दिखाता है।',
    cost: 60,
    repeatable: false,
  },
  {
    id: 'fee-discount',
    name: '20% Paid Event Pass',
    nameHi: '20% इवेंट शुल्क छूट पास',
    description:
      'Applies an automatic 20% Launchpad community discount to paid workshops, jams, and competitions.',
    descriptionHi:
      'सशुल्क कार्यशालाओं और प्रतियोगिताओं पर स्वतः 20% की छूट लागू करता है।',
    cost: 80,
    repeatable: false,
  },
];

