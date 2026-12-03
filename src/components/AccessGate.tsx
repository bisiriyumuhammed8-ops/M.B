import {
  AlertCircle,
  Eye,
  EyeOff,
  Globe,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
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
import {
  cleanEmailInput,
  cleanMobileInput,
  safeFetchJson,
  useNetworkReachable,
} from '../utils/network';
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

const DIAL_MATCH_ORDER = [...COUNTRIES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length
);

export function AccessGate({
  whatsappNumber,
  language,
  onLanguageChange,
  onVisitorAuthenticated,
  onOwnerAuthenticated,
}: AccessGateProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'owner'>('login');
  const isOnline = useNetworkReachable();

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

  // Store Owner access fields (creator only via private owner passcode)
  const [adminConfigured, setAdminConfigured] = useState<boolean | null>(null);
  const [ownerPasscode, setOwnerPasscode] = useState('');
  const [ownerConfirmPasscode, setOwnerConfirmPasscode] = useState('');
  const [showOwnerPasscode, setShowOwnerPasscode] = useState(false);

  const [error, setError] = useState('');
  const [canRetry, setCanRetry] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const t = getAuthStrings(language);
  const activeCountry =
    COUNTRIES.find((c) => c.name === countryName) ?? COUNTRIES[0];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('owner') || window.location.hash === '#owner') {
      setMode('owner');
    }
  }, []);

  useEffect(() => {
    if (mode !== 'owner' || adminConfigured !== null) return;
    void safeFetchJson<{ configured?: boolean; error?: string }>('/api/admin/status').then(
      (res) => {
        if (res.ok && res.data) {
          setAdminConfigured(Boolean(res.data.configured));
        } else {
          setAdminConfigured(true);
        }
      }
    );
  }, [mode, adminConfigured]);

  const handleCountryChange = (nextName: string) => {
    setCountryName(nextName);
    const matched = COUNTRIES.find((c) => c.name === nextName);
    if (matched) {
      setCountryCode(matched.dialCode);
    }
  };

  const syncCountryFromDialInput = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed.startsWith('+') || trimmed.includes('@')) return;
    const matched = DIAL_MATCH_ORDER.find((c) => trimmed.startsWith(c.dialCode));
    if (matched) {
      setCountryCode(matched.dialCode);
      setCountryName(matched.name);
    }
  };

  const switchMode = (nextMode: 'login' | 'register' | 'owner') => {
    setMode(nextMode);
    setError('');
    setCanRetry(false);
  };

  const submitVisitorRequest = async () => {
    setError('');
    setCanRetry(false);

    const trimmedName = cleanMobileInput(name);
    const rawIdentifier = cleanMobileInput(identifier);
    const trimmedIdentifier = rawIdentifier.includes('@')
      ? cleanEmailInput(rawIdentifier)
      : rawIdentifier;
    const trimmedEmail = cleanEmailInput(email);
    const trimmedPhone = cleanMobileInput(phone);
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

    const res = await safeFetchJson<{
      token?: string;
      user?: AuthUser;
      error?: string;
    }>(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    setSubmitting(false);

    if (!res.ok || !res.data?.token || !res.data?.user) {
      setError(res.error || 'Unable to sign in. Please verify your details.');
      setCanRetry(res.isNetworkError);
      return;
    }

    setPassword('');
    setConfirmPassword('');
    onVisitorAuthenticated(res.data.token, res.data.user);
  };

  const handleVisitorSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitVisitorRequest();
  };

  const submitOwnerRequest = async () => {
    setError('');
    setCanRetry(false);

    const cleanPasscode = cleanMobileInput(ownerPasscode);
    if (adminConfigured === false) {
      if (cleanPasscode.length < 6) {
        setError('Please choose an owner passcode of at least 6 characters.');
        return;
      }
      if (cleanPasscode !== cleanMobileInput(ownerConfirmPasscode)) {
        setError('Owner passcodes do not match.');
        return;
      }
    } else if (!cleanPasscode) {
      setError('Please enter your private owner passcode.');
      return;
    }

    setSubmitting(true);
    const endpoint =
      adminConfigured === false ? '/api/admin/claim' : '/api/admin/login';
    const res = await safeFetchJson<{ token?: string; error?: string }>(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: cleanPasscode }),
    });
    setSubmitting(false);

    if (!res.ok || !res.data?.token) {
      setError(res.error || 'Access denied. Only the website owner can unlock this.');
      setCanRetry(res.isNetworkError);
      return;
    }

    setOwnerPasscode('');
    setOwnerConfirmPasscode('');
    setAdminConfigured(true);
    onOwnerAuthenticated(res.data.token);
  };

  const handleOwnerSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitOwnerRequest();
  };

  const whatsappHelpHref = buildWhatsAppUrl(
    whatsappNumber || DEFAULT_WHATSAPP_NUMBER,
    `Hello ${BRAND_NAME}! I need assistance signing in to the website.`
  );

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-dvh bg-[#081226] text-white flex flex-col"
    >
      {/* Top Address Header */}
      <div className="border-b border-[#1E3A6E] bg-[#060E1E]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-3 py-2.5 text-xs sm:px-6 lg:px-8">
          <div className="inline-flex min-w-0 items-center gap-2 font-medium text-[#CBD5E1]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" aria-hidden="true" />
            <span className="break-words">{COMPANY_ADDRESS}</span>
          </div>
          <a
            href={whatsappHelpHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 font-medium text-white hover:text-[#25D366] transition-colors"
          >
            <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
            <span className="tabular-nums">
              {whatsappNumber || DEFAULT_WHATSAPP_NUMBER}
            </span>
          </a>
        </div>
      </div>

      {/* Main Gate Layout */}
      <main className="relative flex flex-1 items-start sm:items-center justify-center px-3 py-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.20),_transparent_65%)]"
        />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_SETTLE }}
          className="relative z-10 grid w-full max-w-4xl grid-cols-1 gap-4 sm:gap-8 lg:grid-cols-12 lg:items-center"
        >
          {/* Left Brand Overview */}
          <div className="space-y-2.5 sm:space-y-5 lg:col-span-5">
            <div className="flex items-center gap-3 sm:gap-3.5">
              <BrandLogo
                className="h-11 w-11 sm:h-14 sm:w-14 shrink-0 rounded-2xl border border-[#2563EB]/40 bg-[#0D1E3E] object-cover shadow-lg"
                alt={`${COMPANY_LEGAL_NAME} logo`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] sm:text-xs font-semibold tracking-wider text-[#60A5FA] uppercase">
                  {t.portalBadge}
                </p>
                <h1 className="text-lg font-bold leading-tight tracking-tight text-white break-words sm:text-3xl">
                  {COMPANY_LEGAL_NAME}
                </h1>
              </div>
            </div>

            <p className="text-xs sm:text-base leading-relaxed text-[#CBD5E1]">
              {t.welcomeCopy}
            </p>

            <div className="hidden sm:flex items-start gap-2.5 rounded-2xl border border-[#1E3A6E] bg-[#0B1933]/80 p-4 text-xs text-[#CBD5E1]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
              <span>{t.trustLine}</span>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 text-[#0F172A] shadow-2xl sm:p-8 lg:col-span-7">
            {!isOnline && (
              <div
                role="status"
                className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
              >
                <WifiOff className="h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                <span>
                  You are currently offline. Turn on mobile data or Wi-Fi to sign in.
                </span>
              </div>
            )}

            {/* Country & Language Bar (shown for visitors) */}
            {mode !== 'owner' && (
              <div className="mb-4 sm:mb-5 grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:gap-3 sm:p-3.5">
                <div className="min-w-0">
                  <label
                    htmlFor="gate-country"
                    className="block truncate text-[11px] font-semibold tracking-wide text-[#475569] uppercase"
                  >
                    {t.countryLabel}
                  </label>
                  <select
                    id="gate-country"
                    value={countryName}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    className="mt-1 min-h-[44px] w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-sm font-medium text-[#081226] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={`${c.code}-${c.name}`} value={c.name}>
                        {c.name} ({c.dialCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="gate-language"
                    className="flex items-center gap-1 truncate text-[11px] font-semibold tracking-wide text-[#475569] uppercase"
                  >
                    <Globe className="h-3 w-3 shrink-0 text-[#2563EB]" aria-hidden="true" />
                    <span className="truncate">{t.languageLabel}</span>
                  </label>
                  <select
                    id="gate-language"
                    value={language}
                    onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                    className="mt-1 min-h-[44px] w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-sm font-medium text-[#081226] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.nativeName} ({lang.label})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Responsive Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1.5 sm:grid-cols-3 sm:gap-1 sm:p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`min-h-[44px] rounded-lg px-2 py-2 text-center text-xs font-semibold transition-colors cursor-pointer sm:text-sm truncate ${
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
                className={`min-h-[44px] rounded-lg px-2 py-2 text-center text-xs font-semibold transition-colors cursor-pointer sm:text-sm truncate ${
                  mode === 'register'
                    ? 'bg-[#081226] text-white'
                    : 'text-[#475569] hover:text-[#081226]'
                }`}
              >
                {t.createAccountTab}
              </button>
              <button
                type="button"
                onClick={() => switchMode('owner')}
                className={`col-span-2 sm:col-span-1 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-center text-xs font-semibold transition-colors cursor-pointer sm:px-2 sm:text-sm whitespace-nowrap ${
                  mode === 'owner'
                    ? 'bg-[#2563EB] text-white'
                    : 'border border-[#2563EB]/25 bg-white text-[#2563EB] hover:bg-[#EFF6FF] sm:border-transparent sm:bg-transparent'
                }`}
              >
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Store Owner</span>
              </button>
            </div>

            {mode === 'owner' ? (
              <form onSubmit={handleOwnerSubmit} noValidate className="mt-5 space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF] p-3.5 sm:p-4 text-xs sm:text-sm text-[#081226]">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  <p>
                    {adminConfigured === false
                      ? 'Website Creator Setup: create your private owner passcode so only you can enter directly and manage prices or laptop stock.'
                      : 'Restricted to the website creator only. Enter your private Store Owner passcode to enter directly and manage prices or laptops.'}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="gate-owner-passcode"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    {adminConfigured === false ? 'Create Owner Passcode' : 'Private Owner Passcode'}
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="gate-owner-passcode"
                      type={showOwnerPasscode ? 'text' : 'password'}
                      required
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint={adminConfigured === false ? 'next' : 'go'}
                      value={ownerPasscode}
                      onChange={(e) => setOwnerPasscode(e.target.value)}
                      placeholder="Enter owner passcode"
                      className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-12 pl-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOwnerPasscode((prev) => !prev)}
                      aria-label={showOwnerPasscode ? 'Hide passcode' : 'Show passcode'}
                      className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-[#081226] cursor-pointer"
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
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="go"
                      value={ownerConfirmPasscode}
                      onChange={(e) => setOwnerConfirmPasscode(e.target.value)}
                      placeholder="Re-enter your owner passcode"
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2.5 text-xs font-medium text-orange-900"
                  >
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                      <span className="break-words">{error}</span>
                    </div>
                    {canRetry && (
                      <button
                        type="button"
                        onClick={() => void submitOwnerRequest()}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-md border border-orange-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#081226] hover:border-[#2563EB] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Verifying...'
                    : adminConfigured === false
                    ? 'Save Passcode & Enter Website'
                    : 'Enter Directly as Store Owner'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVisitorSubmit} noValidate className="mt-5 space-y-4">
                {mode === 'login' ? (
                  <div>
                    <label
                      htmlFor="gate-identifier"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      {t.emailOrPhoneLabel}
                    </label>
                    <div className="mt-1.5 flex flex-col min-[420px]:flex-row items-stretch gap-2">
                      {!identifier.includes('@') && (
                        <select
                          aria-label={t.countryNumberLabel}
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="min-h-[46px] w-full min-[420px]:w-32 sm:w-36 shrink-0 rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-base sm:text-sm font-semibold text-[#081226] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                        >
                          {COUNTRIES.map((c) => (
                            <option key={`dial-login-${c.code}-${c.name}`} value={c.dialCode}>
                              {c.code} ({c.dialCode})
                            </option>
                          ))}
                        </select>
                      )}
                      <input
                        id="gate-identifier"
                        type="text"
                        required
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        value={identifier}
                        onChange={(e) => {
                          setIdentifier(e.target.value);
                          syncCountryFromDialInput(e.target.value);
                        }}
                        placeholder={`you@example.com or ${activeCountry.examplePhone}`}
                        className="min-h-[46px] min-w-0 w-full flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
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
                        enterKeyHint="next"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your full name"
                        className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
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
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="gate-phone"
                        className="block text-xs font-semibold text-[#0F172A]"
                      >
                        {t.phoneOptionalLabel}
                      </label>
                      <div className="mt-1.5 flex flex-col min-[420px]:flex-row items-stretch gap-2">
                        <select
                          aria-label={t.countryNumberLabel}
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="min-h-[46px] w-full min-[420px]:w-32 sm:w-36 shrink-0 rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-base sm:text-sm font-semibold text-[#081226] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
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
                          inputMode="tel"
                          autoComplete="tel-national"
                          enterKeyHint="next"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            syncCountryFromDialInput(e.target.value);
                          }}
                          placeholder={activeCountry.examplePhone}
                          className="min-h-[46px] min-w-0 w-full flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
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
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint={mode === 'login' ? 'go' : 'next'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.passwordHint}
                      className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-12 pl-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-[#081226] cursor-pointer"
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
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="go"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={t.confirmPasswordLabel}
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2.5 text-xs font-medium text-orange-900"
                  >
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                      <span className="break-words">{error}</span>
                    </div>
                    {canRetry && (
                      <button
                        type="button"
                        onClick={() => void submitVisitorRequest()}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-md border border-orange-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#081226] hover:border-[#2563EB] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#E04F00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] disabled:opacity-60 cursor-pointer"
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
                        className="inline-flex min-h-[36px] items-center font-semibold text-[#2563EB] hover:underline cursor-pointer"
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
                        className="inline-flex min-h-[36px] items-center font-semibold text-[#2563EB] hover:underline cursor-pointer"
                      >
                        {t.existingAction}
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
