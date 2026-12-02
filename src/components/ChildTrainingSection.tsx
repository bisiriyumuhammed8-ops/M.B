import { AlertCircle, Check, CheckCircle2, GraduationCap, RefreshCw, WifiOff } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  FORMSPREE_ENDPOINT,
  TRAINING_PROGRAMS,
  TRAINING_SCHEDULES,
} from '../data/workstationData';
import { safeFetchJson } from '../utils/network';
import type { AuthUser } from './AuthModal';
import { EASE_SETTLE, RevealBlock } from './MotionPrimitives';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ChildTrainingSectionProps {
  prices: Record<string, string>;
  whatsappNumber: string;
  authToken: string | null;
  authUser: AuthUser | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onRegistrationSaved: () => void;
}

export function ChildTrainingSection({
  prices,
  whatsappNumber,
  authToken,
  authUser,
  onOpenAuth,
  onRegistrationSaved,
}: ChildTrainingSectionProps) {
  const [selectedProgram, setSelectedProgram] = useState(TRAINING_PROGRAMS[0].title);
  const [schedule, setSchedule] = useState(TRAINING_SCHEDULES[0]);
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [canRetry, setCanRetry] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    childName: string;
    program: string;
    schedule: string;
  } | null>(null);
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
      setParentName((prev) => prev || authUser.name);
      if (authUser.email) {
        setParentEmail((prev) => prev || authUser.email);
      }
      if (authUser.phone) {
        setParentPhone((prev) => prev || authUser.phone);
      }
    }
  }, [authUser]);

  const submitRegistration = async () => {
    setErrorMessage('');
    setCanRetry(false);

    const cleanParentName = parentName.trim();
    const cleanParentEmail = parentEmail.trim();
    const cleanParentPhone = parentPhone.trim();
    const cleanChildName = childName.trim();
    const cleanNotes = notes.trim();
    const parsedAge = Number.parseInt(childAge, 10);

    if (cleanParentName.length < 2) {
      setErrorMessage('Please enter the parent or guardian full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanParentEmail)) {
      setErrorMessage('Please enter a valid parent email address.');
      return;
    }
    if (cleanParentPhone.length < 6) {
      setErrorMessage('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (cleanChildName.length < 2) {
      setErrorMessage('Please enter your child’s full name.');
      return;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 5 || parsedAge > 18) {
      setErrorMessage('Please enter a child age between 5 and 18.');
      return;
    }

    const matchedProgram = TRAINING_PROGRAMS.find((p) => p.title === selectedProgram);
    const programPrice = matchedProgram
      ? prices[matchedProgram.id] ?? matchedProgram.defaultPrice
      : '₦25,000';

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
        _subject: `${BRAND_NAME} Child Training Registration: ${cleanChildName}`,
        formType: 'Parent Child Computer Training Registration',
        parentName: cleanParentName,
        email: cleanParentEmail,
        parentPhone: cleanParentPhone,
        childName: cleanChildName,
        childAge: parsedAge,
        program: selectedProgram,
        programFee: `${programPrice} / month`,
        schedule,
        notes: cleanNotes || 'None provided',
      }),
    });

    if (!fsRes.ok) {
      setSubmitting(false);
      const detail = fsRes.data?.errors?.[0]?.message || fsRes.error;
      setErrorMessage(
        detail || 'Could not submit registration. Please try again.'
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

    await safeFetchJson('/api/training-registrations', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        parentName: cleanParentName,
        parentEmail: cleanParentEmail,
        parentPhone: cleanParentPhone,
        childName: cleanChildName,
        childAge: parsedAge,
        program: selectedProgram,
        schedule,
        notes: cleanNotes,
      }),
    });

    setSubmitting(false);
    setSubmittedRecord({
      childName: cleanChildName,
      program: selectedProgram,
      schedule,
    });
    setChildName('');
    setChildAge('');
    setNotes('');

    if (authToken) {
      onRegistrationSaved();
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitRegistration();
  };

  const whatsappConfirmHref = submittedRecord
    ? buildWhatsAppUrl(
        whatsappNumber,
        `Hello ${BRAND_NAME}! I just registered my child ${submittedRecord.childName} for "${submittedRecord.program}" (${submittedRecord.schedule}).`
      )
    : buildWhatsAppUrl(
        whatsappNumber,
        `Hello ${BRAND_NAME}! I have a question about registering my child for computer training.`
      );

  return (
    <section id="training" className="border-b border-slate-200 bg-[#F8FAFC] py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <RevealBlock className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-[#2563EB]">
            {BRAND_NAME} Youth Academy
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081226] sm:text-3xl text-balance">
            Register Your Children for Computer Training
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#475569]">
            Practical, instructor-led computer literacy, coding, and hardware engineering classes designed for young learners aged 5 to 18.
          </p>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: 3 Age-Appropriate Training Tracks */}
          <RevealBlock delay={0.06} className="space-y-4 lg:col-span-5">
            {TRAINING_PROGRAMS.map((program) => {
              const isSelected = selectedProgram === program.title;
              const currentPrice = prices[program.id] ?? program.defaultPrice;

              return (
                <button
                  key={program.id}
                  type="button"
                  onClick={() => setSelectedProgram(program.title)}
                  className={`w-full rounded-2xl border p-5 text-left transition-[transform,background-color,border-color,box-shadow] duration-200 hover:-translate-y-0.5 cursor-pointer ${
                    isSelected
                      ? 'border-[#2563EB] bg-[#081226] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-[#0F172A] hover:border-[#2563EB]/60'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                      }`}
                    >
                      {program.ageRange}
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums">
                      {currentPrice || program.defaultPrice}{' '}
                      <span
                        className={`font-sans text-xs font-normal ${
                          isSelected ? 'text-[#94A3B8]' : 'text-[#64748B]'
                        }`}
                      >
                        / {program.billingPeriod}
                      </span>
                    </span>
                  </div>

                  <h3 className="mt-2 text-lg font-semibold tracking-tight">
                    {program.title}
                  </h3>
                  <p
                    className={`mt-1.5 text-sm leading-relaxed ${
                      isSelected ? 'text-[#CBD5E1]' : 'text-[#475569]'
                    }`}
                  >
                    {program.summary}
                  </p>

                  <ul className="mt-4 space-y-2">
                    {program.topics.map((topic) => (
                      <li
                        key={topic}
                        className={`flex items-start gap-2 text-xs sm:text-sm ${
                          isSelected ? 'text-[#E2E8F0]' : 'text-[#334155]'
                        }`}
                      >
                        <Check
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            isSelected ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </RevealBlock>

          {/* Right Column: Parent Registration Form */}
          <RevealBlock
            delay={0.12}
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 lg:col-span-7"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#081226] sm:text-xl">
                  Parent Child Registration Form
                </h3>
                <p className="text-xs sm:text-sm text-[#475569]">
                  Enroll your child in an upcoming {BRAND_NAME} computer training class.
                </p>
              </div>
            </div>

            {submittedRecord ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: EASE_SETTLE }}
                className="mt-6 space-y-5"
              >
                <div className="flex items-start gap-3 rounded-xl border border-[#2563EB]/30 bg-[#EFF6FF] p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  <div className="text-sm leading-relaxed text-[#0F172A]">
                    <p className="font-semibold">Child training registration sent</p>
                    <p className="mt-1 text-[#334155]">
                      <span className="font-semibold text-[#081226]">{submittedRecord.childName}</span>{' '}
                      has been registered for{' '}
                      <span className="font-semibold text-[#081226]">{submittedRecord.program}</span>{' '}
                      ({submittedRecord.schedule}).
                    </p>
                    {authUser && (
                      <p className="mt-2 text-xs font-medium text-[#2563EB]">
                        Saved to your signed-in parent account ({authUser.email || authUser.phone || authUser.name}).
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <a
                    href={whatsappConfirmHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1EBE5D]"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    <span>Confirm on WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setSubmittedRecord(null)}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#081226] transition-colors hover:border-[#2563EB] cursor-pointer"
                  >
                    Register Another Child
                  </button>
                </div>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                {!isOnline && (
                  <div
                    role="status"
                    className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
                  >
                    <WifiOff className="h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                    <span>
                      You are currently offline. Turn on mobile data or Wi-Fi to submit this registration.
                    </span>
                  </div>
                )}
                {!authUser && (
                  <p className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#475569]">
                    Want to track your child&apos;s enrollment later?{' '}
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Create an account
                    </button>{' '}
                    or{' '}
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login')}
                      className="font-semibold text-[#081226] hover:underline cursor-pointer"
                    >
                      sign in
                    </button>
                    .
                  </p>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="parent-name"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Parent / Guardian Name
                    </label>
                    <input
                      id="parent-name"
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="Amina Bello"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="parent-phone"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Parent Phone / WhatsApp
                    </label>
                    <input
                      id="parent-phone"
                      type="tel"
                      required
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="parent-email"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    Parent Email Address
                  </label>
                  <input
                    id="parent-email"
                    type="email"
                    required
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="parent@example.com"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="child-name"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Child&apos;s Full Name
                    </label>
                    <input
                      id="child-name"
                      type="text"
                      required
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      placeholder="Sadiq Bello"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="child-age"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Child&apos;s Age (5–18)
                    </label>
                    <input
                      id="child-age"
                      type="number"
                      min={5}
                      max={18}
                      required
                      value={childAge}
                      onChange={(e) => setChildAge(e.target.value)}
                      placeholder="12"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="training-program"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Training Track
                    </label>
                    <select
                      id="training-program"
                      value={selectedProgram}
                      onChange={(e) => setSelectedProgram(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    >
                      {TRAINING_PROGRAMS.map((program) => (
                        <option key={program.id} value={program.title}>
                          {program.title} ({program.ageRange})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="training-schedule"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Preferred Schedule
                    </label>
                    <select
                      id="training-schedule"
                      value={schedule}
                      onChange={(e) => setSchedule(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    >
                      {TRAINING_SCHEDULES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="training-notes"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    Learning Goals or Notes (Optional)
                  </label>
                  <textarea
                    id="training-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Beginner level, interest in coding, or hardware building"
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
                        onClick={() => void submitRegistration()}
                        className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border border-orange-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#081226] hover:border-[#2563EB] cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <a
                    href={whatsappConfirmHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 text-xs font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors"
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#25D366] text-white">
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                    </span>
                    <span>Ask about classes on WhatsApp</span>
                  </a>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#E04F00] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
                  >
                    {submitting ? 'Registering...' : 'Register Child'}
                  </button>
                </div>
              </form>
            )}
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
