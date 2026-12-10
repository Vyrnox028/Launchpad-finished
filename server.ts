import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

// Ephemeral HMAC key for short-lived Admin verification sessions in memory
const ADMIN_SESSION_SECRET = crypto.randomBytes(32);
let bootstrappedAdminHash: { salt: string; hash: string } | null = null;
const verifiedAdminTokens = new Map<string, { email: string; expiresAt: number }>();
const adminAttemptBuckets = new Map<string, number[]>();

const DEFAULT_ADMIN_EMAIL = 'vyrnox028@gmail.com';

function getAdminAllowlist(): string[] {
  const configured = process.env.ADMIN_EMAIL_ALLOWLIST;
  if (!configured) return [DEFAULT_ADMIN_EMAIL];
  const parsed = configured
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set([DEFAULT_ADMIN_EMAIL, ...parsed]));
}

function isIpRateLimited(bucket: Map<string, number[]>, key: string, max = 6, windowMs = 5 * 60_000): boolean {
  const now = Date.now();
  const list = (bucket.get(key) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= max) {
    bucket.set(key, list);
    return true;
  }
  list.push(now);
  bucket.set(key, list);
  return false;
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

app.get('/api/admin/status', (_req, res) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const hasEnvPasscode = envPasscode.length > 0;
  const hasClaimed = bootstrappedAdminHash !== null;
  res.json({
    passcodeConfigured: hasEnvPasscode || hasClaimed,
    bootstrapRequired: !hasEnvPasscode && !hasClaimed,
    allowlistDomainsOrCount: getAdminAllowlist().length,
  });
});

app.post('/api/admin/bootstrap', (req, res) => {
  const ip = req.ip || 'unknown';
  if (isIpRateLimited(adminAttemptBuckets, `boot:${ip}`, 5, 5 * 60_000)) {
    return res.status(429).json({ error: 'Too many setup attempts. Please wait a few minutes.' });
  }

  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0 || bootstrappedAdminHash !== null) {
    return res.status(409).json({ error: 'Admin passcode is already configured.' });
  }

  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

  if (!getAdminAllowlist().includes(email)) {
    return res.status(403).json({ error: 'This email is not on the platform Admin allowlist.' });
  }
  if (passcode.length < 6 || passcode.length > 64) {
    return res.status(400).json({ error: 'Passcode must be between 6 and 64 characters.' });
  }

  const salt = crypto.randomBytes(16).toString('hex');
  bootstrappedAdminHash = { salt, hash: hashPasscode(passcode, salt) };

  const token = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(`${email}:${Date.now()}:${crypto.randomUUID()}`)
    .digest('hex');
  verifiedAdminTokens.set(token, { email, expiresAt: Date.now() + 2 * 60 * 60 * 1000 });

  return res.status(201).json({ verified: true, token, email });
});

app.post('/api/admin/verify', (req, res) => {
  const ip = req.ip || 'unknown';
  if (isIpRateLimited(adminAttemptBuckets, `verify:${ip}`, 6, 5 * 60_000)) {
    return res.status(429).json({ error: 'Too many Admin verification attempts. Please try again in 5 minutes.' });
  }

  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

  if (!email || !passcode) {
    return res.status(400).json({ error: 'Allowlisted email and Admin passcode are required.' });
  }
  if (!getAdminAllowlist().includes(email)) {
    return res.status(403).json({ error: 'Access restricted: email is not on the Admin allowlist.' });
  }

  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  let matched = false;
  if (envPasscode.length > 0) {
    matched = timingSafeCompare(passcode, envPasscode);
  } else if (bootstrappedAdminHash) {
    const candidate = hashPasscode(passcode, bootstrappedAdminHash.salt);
    matched = timingSafeCompare(candidate, bootstrappedAdminHash.hash);
  } else {
    return res.status(409).json({ error: 'Admin passcode not yet initialized. Complete first-run Admin setup.' });
  }

  if (!matched) {
    return res.status(401).json({ error: 'Incorrect Admin passcode.' });
  }

  const token = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(`${email}:${Date.now()}:${crypto.randomUUID()}`)
    .digest('hex');
  verifiedAdminTokens.set(token, { email, expiresAt: Date.now() + 2 * 60 * 60 * 1000 });

  return res.json({ verified: true, token, email });
});

app.get('/api/admin/validate-session', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const session = token ? verifiedAdminTokens.get(token) : undefined;
  if (!session || session.expiresAt < Date.now()) {
    if (token) verifiedAdminTokens.delete(token);
    return res.status(401).json({ valid: false });
  }
  return res.json({ valid: true, email: session.email });
});

app.post('/api/analytics', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.slice(0, 64) : '';
  const category = typeof req.body?.category === 'string' ? req.body.category.slice(0, 32) : '';
  if (!name || !category) {
    return res.status(400).json({ error: 'Invalid analytics event payload.' });
  }
  return res.status(202).json({ accepted: true });
});

interface CopilotOpportunityInput {
  id: string;
  title: string;
  category: string;
  eventType: string;
  city: string;
  mode: string;
  isFree: boolean;
  dateISO: string;
  deadlineISO?: string;
  requiredSkills: string[];
  beginnerFriendly?: boolean;
  summary: string;
}

interface CopilotHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface CopilotRequestBody {
  query?: string;
  language?: 'en' | 'hi';
  history?: CopilotHistoryMessage[];
  userContext?: {
    city?: string;
    interests?: string[];
    skills?: string[];
    preferredMode?: string;
  };
  opportunities?: CopilotOpportunityInput[];
}

