import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  RefreshCw,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  COUNTRIES,
  getAuthStrings,
  LANGUAGES,
  type LanguageCode,
} from '../data/localeData';
import { BRAND_NAME, COMPANY_LEGAL_NAME } from '../data/workstationData';
import {
  cleanEmailInput,
  cleanMobileInput,
  safeFetchJson,
  useNetworkReachable,
} from '../utils/network';
import { BrandLogo } from './BrandLogo';
import { EASE_SETTLE } from './MotionPrimitives';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  country?: string;
  countryCode?: string;
  language?: string;
}

export interface SavedInquiry {
  id: string;
  selectionName: string;
  priceDisplay: string;
  notes: string;
  createdAt: string;
}

export interface SavedTrainingRegistration {
  id: string;
  childName: string;
  childAge: number;
  program: string;
  schedule: string;
  createdAt: string;
}

export interface SavedDeliveryRequest {
  id: string;
  itemName: string;
  quantity: number;
  deliveryZone: string;
  deliveryFee: string;
  deliveryAddress: string;
  preferredWindow: string;
  createdAt: string;
}

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  language: LanguageCode;
  user: AuthUser | null;
  inquiries: SavedInquiry[];
  trainingRegistrations: SavedTrainingRegistration[];
  deliveryRequests: SavedDeliveryRequest[];
  loadingRecords: boolean;
  onClose: () => void;
  onLanguageChange: (lang: LanguageCode) => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onRefreshRecords?: () => void;
  onLogout: () => void;
}

const DIAL_MATCH_ORDER = [...COUNTRIES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length
);

