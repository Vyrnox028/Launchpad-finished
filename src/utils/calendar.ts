import { Opportunity } from '../types/launchpad';

function toICSDate(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

export function downloadOpportunityICS(opp: Opportunity): void {
  const start = toICSDate(opp.dateISO);
  const endDate = new Date(new Date(opp.dateISO).getTime() + 2 * 3600 * 1000).toISOString();
  const end = toICSDate(endDate);

  const escapeText = (str: string) =>
    str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Launchpad//Opportunity Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${opp.id}@launchpad.app`,
    `DTSTAMP:${toICSDate(new Date().toISOString())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeText(opp.title)}`,
    `DESCRIPTION:${escapeText(`${opp.summary} Organised by ${opp.organiser.name}.`)}`,
    `LOCATION:${escapeText(opp.mode === 'online' ? 'Online' : `${opp.venue}, ${opp.city}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${opp.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getGoogleCalendarUrl(opp: Opportunity): string {
  const start = toICSDate(opp.dateISO);
  const endDate = new Date(new Date(opp.dateISO).getTime() + 2 * 3600 * 1000).toISOString();
  const end = toICSDate(endDate);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: opp.title,
    dates: `${start}/${end}`,
    details: `${opp.summary}\n\nOrganised by ${opp.organiser.name}`,
    location: opp.mode === 'online' ? 'Online' : `${opp.venue}, ${opp.city}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export async function shareOpportunity(opp: Opportunity): Promise<'shared' | 'copied'> {
  const shareUrl = `${window.location.origin}/?opportunity=${encodeURIComponent(opp.id)}`;
  const text = `Check out "${opp.title}" in ${opp.city} on Launchpad!`;

  if (navigator.share) {
    try {
      await navigator.share({ title: opp.title, text, url: shareUrl });
      return 'shared';
    } catch {
      // Fall through to clipboard copy if user dismissed or blocked
    }
  }

  try {
    await navigator.clipboard.writeText(`${text} ${shareUrl}`);
  } catch {
    // Fallback copy via textarea
    const ta = document.createElement('textarea');
    ta.value = `${text} ${shareUrl}`;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
  return 'copied';
}
