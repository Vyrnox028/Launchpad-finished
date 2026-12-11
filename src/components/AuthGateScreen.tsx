import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Rocket,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { useSound } from '../hooks/useSound';
import { UserRole } from '../types/launchpad';
import { trackEvent } from '../utils/analytics';
import { checkRateLimit, isValidEmail, sanitizeText, toSafeUserError } from '../utils/security';
import { BrandMark } from './BrandMark';

interface AuthGateScreenProps {
  onEnterDemoMode: (role: Extract<UserRole, 'user' | 'organiser'>) => void;
  onAuthComplete?: (role: Extract<UserRole, 'user' | 'organiser'>, name?: string) => void;
  onOpenLegal?: () => void;
}

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  onEnterDemoMode,
  onAuthComplete,
  onOpenLegal,
}) => {
  const { play } = useSound();
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [role, setRole] = useState<Extract<UserRole, 'user' | 'organiser'>>('user');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      play('levelUp');
      trackEvent('auth_google_signin', 'auth', { role });
      onAuthComplete?.(role);
    } catch (err) {
      play('error');
      setErrorMsg(toSafeUserError(err, 'Google Sign-In could not complete right now.'));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const rl = checkRateLimit('auth-form', 6, 60_000);
    if (!rl.allowed) {
      play('warning');
      setErrorMsg(`Too many attempts. Please wait ${rl.retryAfterSec}s.`);
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      play('error');
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        play('success');
        setInfoMsg('Password reset instructions sent if this email exists.');
      } catch (err) {
        play('error');
        setErrorMsg(toSafeUserError(err, 'Could not send reset email right now.'));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (password.length < 6) {
      play('error');
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const cleanName = sanitizeText(name || 'Launchpad Builder', 80);
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName });
        }
        await sendEmailVerification(cred.user).catch(() => {});
        play('levelUp');
        trackEvent('auth_email_signup', 'auth', { role });
        onAuthComplete?.(role, cleanName);
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        play('success');
        trackEvent('auth_email_signin', 'auth', { role });
        onAuthComplete?.(role);
      }
    } catch (err) {
      play('error');
      setErrorMsg(toSafeUserError(err, 'Authentication failed. Check your details and try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {/* Left Pitch & Demo Card */}
        <div className="lg:col-span-5 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-6 sm:p-8 flex flex-col justify-between dark:border-slate-800/90 dark:bg-slate-900/80 space-y-6">
          <div className="space-y-4">
            <BrandMark subtitle="Discover. Connect. Build. Launch." />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              Curated launches, verified gigs & real rewards.
            </h1>
            <p className="text-xs leading-relaxed text-slate-900/75 dark:text-slate-300">
              Sign in to sync your saved opportunities, Launch Points wallet, mentor bookings, and escrow invoices across devices — or launch instantly in Demo Mode.
            </p>

            <div className="space-y-2.5 pt-1 text-xs">
              {[
                'Privacy-first: your email & phone stay hidden unless approved per event',
                'Sustainable points: 100 pts = ₹10 with verified completion bonuses',
                '7 paid tracks: gigs, internships, bounties, UGC, grants, mentors & ambassadors',
              ].map((line) => (
                <div key={line} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                  <span className="opacity-85">{line}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0891B2] dark:text-[#22D3EE]">
              <Sparkles className="w-4 h-4" />
              <span>No account needed to explore</span>
            </div>
            <p className="text-[11px] opacity-80">
              Try Launchpad 3.0 right now with preloaded Indian builders, gigs, streaks & wallet data stored locally on your device.
            </p>
            <button
              type="button"
              onClick={() => {
                play('rocketLaunch');
                trackEvent('enter_demo_mode', 'auth', { role });
                onEnterDemoMode(role);
              }}
              className="aurora-cta-bg w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold text-white shadow-lg shadow-[#0EA5E9]/25 hover:brightness-110 transition"
            >
              <Rocket className="w-4 h-4" />
              <span>Explore in Demo Mode</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Firebase Auth Card */}
        <div className="lg:col-span-7 glass-surface rounded-3xl border border-slate-200/90 bg-white/90 p-6 sm:p-8 dark:border-slate-800/90 dark:bg-slate-900/85 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold">
                {mode === 'signin'
                  ? 'Sign in to Launchpad'
                  : mode === 'signup'
                  ? 'Create your account'
                  : 'Reset password'}
              </h2>
              <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
                Protected by Firebase Auth & Privacy-by-Design rules.
              </p>
            </div>

            {mode !== 'reset' && (
              <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/5 text-xs">
                {(
                  [
                    { id: 'user', label: 'Builder' },
                    { id: 'organiser', label: 'Organiser' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      play('chipSelect');
                      setRole(r.id);
                    }}
                    className={`min-h-[34px] rounded-lg px-3 font-semibold transition ${
                      role === r.id
                        ? 'aurora-cta-bg text-white'
                        : 'text-slate-900/70 dark:text-slate-300'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {mode !== 'reset' && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-900/15 bg-white px-4 text-xs font-bold text-[#0F172A] shadow-sm hover:border-[#22D3EE] transition disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-white"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider opacity-55">
                <span className="h-px flex-1 bg-current" />
                <span>or email</span>
                <span className="h-px flex-1 bg-current" />
              </div>
            </>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-3.5 text-xs">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block font-semibold mb-1">
                  Display Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#22D3EE] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Kulkarni"
                    className="w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white pl-9 pr-3 dark:border-white/15 dark:bg-white/5"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block font-semibold mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#22D3EE] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className="w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white pl-9 pr-3 dark:border-white/15 dark:bg-white/5"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-password" className="block font-semibold mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#22D3EE] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white pl-9 pr-3 dark:border-white/15 dark:bg-white/5"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div
                role="status"
                className="rounded-xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3 py-2 text-xs text-[#0D9488] dark:text-[#2DD4BF]"
              >
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : mode === 'signin'
                ? 'Sign In with Email'
                : mode === 'signup'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-white/10 text-xs">
            <div className="flex items-center gap-3">
              {mode === 'signin' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setErrorMsg('');
                    }}
                    className="font-semibold text-[#0284C7] dark:text-[#22D3EE] hover:underline"
                  >
                    Create account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setErrorMsg('');
                    }}
                    className="opacity-70 hover:opacity-100"
                  >
                    Forgot password?
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg('');
                  }}
                  className="font-semibold text-[#0284C7] dark:text-[#22D3EE] hover:underline"
                >
                  ← Back to Sign In
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 opacity-70 text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
              {onOpenLegal ? (
                <button type="button" onClick={onOpenLegal} className="hover:underline">
                  Privacy & Terms
                </button>
              ) : (
                <span>
                  <Lock className="w-3 h-3 inline mr-1" />
                  Encrypted Auth
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