export function AuthModal({
  isOpen,
  initialMode = 'login',
  language,
  user,
  inquiries,
  trainingRegistrations,
  deliveryRequests,
  loadingRecords,
  onClose,
  onLanguageChange,
  onAuthenticated,
  onRefreshRecords,
  onLogout,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [countryName, setCountryName] = useState('Nigeria');
  const [countryCode, setCountryCode] = useState('+234');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [canRetry, setCanRetry] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isOnline = useNetworkReachable();

  const t = getAuthStrings(language);
  const activeCountry =
    COUNTRIES.find((c) => c.name === countryName) ?? COUNTRIES[0];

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

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
      setCanRetry(false);
      setStatusNotice('');
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError('');
    setCanRetry(false);
    setStatusNotice('');
  };

  const submitAuthRequest = async () => {
    setError('');
    setCanRetry(false);
    setStatusNotice('');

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
    setStatusNotice(
      mode === 'register'
        ? 'Your account has been created and you are now signed in.'
        : 'You are now signed in to your account.'
    );
    onAuthenticated(res.data.token, res.data.user);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitAuthRequest();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="auth-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_SETTLE }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#081226]/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            dir={language === 'ar' ? 'rtl' : 'ltr'}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE_SETTLE }}
            className="relative max-h-[94dvh] sm:max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl rounded-b-none sm:rounded-2xl border border-slate-200 bg-white p-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-[#0F172A] shadow-2xl sm:p-8"
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden"
            />

            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <BrandLogo
                  className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-[#081226] object-cover"
                  alt={`${COMPANY_LEGAL_NAME} logo`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold tracking-wide text-[#2563EB]">
                    {user ? `${BRAND_NAME} Account` : `${BRAND_NAME} Account Portal`}
                  </p>
                  <h2
                    id="auth-modal-title"
                    className="mt-0.5 text-lg leading-tight font-bold text-[#081226] break-words sm:text-2xl"
                  >
                    {user
                      ? user.name
                      : mode === 'login'
                      ? 'Sign In to Your Account'
                      : 'Create an Account'}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close account modal"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#334155] transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {user ? (
              <div className="mt-5 space-y-5 sm:mt-6 sm:space-y-6">
                {statusNotice && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-[#2563EB]/30 bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-semibold text-[#081226]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                    <span>{statusNotice}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
                      <UserCheck className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#081226]">
                        {user.name}
                      </p>
                      <p className="break-words text-xs text-[#64748B]">
                        {[user.email, user.phone, user.country].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  {onRefreshRecords && (
                    <button
                      type="button"
                      onClick={onRefreshRecords}
                      disabled={loadingRecords}
                      aria-label="Refresh saved records"
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#081226] transition-colors hover:border-[#2563EB] disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 text-[#2563EB] ${loadingRecords ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{loadingRecords ? 'Syncing' : 'Refresh'}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:p-3 text-center">
                    <p className="font-mono text-lg font-bold text-[#081226] tabular-nums">
                      {loadingRecords ? '—' : trainingRegistrations.length}
                    </p>
                    <p className="text-[11px] font-medium text-[#64748B]">Training</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:p-3 text-center">
                    <p className="font-mono text-lg font-bold text-[#081226] tabular-nums">
                      {loadingRecords ? '—' : inquiries.length}
                    </p>
                    <p className="text-[11px] font-medium text-[#64748B]">Hardware</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:p-3 text-center">
                    <p className="font-mono text-lg font-bold text-[#081226] tabular-nums">
                      {loadingRecords ? '—' : deliveryRequests.length}
                    </p>
                    <p className="text-[11px] font-medium text-[#64748B]">Delivery</p>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    Registered Children (Computer Training)
                  </h3>
                  {loadingRecords ? (
                    <p className="mt-2 text-sm text-[#64748B]">Loading registrations...</p>
                  ) : trainingRegistrations.length === 0 ? (
                    <p className="mt-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-sm text-[#475569]">
                      No children registered yet. Use the Computer Training form while signed in to view enrollments here.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2.5">
                      {trainingRegistrations.map((reg) => (
                        <li
                          key={reg.id}
                          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-sm font-semibold text-[#081226]">
                              {reg.childName} (Age {reg.childAge})
                            </p>
                            <span className="text-xs font-medium text-[#2563EB]">
                              {reg.schedule}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#475569]">{reg.program}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    Saved Hardware Requests
                  </h3>
                  {loadingRecords ? (
                    <p className="mt-2 text-sm text-[#64748B]">
                      Loading saved configurations...
                    </p>
                  ) : inquiries.length === 0 ? (
                    <p className="mt-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-sm text-[#475569]">
                      No saved workstation or laptop requests yet.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2.5">
                      {inquiries.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-sm font-semibold text-[#081226]">
                              {item.selectionName}
                            </p>
                            <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                              {item.priceDisplay}
                            </span>
                          </div>
                          {item.notes && (
                            <p className="mt-1 text-xs text-[#475569]">{item.notes}</p>
                          )}
                          <p className="mt-1.5 text-[11px] text-[#64748B]">
                            Submitted {new Date(item.createdAt).toLocaleDateString()}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    Saved Delivery Requests
                  </h3>
                  {loadingRecords ? (
                    <p className="mt-2 text-sm text-[#64748B]">
                      Loading delivery requests...
                    </p>
                  ) : deliveryRequests.length === 0 ? (
                    <p className="mt-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-sm text-[#475569]">
                      No saved delivery requests yet.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2.5">
                      {deliveryRequests.map((reqItem) => (
                        <li
                          key={reqItem.id}
                          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-sm font-semibold text-[#081226]">
                              {reqItem.quantity}x {reqItem.itemName}
                            </p>
                            <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                              {reqItem.deliveryFee}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#475569]">
                            {reqItem.deliveryZone} · {reqItem.deliveryAddress}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#E04F00] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] cursor-pointer"
                  >
                    Continue to Website
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusNotice('');
                      onLogout();
                    }}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#081226] transition-colors hover:border-[#E04F00] hover:bg-[#E04F00] hover:text-white cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 sm:mt-6">
                {!isOnline && (
                  <div
                    role="status"
                    className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
                  >
                    <WifiOff className="h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                    <span>
                      You are currently offline. Reconnect to mobile data or Wi-Fi to continue.
                    </span>
                  </div>
                )}

                <div className="mb-4 grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:p-3">
                  <div className="min-w-0">
                    <label
                      htmlFor="auth-modal-country"
                      className="block truncate text-[11px] font-semibold tracking-wide text-[#475569] uppercase"
                    >
                      {t.countryLabel}
                    </label>
                    <select
                      id="auth-modal-country"
                      value={countryName}
                      onChange={(e) => handleCountryChange(e.target.value)}
                      className="mt-1 min-h-[44px] w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-xs font-medium text-[#081226] focus:border-[#2563EB] focus:outline-none"
                    >
                      {COUNTRIES.map((c) => (
                        <option key={`modal-country-${c.code}-${c.name}`} value={c.name}>
                          {c.name} ({c.dialCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="auth-modal-language"
                      className="block truncate text-[11px] font-semibold tracking-wide text-[#475569] uppercase"
                    >
                      {t.languageLabel}
                    </label>
                    <select
                      id="auth-modal-language"
                      value={language}
                      onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                      className="mt-1 min-h-[44px] w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-xs font-medium text-[#081226] focus:border-[#2563EB] focus:outline-none"
                    >
                      {LANGUAGES.map((lang) => (
                        <option key={`modal-lang-${lang.code}`} value={lang.code}>
                          {lang.nativeName} ({lang.label})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`min-h-[44px] rounded-lg px-2 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer truncate ${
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
                    className={`min-h-[44px] rounded-lg px-2 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer truncate ${
                      mode === 'register'
                        ? 'bg-[#081226] text-white'
                        : 'text-[#475569] hover:text-[#081226]'
                    }`}
                  >
                    {t.createAccountTab}
                  </button>
                </div>

                <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4 sm:mt-5">
                  {mode === 'login' ? (
                    <div>
                      <label
                        htmlFor="auth-identifier"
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
                            className="min-h-[46px] w-full min-[420px]:w-32 shrink-0 rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-base sm:text-xs font-semibold text-[#081226] focus:border-[#2563EB] focus:outline-none"
                          >
                            {COUNTRIES.map((c) => (
                              <option key={`modal-dial-in-${c.code}-${c.name}`} value={c.dialCode}>
                                {c.code} ({c.dialCode})
                              </option>
                            ))}
                          </select>
                        )}
                        <input
                          id="auth-identifier"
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
                    </div>
                  ) : (
                    <>
                      <div>
                        <label
                          htmlFor="auth-name"
                          className="block text-xs font-semibold text-[#0F172A]"
                        >
                          {t.fullNameLabel}
                        </label>
                        <input
                          id="auth-name"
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
                          htmlFor="auth-email"
                          className="block text-xs font-semibold text-[#0F172A]"
                        >
                          {t.emailOptionalLabel}
                        </label>
                        <input
                          id="auth-email"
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
                          htmlFor="auth-phone"
                          className="block text-xs font-semibold text-[#0F172A]"
                        >
                          {t.phoneOptionalLabel}
                        </label>
                        <div className="mt-1.5 flex flex-col min-[420px]:flex-row items-stretch gap-2">
                          <select
                            aria-label={t.countryNumberLabel}
                            value={countryCode}
                            onChange={(e) => setCountryCode(e.target.value)}
                            className="min-h-[46px] w-full min-[420px]:w-32 shrink-0 rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-base sm:text-xs font-semibold text-[#081226] focus:border-[#2563EB] focus:outline-none"
                          >
                            {COUNTRIES.map((c) => (
                              <option key={`modal-dial-reg-${c.code}-${c.name}`} value={c.dialCode}>
                                {c.code} ({c.dialCode})
                              </option>
                            ))}
                          </select>
                          <input
                            id="auth-phone"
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
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-[#0F172A]"
                      >
                        {t.passwordLabel}
                      </label>
                      <span className="text-[11px] text-[#64748B]">{t.passwordHint}</span>
                    </div>
                    <div className="relative mt-1.5">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={
                          mode === 'login' ? 'current-password' : 'new-password'
                        }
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
                        htmlFor="auth-confirm-password"
                        className="block text-xs font-semibold text-[#0F172A]"
                      >
                        {t.confirmPasswordLabel}
                      </label>
                      <input
                        id="auth-confirm-password"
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
                      <div className="flex min-w-0 flex-1 items-start gap-2">
                        <AlertCircle
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#E04F00]"
                          aria-hidden="true"
                        />
                        <span className="break-words">{error}</span>
                      </div>
                      {canRetry && (
                        <button
                          type="button"
                          onClick={() => void submitAuthRequest()}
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
                      ? t.signInTab
                      : t.createAccountTab}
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
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
