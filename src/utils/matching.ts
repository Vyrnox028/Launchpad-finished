import { CITIES } from '../data/categories';
import { Opportunity, OpportunityMatch, UserProfile, UserRank } from '../types/launchpad';

const CITY_LOOKUP = new Map(CITIES.map((c) => [c.name.toLowerCase(), c]));

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Transparent AI Match Engine
 * Weights: Interests (40%), Skills (30%), City/Distance (15%), Preferences (15%)
 */
export function scoreOpportunity(opp: Opportunity, profile: UserProfile): OpportunityMatch {
  const userInterests = new Set(profile.interests);
  const userSkillsLower = new Set(profile.skills.map((s) => s.trim().toLowerCase()));

  // 1. Interests (40 pts)
  let interestsPts = 12; // baseline discovery floor
  const directInterestMatch = userInterests.has(opp.category);
  if (directInterestMatch) {
    interestsPts = 40;
  } else {
    // Soft affinity bridges between related domains
    const affinities: Record<string, string[]> = {
      Tech: ['Science', 'Design', 'Gaming', 'Entrepreneurship'],
      Design: ['Art', 'Tech', 'Photography', 'Writing'],
      Entrepreneurship: ['Business', 'Tech', 'Design'],
      Business: ['Entrepreneurship', 'Tech'],
      Music: ['Art', 'Photography'],
      Art: ['Design', 'Photography', 'Writing', 'Music'],
      Photography: ['Art', 'Design', 'Writing'],
      Science: ['Tech', 'Volunteering'],
      Volunteering: ['Sports', 'Science'],
      Writing: ['Art', 'Design', 'Business'],
      Gaming: ['Tech', 'Design', 'Art'],
      Sports: ['Volunteering'],
    };
    const related = affinities[opp.category] || [];
    if (related.some((r) => userInterests.has(r as never))) {
      interestsPts = 26;
    }
  }

  // 2. Skills (30 pts)
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  for (const reqSkill of opp.requiredSkills) {
    const lower = reqSkill.toLowerCase();
    const isMatched =
      userSkillsLower.has(lower) ||
      Array.from(userSkillsLower).some((us) => lower.includes(us) || us.includes(lower));
    if (isMatched) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  let skillsPts = 15;
  if (opp.requiredSkills.length > 0) {
    const ratio = matchedSkills.length / opp.requiredSkills.length;
    skillsPts = Math.round(10 + ratio * 20);
  } else {
    skillsPts = 28;
  }

  // 3. City & Distance (15 pts)
  const userCityObj = CITY_LOOKUP.get(profile.city.toLowerCase());
  let distanceKm: number | null = null;
  let cityPts = 6;

  if (userCityObj) {
    // Deterministic small local offset for same-city venue realism
    const rawDist = haversineKm(userCityObj.lat, userCityObj.lng, opp.lat, opp.lng);
    distanceKm = Math.max(1, Math.round(rawDist));
  }

  if (opp.mode === 'online') {
    cityPts = opp.city.toLowerCase() === profile.city.toLowerCase() ? 15 : 13;
  } else if (opp.city.toLowerCase() === profile.city.toLowerCase()) {
    cityPts = 15;
  } else if (distanceKm !== null && distanceKm < 250) {
    cityPts = 10;
  } else {
    cityPts = 4;
  }

  // 4. Preferences (15 pts)
  let prefPts = 0;
  const typeMatch =
    profile.preferences.eventTypes.length === 0 ||
    profile.preferences.eventTypes.includes(opp.eventType);
  if (typeMatch) prefPts += 6;
  else prefPts += 2;

  const modeMatch =
    profile.preferences.mode === 'both' || profile.preferences.mode === opp.mode;
  if (modeMatch) prefPts += 5;
  else prefPts += 1;

  const costMatch =
    profile.preferences.cost === 'any' ||
    (profile.preferences.cost === 'free' && opp.isFree) ||
    (profile.preferences.cost === 'paid' && !opp.isFree);
  if (costMatch) prefPts += 4;
  else prefPts += 1;

  const totalScore = Math.min(99, Math.max(38, interestsPts + skillsPts + cityPts + prefPts));

  // Build crisp human-readable "Why this matches you" line
  const parts: string[] = [];
  if (directInterestMatch) {
    parts.push(`Matches your ${opp.category} interest`);
  } else if (interestsPts >= 26) {
    parts.push(`Adjacent to your interests`);
  } else {
    parts.push(`New ${opp.category} discovery`);
  }

  if (matchedSkills.length > 0) {
    parts.push(`+ ${matchedSkills.slice(0, 2).join(', ')} skill${matchedSkills.length > 1 ? 's' : ''}`);
  } else if (opp.beginnerFriendly) {
    parts.push(`Beginner friendly`);
  }

  if (opp.mode === 'online') {
    parts.push(`Online anywhere`);
  } else if (opp.city.toLowerCase() === profile.city.toLowerCase() && distanceKm !== null) {
    parts.push(`${distanceKm} km away in ${opp.city}`);
  } else {
    parts.push(`In ${opp.city}`);
  }

  return {
    opportunity: opp,
    score: totalScore,
    breakdown: {
      interests: interestsPts,
      skills: skillsPts,
      city: cityPts,
      preferences: prefPts,
    },
    whyMatches: parts.join(' '),
    distanceKm,
    matchedSkills,
    missingSkills,
  };
}

export function isThisWeekend(dateISO: string): boolean {
  const target = new Date(dateISO);
  const now = new Date();
  const diffDays = (target.getTime() - now.getTime()) / (1000 * 3600 * 24);
  if (diffDays < -0.5 || diffDays > 8) return false;
  const day = target.getDay();
  return day === 0 || day === 6;
}

export function isPostedToday(postedAtISO: string): boolean {
  const diffHours = (Date.now() - new Date(postedAtISO).getTime()) / (1000 * 3600);
  return diffHours <= 24;
}

export function formatDeadlineCountdown(deadlineISO: string): { label: string; urgent: boolean } {
  const diffMs = new Date(deadlineISO).getTime() - Date.now();
  if (diffMs <= 0) return { label: 'Closed', urgent: false };
  const totalHours = Math.floor(diffMs / (1000 * 3600));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days === 0) {
    const mins = Math.max(1, Math.floor((diffMs % (1000 * 3600)) / (1000 * 60)));
    return { label: `Closes in ${hours}h ${mins}m`, urgent: true };
  }
  return { label: `Closes in ${days}d ${hours}h`, urgent: days <= 2 };
}

export function getUserRank(points: number): UserRank {
  if (points >= 1000) return 'Cosmic Icon';
  if (points >= 800) return 'Legend';
  if (points >= 650) return 'Admiral';
  if (points >= 500) return 'Captain';
  if (points >= 380) return 'Commander';
  if (points >= 280) return 'Pilot';
  if (points >= 200) return 'Navigator';
  if (points >= 140) return 'Pathfinder';
  if (points >= 90) return 'Explorer';
  if (points >= 50) return 'Cadet';
  if (points >= 25) return 'Apprentice';
  return 'Rookie';
}