function getErrorStatus(err: unknown): number | undefined {
  if (err && typeof err === 'object' && 'status' in err && typeof (err as { status?: unknown }).status === 'number') {
    return (err as { status: number }).status;
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('400') || msg.includes('API_KEY_INVALID')) return 400;
  return undefined;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseCopilotJson(rawText: string): {
  reply?: string;
  matchedIds?: string[];
  followUpHint?: string;
} {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as {
    reply?: string;
    matchedIds?: string[];
    followUpHint?: string;
  };
}

app.post('/api/copilot', async (req, res) => {
  try {
    const body = req.body as CopilotRequestBody;
    const query = typeof body?.query === 'string' ? body.query.trim() : '';

    if (!query || query.length > 500) {
      return res.status(400).json({
        error: 'Please enter a valid question or search prompt (1-500 characters).',
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const catalog = Array.isArray(body.opportunities) ? body.opportunities.slice(0, 60) : [];
    const userCtx = body.userContext ?? {};
    const history = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string')
      : [];

    const langInstruction =
      body.language === 'hi'
        ? 'Respond in natural, friendly Hindi (Devanagari script) for the "reply" and "followUpHint" fields while keeping exact opportunity IDs.'
        : 'Respond in concise, warm, plain English for the "reply" and "followUpHint" fields.';

    const historyText =
      history.length > 0
        ? `\nRecent conversation:\n${history.map((h) => `- ${h.role}: ${h.text.slice(0, 200)}`).join('\n')}\n`
        : '';

    const prompt = `Current date/time (UTC): ${new Date().toISOString()}
User query: "${query}"${historyText}
User profile context (privacy-preserved, no PII):
- City: ${userCtx.city || 'Any'}
- Interests: ${(userCtx.interests || []).join(', ') || 'Not specified'}
- Skills: ${(userCtx.skills || []).join(', ') || 'Not specified'}
- Preferred mode: ${userCtx.preferredMode || 'both'}

Available opportunities catalog (JSON):
${JSON.stringify(catalog)}`;

    const systemInstruction = `You are NOVA, the hyper-intelligent opportunity discovery copilot inside Launchpad.
Your persona is inspiring, crisp, technically sharp, and warm. Your motto is "Discover. Connect. Build. Launch."
When starting or greeting, reflect: "Hey, I'm Nova. Ready for liftoff?"
Help the user find relevant opportunities (events, hackathons, workshops, internships, competitions, meetups, volunteering) from the provided catalog.
Rules:
1. Only recommend opportunity IDs that actually exist in the provided catalog.
2. Select 1 to 4 best matching opportunity IDs ordered by relevance. Use the current date/time to evaluate "today", "this weekend", or "this week". If none match strictly, pick the closest alternatives and mention that clearly.
3. Keep the reply helpful, upbeat, and concise (2-3 sentences max). Never expose or ask for personal information like email or phone.
4. ${langInstruction}`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        reply: {
          type: Type.STRING,
          description: 'Conversational answer explaining the recommendations.',
        },
        matchedIds: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Ordered list of 1 to 4 opportunity IDs from the catalog.',
        },
        followUpHint: {
          type: Type.STRING,
          description: 'A short suggested follow-up query chip under 45 characters.',
        },
      },
      required: ['reply', 'matchedIds'],
    };

    const attempts: Array<{ model: string; useThinkingLow: boolean; delayMs: number }> = [
      { model: 'gemini-4-hydrogen', useThinkingLow: true, delayMs: 0 },
      { model: 'gemini-4-hydrogen', useThinkingLow: true, delayMs: 500 },
      { model: 'gemini-3.1-flash-lite', useThinkingLow: false, delayMs: 300 },
    ];

    let rawText = '';
    let lastErr: unknown = null;

    for (const attempt of attempts) {
      if (attempt.delayMs > 0) {
        await sleep(attempt.delayMs);
      }
      try {
        const response = await ai.models.generateContent({
          model: attempt.model,
          contents: prompt,
          config: {
            systemInstruction,
            ...(attempt.useThinkingLow
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        rawText = (response.text ?? '').trim();
        if (rawText) {
          break;
        }
      } catch (err) {
        lastErr = err;
        const status = getErrorStatus(err);
        // Only retry on transient upstream availability/internal errors
        if (status !== 503 && status !== 500 && status !== 502 && status !== 504) {
          throw err;
        }
      }
    }

    if (!rawText) {
      if (lastErr) throw lastErr;
      return res.status(502).json({ error: 'Received an empty response from Gemini.' });
    }

    const parsed = parseCopilotJson(rawText);

    const validIds = new Set(catalog.map((c) => c.id));
    const safeMatchedIds = Array.isArray(parsed.matchedIds)
      ? parsed.matchedIds.filter((id) => typeof id === 'string' && validIds.has(id)).slice(0, 4)
      : [];

    return res.json({
      reply: parsed.reply || 'Here are the closest opportunities I found for you.',
      matchedIds: safeMatchedIds,
      followUpHint: parsed.followUpHint || undefined,
    });
  } catch (err: unknown) {
    const status = getErrorStatus(err);
    const message = err instanceof Error ? err.message : 'Failed to reach NOVA.';
    console.error('NOVA API error:', status ?? 'unknown', message);

    if (status === 400 || status === 403) {
      return res.status(status).json({
        error: 'Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    if (status === 429) {
      return res.status(429).json({
        error: 'Rate limit reached for NOVA. Please wait a few seconds or upgrade your API quota in Settings > Secrets.',
      });
    }
    if (status === 503) {
      return res.status(503).json({
        error: 'NOVA is experiencing a temporary surge in liftoff demand. Please tap Retry in a moment.',
      });
    }
    return res.status(500).json({
      error: 'NOVA could not process your request right now. Please try again.',
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const httpServer = http.createServer(app);
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : {},
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`Launchpad server running at http://localhost:${PORT}`);
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Launchpad server running at http://localhost:${PORT}`);
    });
  }
}

startServer();
