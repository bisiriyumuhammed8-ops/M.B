import {
  AlertCircle,
  Eye,
  EyeOff,
  Globe,
  Lock,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  COUNTRIES,
  getAuthStrings,
  LANGUAGES,
  type LanguageCode,
} from '../data/localeData';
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
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onVisitorAuthenticated: (token: string, user: AuthUser) => void;
  onOwnerAuthenticated: (adminToken: string) => void;
}

export function AccessGate({
  whatsappNumber,
  language,
  onLanguageChange,
  onVisitorAuthenticated,
  onOwnerAuthenticated,
}: AccessGateProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Locale & country selection
  const [countryName, setCountryName] = useState('Nigeria');
  const [countryCode, setCountryCode] = useState('+234');

  // Visitor auth fields
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Private owner modal (only opened via #owner / ?owner, Alt+Shift+O, or 3x logo tap)
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState<boolean | null>(null);
  const [ownerPasscode, setOwnerPasscode] = useState('');
  const [ownerConfirmPasscode, setOwnerConfirmPasscode] = useState('');
  const [showOwnerPasscode, setShowOwnerPasscode] = useState(false);
  const [ownerError, setOwnerError] = useState('');
  const [ownerBusy, setOwnerBusy] = useState(false);
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const t = getAuthStrings(language);
  const activeCountry =
    COUNTRIES.find((c) => c.name === countryName) ?? COUNTRIES[0];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('owner') || window.location.hash === '#owner') {
      setOwnerModalOpen(true);
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        setOwnerModalOpen(true);
      } else if (event.key === 'Escape') {
        setOwnerModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (tapTimerRef.current) {
        window.clearTimeout(tapTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!ownerModalOpen || adminConfigured !== null) return;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        setAdminConfigured(Boolean(data.configured));
      })
      .catch(() => setAdminConfigured(true));
  }, [ownerModalOpen, adminConfigured]);

  const handleLogoTap = () => {
    tapCountRef.current += 1;
    if (tapTimerRef.current) {
      window.clearTimeout(tapTimerRef.current);
    }
    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      setOwnerError('');
      setOwnerModalOpen(true);
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 800);
  };

  const handleCountryChange = (nextName: string) => {
    setCountryName(nextName);
    const matched = COUNTRIES.find((c) => c.name === nextName);
    if (matched) {
      setCountryCode(matched.dialCode);
    }
  };

  const switchMode = (nextMode: 'login' | 'register') => {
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
          ? {
              identifier: trimmedIdentifier,
              country: countryName,
              countryCode,
              language,
              password,
            }
          : {
              name: trimmedName,
              email: trimmedEmail,
              phone: trimmedPhone,
              country: countryName,
              countryCode,
              language,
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
    setOwnerError('');

    const cleanPasscode = ownerPasscode.trim();
    if (adminConfigured === false) {
      if (cleanPasscode.length < 6) {
        setOwnerError('Please choose a passcode of at least 6 characters.');
        return;
      }
      if (cleanPasscode !== ownerConfirmPasscode.trim()) {
        setOwnerError('Passcodes do not match.');
        return;
      }
    } else if (!cleanPasscode) {
      setOwnerError('Please enter your passcode.');
      return;
    }

    setOwnerBusy(true);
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
        setOwnerError(data.error || 'Invalid passcode.');
        return;
      }
      setOwnerPasscode('');
      setOwnerConfirmPasscode('');
      setAdminConfigured(true);
      setOwnerModalOpen(false);
      onOwnerAuthenticated(data.token);
    } catch {
      setOwnerError('Network error while verifying passcode.');
    } finally {
      setOwnerBusy(false);
    }
  };

  const whatsappHelpHref = buildWhatsAppUrl(
    whatsappNumber || DEFAULT_WHATSAPP_NUMBER,
    `Hello ${BRAND_NAME}! I need assistance signing in to the website.`
  );

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#081226] text-white flex flex-col"
    >
      {/* Top Address & Language Quick Bar */}
      <div className="border-b border-[#1E3A6E] bg-[#060E1E]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 font-medium text-[#CBD5E1]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" aria-hidden="true" />
            <span>{COMPANY_ADDRESS}</span>
          </div>
          <div className="flex items-center gap-4">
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
              <button
                type="button"
                onClick={handleLogoTap}
                onDoubleClick={() => setOwnerModalOpen(true)}
                aria-label={`${COMPANY_LEGAL_NAME} emblem`}
                className="shrink-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]"
              >
                <BrandLogo
                  className="h-14 w-14 rounded-2xl border border-[#2563EB]/40 bg-[#0D1E3E] object-cover shadow-lg"
                  alt={`${COMPANY_LEGAL_NAME} logo`}
                />
              </button>
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#60A5FA] uppercase">
                  {t.portalBadge}
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {COMPANY_LEGAL_NAME}
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
              {t.welcomeCopy}
            </p>

            <div className="flex items-start gap-2.5 rounded-2xl border border-[#1E3A6E] bg-[#0B1933]/80 p-4 text-xs text-[#CBD5E1]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
              <span>{t.trustLine}</span>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-[#0F172A] shadow-2xl sm:p-8 lg:col-span-7">
            {/* Country & Language Bar */}
            <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="gate-country"
                  className="block text-[11px] font-semibold tracking-wide text-[#475569] uppercase"
                >
                  {t.countryLabel}
                </label>
                <select
                  id="gate-country"
                  value={countryName}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-[#081226] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                >
                  {COUNTRIES.map((c) => (
                    <option key={`${c.code}-${c.name}`} value={c.name}>
                      {c.name} ({c.dialCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="gate-language"
                  className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#475569] uppercase"
                >
                  <Globe className="h-3 w-3 text-[#2563EB]" aria-hidden="true" />
                  <span>{t.languageLabel}</span>
                </label>
                <select
                  id="gate-language"
                  value={language}
                  onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-[#081226] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.label})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mode Switcher (Strictly Visitor Sign In / Create Account) */}
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`min-h-[42px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  mode === 'login'
                    ? 'bg-[#081226] text-white'
                    : 'text-[#475569] hover:text-[#081226]'
                }`}
              >
                {t.signInTab}
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`min-h-[42px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  mode === 'register'
                    ? 'bg-[#081226] text-white'
                    : 'text-[#475569] hover:text-[#081226]'
                }`}
              >
                {t.createAccountTab}
              </button>
            </div>

            <form onSubmit={handleVisitorSubmit} noValidate className="mt-5 space-y-4">
              {mode === 'login' ? (
                <div>
                  <label
                    htmlFor="gate-identifier"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    {t.emailOrPhoneLabel}
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <select
                      aria-label={t.countryNumberLabel}
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#081226] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] sm:w-36 shrink-0"
                    >
                      {COUNTRIES.map((c) => (
                        <option key={`dial-login-${c.code}-${c.name}`} value={c.dialCode}>
                          {c.code} ({c.dialCode})
                        </option>
                      ))}
                    </select>
                    <input
                      id="gate-identifier"
                      type="text"
                      required
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={`name@example.com or ${activeCountry.examplePhone}`}
                      className="min-h-[44px] w-full flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    {t.emailOrPhoneHint}
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="gate-name"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      {t.fullNameLabel}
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

                  <div>
                    <label
                      htmlFor="gate-email"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      {t.emailOptionalLabel}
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
                      {t.phoneOptionalLabel}
                    </label>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <select
                        aria-label={t.countryNumberLabel}
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="min-h-[44px] rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#081226] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] sm:w-36 shrink-0"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={`dial-reg-${c.code}-${c.name}`} value={c.dialCode}>
                            {c.code} ({c.dialCode})
                          </option>
                        ))}
                      </select>
                      <input
                        id="gate-phone"
                        type="tel"
                        autoComplete="tel-national"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={activeCountry.examplePhone}
                        className="min-h-[44px] w-full flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="gate-password"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    {t.passwordLabel}
                  </label>
                  <span className="text-[11px] text-[#64748B]">{t.passwordHint}</span>
                </div>
                <div className="relative mt-1.5">
                  <input
                    id="gate-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.passwordHint}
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
                    {t.confirmPasswordLabel}
                  </label>
                  <input
                    id="gate-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t.confirmPasswordLabel}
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
                  ? t.pleaseWait
                  : mode === 'login'
                  ? t.signInButton
                  : t.createAccountButton}
              </button>

              <p className="pt-1 text-center text-xs text-[#475569]">
                {mode === 'login' ? (
                  <>
                    {t.newPrompt}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      {t.newAction}
                    </button>
                  </>
                ) : (
                  <>
                    {t.existingPrompt}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      {t.existingAction}
                    </button>
                  </>
                )}
              </p>
            </form>
          </div>
        </motion.div>
      </main>

      {/* Hidden Creator Unlock Dialog (opened only via #owner / ?owner or double-clicking logo) */}
      {ownerModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060E1E]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-unlock-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-[#0F172A] shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wide text-[#2563EB] uppercase">
                    {BRAND_NAME}
                  </p>
                  <h2 id="owner-unlock-title" className="text-lg font-bold text-[#081226]">
                    {adminConfigured === false ? 'Set Owner Passcode' : 'Owner Unlock'}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOwnerModalOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#334155] hover:border-[#2563EB] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleOwnerSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="hidden-owner-passcode"
                  className="block text-xs font-semibold text-[#0F172A]"
                >
                  Passcode
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="hidden-owner-passcode"
                    type={showOwnerPasscode ? 'text' : 'password'}
                    required
                    autoFocus
                    value={ownerPasscode}
                    onChange={(e) => setOwnerPasscode(e.target.value)}
                    placeholder="Enter passcode"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-11 pl-3.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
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
                    htmlFor="hidden-owner-confirm"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    Confirm Passcode
                  </label>
                  <input
                    id="hidden-owner-confirm"
                    type={showOwnerPasscode ? 'text' : 'password'}
                    required
                    value={ownerConfirmPasscode}
                    onChange={(e) => setOwnerConfirmPasscode(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </div>
              )}

              {ownerError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-medium text-orange-900"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                  <span>{ownerError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={ownerBusy}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
              >
                {ownerBusy ? 'Verifying...' : 'Unlock'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
