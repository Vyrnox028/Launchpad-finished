import {
  DifficultyLevel,
  Opportunity,
  OpportunityAgendaItem,
  OpportunityFaq,
  OpportunityReview,
  OpportunitySpeaker,
} from '../types/launchpad';

const SPEAKER_POOL: OpportunitySpeaker[] = [
  { name: 'Ananya Rao', role: 'Principal Product Architect', org: 'CivicLabs India', initials: 'AR' },
  { name: 'Rohan Kulkarni', role: 'Staff Design Technologist', org: 'StudioK', initials: 'RK' },
  { name: 'Meera Iyer', role: 'Community Lead', org: 'OpenBuilders', initials: 'MI' },
  { name: 'Vikramjit Sen', role: 'Applied AI Mentor', org: 'LaunchGuild', initials: 'VS' },
  { name: 'Zoya Merchant', role: 'Creative Director', org: 'Bandra Collective', initials: 'ZM' },
];

export function enrichOpportunity(opp: Opportunity): Opportunity {
  const seed = opp.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const difficulty: DifficultyLevel =
    opp.difficulty ||
    (opp.beginnerFriendly ? 'beginner' : seed % 3 === 0 ? 'advanced' : 'intermediate');

  const durationHours =
    opp.durationHours ||
    (opp.eventType === 'hackathon'
      ? 24
      : opp.eventType === 'internship'
      ? 40
      : opp.eventType === 'workshop'
      ? 3
      : opp.eventType === 'volunteering'
      ? 4
      : 2);

  const teamFormat: 'solo' | 'team' | 'both' =
    opp.teamFormat ||
    (opp.eventType === 'hackathon'
      ? 'team'
      : opp.eventType === 'internship'
      ? 'solo'
      : 'both');

  const certificateOffered =
    opp.certificateOffered !== undefined
      ? opp.certificateOffered
      : opp.eventType !== 'meetup';

  const tags = opp.tags && opp.tags.length > 0
    ? opp.tags
    : [
        opp.beginnerFriendly ? 'Beginner friendly' : 'Skill builder',
        certificateOffered ? 'Certificate' : 'Networking',
        opp.isFree ? 'Zero fee' : 'Funded perks',
        teamFormat === 'team' ? 'Team sprint' : 'Solo welcome',
      ];

  const agenda: OpportunityAgendaItem[] =
    opp.agenda && opp.agenda.length > 0
      ? opp.agenda
      : [
          {
            time: '09:30 AM',
            title: 'Privacy Check-In & Welcome Circle',
            detail: 'QR pass scan using only your chosen display name—no phone number printed on badges.',
          },
          {
            time: '10:15 AM',
            title: `Deep Dive: ${opp.category} Craft & Setup`,
            detail: `Interactive kickoff covering ${opp.requiredSkills.slice(0, 2).join(' & ') || 'core tools'} with live mentors.`,
          },
          {
            time: '01:00 PM',
            title: 'Hands-On Build / Collaboration Block',
            detail: `Work ${teamFormat === 'team' ? 'with a 2–4 person squad' : 'alongside peers'} with real-time feedback.`,
          },
          {
            time: '04:00 PM',
            title: 'Live Showcase, Reviews & Certificates',
            detail: 'Share demos, connect opt-in links, and unlock your verified attendance badge.',
          },
        ];

  const speakers: OpportunitySpeaker[] =
    opp.speakers && opp.speakers.length > 0
      ? opp.speakers
      : [
          SPEAKER_POOL[seed % SPEAKER_POOL.length],
          SPEAKER_POOL[(seed + 2) % SPEAKER_POOL.length],
        ];

  const reviews: OpportunityReview[] =
    opp.reviews && opp.reviews.length > 0
      ? opp.reviews
      : [
          {
            id: `rev-${opp.id}-1`,
            author: 'Siddharth N.',
            rating: 5,
            comment: `Super welcoming ${opp.category.toLowerCase()} crowd! Loved that my contact details stayed hidden until I opted in.`,
            dateLabel: 'Last month',
          },
          {
            id: `rev-${opp.id}-2`,
            author: 'Priya K.',
            rating: 4.8,
            comment: 'Well-paced agenda, helpful mentors, and practical takeaways I immediately put in my portfolio.',
            dateLabel: '2 months ago',
          },
        ];

  const faqs: OpportunityFaq[] =
    opp.faqs && opp.faqs.length > 0
      ? opp.faqs
      : [
          {
            q: 'Do I need to share my email or phone to attend?',
            a: 'No. Launchpad issues a QR pass tied to your chosen handle. You control whether email or phone is shared.',
          },
          {
            q: 'Can beginners join even if I am missing a listed skill?',
            a: opp.beginnerFriendly
              ? 'Yes! First-timers are warmly welcomed and mentors provide starter guides at kickoff.'
              : 'Yes—check the Skill Gap prep tips above to brush up in 20 minutes beforehand.',
          },
          {
            q: 'What happens if plans change?',
            a: 'You can cancel your RSVP anytime from My Events so your spot opens up for another community member.',
          },
        ];

  return {
    ...opp,
    difficulty,
    durationHours,
    teamFormat,
    certificateOffered,
    tags,
    agenda,
    speakers,
    reviews,
    faqs,
    organiser: {
      ...opp.organiser,
      website: opp.organiser.website || `https://launchpad.community/org/${opp.organiser.id}`,
      responseTime: opp.organiser.responseTime || 'Replies within ~2 hrs',
    },
  };
}
