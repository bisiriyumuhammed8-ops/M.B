import { AlertCircle, CheckCircle2, Eye, RefreshCw, WifiOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  BRAND_NAME,
  buildSystemCatalog,
  buildWhatsAppUrl,
  FORMSPREE_ENDPOINT,
  PRICING_TIERS,
  type LaptopModel,
} from '../data/workstationData';
import { safeFetchJson } from '../utils/network';
import type { AuthUser } from './AuthModal';
import { EASE_SETTLE } from './MotionPrimitives';
import { WhatsAppIcon } from './WhatsAppIcon';

interface GetStartedModalProps {
  isOpen: boolean;
  selectedItemId: string;
  laptops: LaptopModel[];
  prices: Record<string, string>;
  whatsappNumber: string;
  authToken: string | null;
  authUser: AuthUser | null;
  onClose: () => void;
  onSelectItemId: (itemId: string) => void;
  onPreviewSystem: (itemId: string) => void;
  onInquirySaved: () => void;
}

export function GetStartedModal({
  isOpen,
  selectedItemId,
  laptops,
  prices,
  whatsappNumber,
  authToken,
  authUser,
  onClose,
  onSelectItemId,
  onPreviewSystem,
  onInquirySaved,
}: GetStartedModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [canRetry, setCanRetry] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setCanRetry(false);
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (authUser) {
      setFullName((prev) => prev || authUser.name);
      if (authUser.email) {
        setEmail((prev) => prev || authUser.email);
      }
    }
  }, [authUser]);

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

  const catalogItems = buildSystemCatalog(laptops);
  const activeOption =
    catalogItems.find((item) => item.id === selectedItemId) ??
    catalogItems.find((item) => item.id === 'pro') ??
    catalogItems[0];
  const activePrice = prices[activeOption.id] || activeOption.defaultPrice;
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Hello ${BRAND_NAME}! I want to get started with ${activeOption.name} (${activePrice}).`
  );

  const submitInquiry = async () => {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedNotes = notes.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    setCanRetry(false);

    if (!trimmedName || trimmedName.length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    if (!emailPattern.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid work email address.');
      return;
    }

    setErrorMessage('');
    setSubmitting(true);

    const fsRes = await safeFetchJson<{
      error?: string;
      errors?: Array<{ message?: string }>;
    }>(FORMSPREE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: `${BRAND_NAME} Hardware Inquiry: ${activeOption.name}`,
        formType: 'Workstation & Laptop Inquiry',
        name: trimmedName,
        email: trimmedEmail,
        configuration: activeOption.name,
        price: activePrice,
        notes: trimmedNotes || 'None provided',
      }),
    });

    if (!fsRes.ok) {
      setSubmitting(false);
      const detail = fsRes.data?.errors?.[0]?.message || fsRes.error;
      setErrorMessage(
        detail || 'Could not deliver your inquiry. Please try again.'
      );
      setCanRetry(fsRes.isNetworkError);
      return;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }

    await safeFetchJson('/api/inquiries', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        contactName: trimmedName,
        contactEmail: trimmedEmail,
        selectionName: activeOption.name,
        priceDisplay: activePrice,
        notes: trimmedNotes,
      }),
    });

    setSubmitting(false);
    setSubmitted(true);
    if (authToken) {
      onInquirySaved();
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitInquiry();
  };

  const handleClose = () => {
    setSubmitted(false);
    setErrorMessage('');
    setCanRetry(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="get-started-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_SETTLE }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081226]/70 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="get-started-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE_SETTLE }}
            className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 text-[#0F172A] shadow-2xl sm:p-8"
          >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
              Workstation &amp; Laptop Inquiry
            </p>
            <h2 id="get-started-title" className="mt-1 text-xl font-bold text-[#081226] sm:text-2xl">
              Get Started with {BRAND_NAME}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#334155] transition-colors hover:border-[#2563EB] hover:text-[#081226] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 space-y-5 border-t border-slate-200 pt-6">
            <div className="flex items-start gap-3 rounded-xl border border-[#2563EB]/30 bg-[#EFF6FF] p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <div className="text-sm leading-relaxed text-[#0F172A]">
                <p className="font-semibold">Configuration request sent</p>
                <p className="mt-1 text-[#334155]">
                  Thank you, {fullName.trim()}. {BRAND_NAME} has received your request for{' '}
                  <span className="font-semibold text-[#081226]">{activeOption.name}</span>{' '}
                  ({activePrice}) and will respond to{' '}
                  <span className="font-semibold text-[#081226]">{email.trim()}</span>.
                </p>
                {authUser && (
                  <p className="mt-2 text-xs font-medium text-[#2563EB]">
                    Saved to your signed-in account ({authUser.email || authUser.phone || authUser.name}).
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1EBE5D]"
              >
                <WhatsAppIcon className="h-5 w-5" />
                <span>Follow up on WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleClose}
                className="flex min-h-[46px] flex-1 items-center justify-center rounded-xl bg-[#E04F00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] cursor-pointer"
              >
                Return to Page
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {!isOnline && (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
              >
                <WifiOff className="h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                <span>
                  You are currently offline. Turn on mobile data or Wi-Fi to submit this inquiry.
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="tier-select"
                className="block text-xs font-semibold text-[#0F172A]"
              >
                Selected Configuration
              </label>
              <select
                id="tier-select"
                value={selectedItemId}
                onChange={(e) => onSelectItemId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
              >
                <optgroup label="Workstations">
                  {PRICING_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.name} — {prices[tier.id] || tier.defaultPrice}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Engineering Laptops">
                  {laptops.map((laptop) => (
                    <option key={laptop.id} value={laptop.id}>
                      {laptop.name} — {prices[laptop.id] || laptop.defaultPrice}
                    </option>
                  ))}
                </optgroup>
              </select>

              {/* Selected System Picture Preview */}
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
                <button
                  type="button"
                  onClick={() => onPreviewSystem(activeOption.id)}
                  aria-label={`View larger photo of ${activeOption.name}`}
                  className="h-16 w-22 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-[#081226] cursor-pointer"
                >
                  <img
                    src={activeOption.image}
                    alt={activeOption.imageAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#081226]">
                    {activeOption.name}
                  </p>
                  <p className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                    {activePrice}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onPreviewSystem(activeOption.id)}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#081226] transition-colors hover:border-[#2563EB] cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>View Photo</span>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="full-name"
                className="block text-xs font-semibold text-[#0F172A]"
              >
                Full Name
              </label>
              <input
                id="full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jordan Ellis"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label
                htmlFor="work-email"
                className="block text-xs font-semibold text-[#0F172A]"
              >
                Work Email
              </label>
              <input
                id="work-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jordan@engineering-lab.com"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label
                htmlFor="project-notes"
                className="block text-xs font-semibold text-[#0F172A]"
              >
                Hardware or Toolchain Requirements (Optional)
              </label>
              <textarea
                id="project-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="PCB CAD seats, FPGA synthesis targets, or networking speed requirements"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2.5 text-xs font-medium text-orange-900"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
                {canRetry && (
                  <button
                    type="button"
                    onClick={() => void submitInquiry()}
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border border-orange-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#081226] hover:border-[#2563EB] cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 text-xs font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#25D366] text-white">
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                </span>
                <span>Chat on WhatsApp instead</span>
              </a>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#334155] transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] rounded-xl bg-[#E04F00] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Submit Request'}
                </button>
              </div>
            </div>
          </form>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
