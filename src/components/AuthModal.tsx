import { AlertCircle, LogOut, UserCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { BRAND_NAME } from '../data/workstationData';
import { EASE_SETTLE } from './MotionPrimitives';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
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
  user,
  inquiries,
  trainingRegistrations,
  deliveryRequests,
  loadingRecords,
  onClose,
  onAuthenticated,
  onLogout,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (mode === 'register' && trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email: trimmedEmail, password }
          : { name: trimmedName, email: trimmedEmail, password };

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
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
              {user ? `${BRAND_NAME} Account` : `${BRAND_NAME} Portal`}
            </p>
            <h2 id="auth-modal-title" className="mt-1 text-xl font-bold text-[#081226] sm:text-2xl">
              {user
                ? user.name
                : mode === 'login'
                ? 'Sign In to Your Account'
                : 'Create an Account'}
            </h2>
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
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
                <UserCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#081226]">{user.name}</p>
                <p className="truncate text-xs text-[#64748B]">{user.email}</p>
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
                <p className="mt-2 text-sm text-[#64748B]">Loading saved configurations...</p>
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
                <p className="mt-2 text-sm text-[#64748B]">Loading delivery requests...</p>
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

            <button
              type="button"
              onClick={onLogout}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#081226] transition-colors hover:border-[#E04F00] hover:bg-[#E04F00] hover:text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="mt-6">
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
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
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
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
              {mode === 'register' && (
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
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Ellis"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-[#0F172A]"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-[#0F172A]"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                />
              </div>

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
                  ? 'Sign In'
                  : 'Create Account'}
              </button>
            </form>
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
