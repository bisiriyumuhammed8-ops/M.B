import { Lock, Menu, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BRAND_NAME } from '../data/workstationData';
import type { AuthUser } from './AuthModal';
import { BrandLogo } from './BrandLogo';
import { EASE_SETTLE, ScrollProgressRule } from './MotionPrimitives';

interface NavbarProps {
  user: AuthUser | null;
  isOwner: boolean;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenStoreManager: () => void;
  onGetStarted: () => void;
}

const NAV_LINKS = [
  { label: 'Laptops', href: '#laptops' },
  { label: 'Training', href: '#training' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Delivery', href: '#delivery' },
  { label: 'Location', href: '#location' },
];

export function Navbar({
  user,
  isOwner,
  onOpenAuth,
  onOpenStoreManager,
  onGetStarted,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const accountLabel = user ? user.name.split(' ')[0] : 'Sign In';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Logo + Single-line Brand Wordmark */}
        <a
          href="#system"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 text-base sm:text-lg font-bold tracking-tight text-[#081226] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
        >
          <BrandLogo
            className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-[#081226] object-cover"
            alt={`${BRAND_NAME} logo`}
          />
          <span>{BRAND_NAME}</span>
        </a>

        {/* Zone 2: Concise Single-Line Navigation Links + Account Login */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-[#334155]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 text-[#334155] underline-offset-8 transition-colors duration-150 hover:text-[#081226] hover:underline hover:decoration-[#2563EB] hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
            >
              {link.label}
            </a>
          ))}

          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 font-semibold text-[#2563EB] underline-offset-8 transition-colors duration-150 hover:text-[#081226] hover:underline hover:decoration-[#2563EB] hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] cursor-pointer"
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{accountLabel}</span>
          </button>
        </nav>

        {/* Zone 3: Single Primary Action & Mobile Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="inline-flex md:hidden min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#2563EB] whitespace-nowrap shrink-0 transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="max-w-[76px] truncate">{accountLabel}</span>
          </button>

          <button
            type="button"
            onClick={onGetStarted}
            className="hidden sm:inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#E04F00] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F25C05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
          >
            Get Started
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex md:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#081226] transition-colors hover:border-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-navigation"
            key="mobile-navigation-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: EASE_SETTLE }}
            className="md:hidden overflow-hidden border-t border-slate-200 bg-white"
          >
            <div className="px-4 py-4 sm:px-6">
              <nav aria-label="Mobile" className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-lg px-3 text-base font-medium text-[#334155] transition-colors hover:bg-slate-100 hover:text-[#081226]"
                  >
                    {link.label}
                  </a>
                ))}

                {!user ? (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenAuth('login');
                      }}
                      className="flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#081226] cursor-pointer"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenAuth('register');
                      }}
                      className="flex min-h-[44px] items-center justify-center rounded-xl border border-[#2563EB] bg-[#EFF6FF] px-3 py-2 text-sm font-semibold text-[#2563EB] cursor-pointer"
                    >
                      Create Account
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuth('login');
                    }}
                    className="mt-2 flex min-h-[44px] items-center justify-center rounded-xl border border-[#2563EB]/40 bg-[#EFF6FF] px-3 py-2 text-sm font-semibold text-[#2563EB] cursor-pointer"
                  >
                    My Account ({user.name})
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onGetStarted();
                  }}
                  className="mt-2 flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#E04F00] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] cursor-pointer"
                >
                  Get Started
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenStoreManager();
                  }}
                  className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#334155] transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>{isOwner ? 'Manage Store (Owner)' : 'Store Owner Login'}</span>
                </button>
              </nav>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <ScrollProgressRule />
    </header>
  );
}
