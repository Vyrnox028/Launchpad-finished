export interface AnalyticsEventRecord {
  id: string;
  name: string;
  category: 'auth' | 'discovery' | 'economy' | 'escrow' | 'booking' | 'trust' | 'pwa';
  properties?: Record<string, string | number | boolean>;
  timestampISO: string;
}

const ANALYTICS_KEY = 'launchpad_analytics_events_v1';

export function getAnalyticsHistory(): AnalyticsEventRecord[] {
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function trackEvent(
  name: string,
  category: AnalyticsEventRecord['category'],
  properties?: Record<string, string | number | boolean>
): void {
  const safeProps = properties
    ? Object.fromEntries(
        Object.entries(properties).filter(
          ([k]) => !/email|phone|password|token|upi|bank/i.test(k)
        )
      )
    : undefined;

  const entry: AnalyticsEventRecord = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    category,
    properties: safeProps,
    timestampISO: new Date().toISOString(),
  };

  try {
    const existing = getAnalyticsHistory();
    const next = [entry, ...existing].slice(0, 120);
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.onLine && typeof fetch === 'function') {
      void fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: entry.name, category: entry.category, properties: safeProps }),
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Non-blocking telemetry
  }
}
