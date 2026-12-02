import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { BRAND_NAME, COMPANY_LEGAL_NAME } from '../data/workstationData';
import { BrandLogo } from './BrandLogo';
import { EASE_SETTLE } from './MotionPrimitives';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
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
  user: AuthUser | null;
  inquiries: SavedInquiry[];
  trainingRegistrations: SavedTrainingRegistration[];
  deliveryRequests: SavedDeliveryRequest[];
  loadingRecords: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onLogout: () => void;
}

export function AuthModal({
  isOpen,
  initialMode = 'login',
  user,
  inquiries,
  trainingRegistrations,
  deliveryRequests,
  loadingRecords,
  onClose,
  onAuthenticated,
  onLogout,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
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
    setStatusNotice('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setStatusNotice('');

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
      setStatusNotice(
        mode === 'register'
          ? 'Your account has been created and you are now signed in.'
          : 'You are now signed in to your account.'
      );
      onAuthenticated(data.token, data.user);
    } catch {
      setError('Network error while connecting to the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081226]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE_SETTLE }}
            className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-[#0F172A] shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <BrandLogo
                  className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-[#081226] object-cover"
                  alt={`${COMPANY_LEGAL_NAME} logo`}
                />
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    {user ? `${BRAND_NAME} Account` : `${BRAND_NAME} Account Portal`}
                  </p>
                  <h2
                    id="auth-modal-title"
                    className="mt-0.5 text-xl font-bold text-[#081226] sm:text-2xl"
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
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#334155] transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {user ? (
              <div className="mt-6 space-y-6">
                {statusNotice && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-[#2563EB]/30 bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-semibold text-[#081226]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                    <span>{statusNotice}</span>
                  </div>
                )}

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
                    <UserCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#081226]">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-[#64748B]">
                      {[user.email, user.phone].filter(Boolean).join(' · ')}
                    </p>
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
                          <div className="flex items-baseline justify-between gap-2">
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
                          <div className="flex items-baseline justify-between gap-2">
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
                          <div className="flex items-baseline justify-between gap-2">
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
                    className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#E04F00] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] cursor-pointer"
                  >
                    Continue to Website
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusNotice('');
                      onLogout();
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#081226] transition-colors hover:border-[#E04F00] hover:bg-[#E04F00] hover:text-white cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6">
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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
                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      mode === 'register'
                        ? 'bg-[#081226] text-white'
                        : 'text-[#475569] hover:text-[#081226]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                  {mode === 'login' ? (
                    <div>
                      <label
                        htmlFor="auth-identifier"
                        className="block text-xs font-semibold text-[#0F172A]"
                      >
                        Email Address or Phone Number
                      </label>
                      <input
                        id="auth-identifier"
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
                          htmlFor="auth-name"
                          className="block text-xs font-semibold text-[#0F172A]"
                        >
                          Full Name
                        </label>
                        <input
                          id="auth-name"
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
                          htmlFor="auth-email"
                          className="block text-xs font-semibold text-[#0F172A]"
                        >
                          Email Address (Optional if entering phone)
                        </label>
                        <input
                          id="auth-email"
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
                          htmlFor="auth-phone"
                          className="block text-xs font-semibold text-[#0F172A]"
                        >
                          Phone Number (Optional if entering email)
                        </label>
                        <input
                          id="auth-phone"
                          type="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="08012345678"
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={
                          mode === 'login' ? 'current-password' : 'new-password'
                        }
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
                        htmlFor="auth-confirm-password"
                        className="block text-xs font-semibold text-[#0F172A]"
                      >
                        Confirm Password
                      </label>
                      <input
                        id="auth-confirm-password"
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
                      <AlertCircle
                        className="h-4 w-4 shrink-0 text-[#E04F00]"
                        aria-hidden="true"
                      />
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
                      ? 'Sign In'
                      : 'Create Account'}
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
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
