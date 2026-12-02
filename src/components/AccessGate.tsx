import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  COMPANY_ADDRESS,
  COMPANY_LEGAL_NAME,
  DEFAULT_WHATSAPP_NUMBER,
} from '../data/workstationData';
import type { AuthUser } from './AuthModal';
import { BrandLogo } from './BrandLogo';
import { EASE_SETTLE } from './MotionPrimitives';
import { WhatsAppIcon } from './WhatsAppIcon';

interface AccessGateProps {
  whatsappNumber: string;
  onVisitorAuthenticated: (token: string, user: AuthUser) => void;
  onOwnerAuthenticated: (adminToken: string) => void;
}

export function AccessGate({
  whatsappNumber,
  onVisitorAuthenticated,
  onOwnerAuthenticated,
}: AccessGateProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'owner'>('login');

  // Visitor auth fields
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Owner direct access fields
  const [adminConfigured, setAdminConfigured] = useState<boolean | null>(null);
  const [ownerPasscode, setOwnerPasscode] = useState('');
  const [ownerConfirmPasscode, setOwnerConfirmPasscode] = useState('');
  const [showOwnerPasscode, setShowOwnerPasscode] = useState(false);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        setAdminConfigured(Boolean(data.configured));
      })
      .catch(() => setAdminConfigured(true));
  }, []);

  const switchMode = (nextMode: 'login' | 'register' | 'owner') => {
    setMode(nextMode);
    setError('');
  };

  const handleVisitorSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedIdentifier = identifier.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (mode === 'login') {
      if (!trimmedIdentifier) {
        setError('Please enter your email address or phone number.');
        return;
      }
      if (trimmedIdentifier.includes('@') && !emailPattern.test(trimmedIdentifier)) {
        setError('Please enter a valid email address.');
        return;
      }
      if (
        !trimmedIdentifier.includes('@') &&
        trimmedIdentifier.replace(/\D/g, '').length < 7
      ) {
        setError('Please enter a valid phone number or email address.');
        return;
      }
    } else {
      if (trimmedName.length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!trimmedEmail && !trimmedPhone) {
        setError('Please enter your email address or phone number.');
        return;
      }
      if (trimmedEmail && !emailPattern.test(trimmedEmail)) {
        setError('Please enter a valid email address.');
        return;
      }
      if (trimmedPhone && trimmedPhone.replace(/\D/g, '').length < 7) {
        setError('Please enter a valid phone number (at least 7 digits).');
        return;
      }
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter the same password.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { identifier: trimmedIdentifier, password }
          : {
              name: trimmedName,
              email: trimmedEmail,
              phone: trimmedPhone,
              password,
            };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as {
        token?: string;
        user?: AuthUser;
        error?: string;
      };

      if (!response.ok || !data.token || !data.user) {
        setError(data.error || 'Unable to sign in. Please verify your details.');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      onVisitorAuthenticated(data.token, data.user);
    } catch {
      setError('Network error while connecting to the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOwnerSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    const cleanPasscode = ownerPasscode.trim();
    if (adminConfigured === false) {
      if (cleanPasscode.length < 6) {
        setError('Please choose an owner passcode of at least 6 characters.');
        return;
      }
      if (cleanPasscode !== ownerConfirmPasscode.trim()) {
        setError('Owner passcodes do not match.');
        return;
      }
    } else if (!cleanPasscode) {
      setError('Please enter your owner passcode.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        adminConfigured === false ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: cleanPasscode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error || 'Could not verify owner passcode.');
        return;
      }
      setOwnerPasscode('');
      setOwnerConfirmPasscode('');
      setAdminConfigured(true);
      onOwnerAuthenticated(data.token);
    } catch {
      setError('Network error while verifying owner access.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHelpHref = buildWhatsAppUrl(
    whatsappNumber || DEFAULT_WHATSAPP_NUMBER,
    `Hello ${BRAND_NAME}! I need assistance signing in to the website.`
  );

  return (
    <div className="min-h-screen bg-[#081226] text-white flex flex-col">
      {/* Top Address Header */}
      <div className="border-b border-[#1E3A6E] bg-[#060E1E]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 font-medium text-[#CBD5E1]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" aria-hidden="true" />
            <span>{COMPANY_ADDRESS}</span>
          </div>
          <a
            href={whatsappHelpHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#25D366] transition-colors"
          >
            <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
            <span className="tabular-nums">
              {whatsappNumber || DEFAULT_WHATSAPP_NUMBER}
            </span>
          </a>
        </div>
      </div>

      {/* Main Gate Layout */}
      <main className="relative flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.20),_transparent_65%)]"
        />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_SETTLE }}
          className="relative z-10 grid w-full max-w-4xl grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center"
        >
          {/* Left Brand Overview */}
          <div className="space-y-5 lg:col-span-5">
            <div className="inline-flex items-center gap-3.5">
              <BrandLogo
                className="h-14 w-14 shrink-0 rounded-2xl border border-[#2563EB]/40 bg-[#0D1E3E] object-cover shadow-lg"
                alt={`${COMPANY_LEGAL_NAME} logo`}
              />
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#60A5FA] uppercase">
                  Member Portal
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {COMPANY_LEGAL_NAME}
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
              Sign in with your <span className="font-semibold text-white">email address</span> or{' '}
              <span className="font-semibold text-white">phone number</span> — or create a free account in seconds — to explore laptops, live pricing, youth computer training, and doorstep delivery.
            </p>

            <div className="space-y-2.5 rounded-2xl border border-[#1E3A6E] bg-[#0B1933]/80 p-4 text-xs text-[#CBD5E1]">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
                <span>Verified access protects pricing, hardware stock photos, and saved delivery orders.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                <span>
                  Store Owner can unlock directly without creating a visitor account using{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('owner')}
                    className="font-semibold text-white underline decoration-[#E04F00] underline-offset-4 hover:text-[#60A5FA] cursor-pointer"
                  >
                    Store Owner Access
                  </button>
                  .
                </span>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-[#0F172A] shadow-2xl sm:p-8 lg:col-span-7">
            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`min-h-[42px] rounded-lg px-2 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  mode === 'login'
                    ? 'bg-[#081226] text-white'
                    : 'text-[#475569] hover:text-[#081226]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`min-h-[42px] rounded-lg px-2 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  mode === 'register'
                    ? 'bg-[#081226] text-white'
                    : 'text-[#475569] hover:text-[#081226]'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => switchMode('owner')}
                className={`min-h-[42px] rounded-lg px-2 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  mode === 'owner'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#2563EB] hover:bg-[#EFF6FF]'
                }`}
              >
                Store Owner
              </button>
            </div>

            {mode === 'owner' ? (
              <form onSubmit={handleOwnerSubmit} noValidate className="mt-6 space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs sm:text-sm text-[#475569]">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  <p>
                    {adminConfigured === false
                      ? 'First-time owner setup: create your private owner passcode so you can enter the website directly anytime without a visitor account.'
                      : 'Enter your private Store Owner passcode to enter the website directly and manage prices or laptop stock.'}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="gate-owner-passcode"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    {adminConfigured === false ? 'Create Owner Passcode' : 'Owner Passcode'}
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="gate-owner-passcode"
                      type={showOwnerPasscode ? 'text' : 'password'}
                      required
                      value={ownerPasscode}
                      onChange={(e) => setOwnerPasscode(e.target.value)}
                      placeholder="At least 6 characters"
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-11 pl-3.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOwnerPasscode((prev) => !prev)}
                      aria-label={showOwnerPasscode ? 'Hide passcode' : 'Show passcode'}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-[#081226] cursor-pointer"
                    >
                      {showOwnerPasscode ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {adminConfigured === false && (
                  <div>
                    <label
                      htmlFor="gate-owner-confirm"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Confirm Owner Passcode
                    </label>
                    <input
                      id="gate-owner-confirm"
                      type={showOwnerPasscode ? 'text' : 'password'}
                      required
                      value={ownerConfirmPasscode}
                      onChange={(e) => setOwnerConfirmPasscode(e.target.value)}
                      placeholder="Re-enter your owner passcode"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-medium text-orange-900"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Verifying...'
                    : adminConfigured === false
                    ? 'Set Passcode & Enter Website'
                    : 'Enter Directly as Store Owner'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVisitorSubmit} noValidate className="mt-6 space-y-4">
                {mode === 'login' ? (
                  <div>
                    <label
                      htmlFor="gate-identifier"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Email Address or Phone Number
                    </label>
                    <input
                      id="gate-identifier"
                      type="text"
                      required
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="name@example.com or 08012345678"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label
                        htmlFor="gate-name"
                        className="block text-xs font-semibold text-[#0F172A]"
                      >
                        Full Name
                      </label>
                      <input
                        id="gate-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Amina Bello"
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="gate-email"
                          className="block text-xs font-semibold text-[#0F172A]"
                        >
                          Email (Optional if phone given)
                        </label>
                        <input
                          id="gate-email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="gate-phone"
                          className="block text-xs font-semibold text-[#0F172A]"
                        >
                          Phone (Optional if email given)
                        </label>
                        <input
                          id="gate-phone"
                          type="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="08012345678"
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="gate-password"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="gate-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-11 pl-3.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-[#081226] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="gate-confirm-password"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="gate-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-medium text-orange-900"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#E04F00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Sign In & Enter Website'
                    : 'Create Account & Enter'}
                </button>

                <p className="pt-1 text-center text-xs text-[#475569]">
                  {mode === 'login' ? (
                    <>
                      New to {BRAND_NAME}?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
                      >
                        Create a free account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
                      >
                        Sign in instead
                      </button>
                    </>
                  )}
                </p>
              </form>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
