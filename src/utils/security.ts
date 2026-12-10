export function sanitizeText(value: string, maxLength = 400): string {
  return value
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeMultilineText(value: string, maxLength = 1000): string {
  return value
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && email.trim().length <= 160;
}

export function isValidUpiHandle(handle: string): boolean {
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(handle.trim());
}

export function isValidBankAccount(account: string): boolean {
  return /^[0-9]{9,18}$/.test(account.replace(/\s+/g, ''));
}

export function isValidDocumentId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

const rateLimitStore = new Map<string, number[]>();

export function checkRateLimit(
  bucketKey: string,
  maxRequests = 4,
  windowMs = 60_000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (rateLimitStore.get(bucketKey) || []).filter(
    (ts) => now - ts < windowMs
  );
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateLimitStore.set(bucketKey, timestamps);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateLimitStore.set(bucketKey, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

const DEVICE_STORAGE_KEY = 'launchpad_device_fp_v1';

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing && isValidDocumentId(existing)) return existing;
    const seed =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16)
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const deviceId = `dev-${seed}`;
    localStorage.setItem(DEVICE_STORAGE_KEY, deviceId);
    return deviceId;
  } catch {
    return 'dev-browser-session';
  }
}

export function toSafeUserError(error: unknown, fallbackMessage: string): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Email or password did not match. Please try again.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Please choose a stronger password with at least 6 characters.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled yet in Firebase Console. Use Google Sign-In or Demo Mode, or enable Email/Password in Firebase Authentication.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window was closed before finishing.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many sign-in attempts. Please wait a minute before trying again.';
  }
  if (raw.includes('Quota exceeded')) {
    return 'Database daily free-tier quota was reached. Switching to local cached mode until midnight Pacific reset.';
  }
  return fallbackMessage;
}
