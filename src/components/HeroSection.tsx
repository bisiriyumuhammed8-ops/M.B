import { ArrowRight, Cpu, Eye, Truck } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  COMPANY_LEGAL_NAME,
  SYSTEM_HIGHLIGHTS,
} from '../data/workstationData';
import { EASE_SETTLE } from './MotionPrimitives';
import { WhatsAppIcon } from './WhatsAppIcon';

interface HeroSectionProps {
  whatsappNumber: string;
  onGetStarted: () => void;
  onPreviewHeroSystem: () => void;
}

const WORKSTATION_IMAGE = '/src/assets/images/hero_engineering_workstation_1796041770234.jpg';

export function HeroSection({
  whatsappNumber,
  onGetStarted,
  onPreviewHeroSystem,
}: HeroSectionProps) {
  const [imageError, setImageError] = useState(false);

  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Hello ${BRAND_NAME}! I would like to ask about your computer engineering workstations, laptops, and training.`
  );

  return (
    <section
      id="system"
      className="relative overflow-hidden border-b border-slate-200 bg-[#081226] bg-[radial-gradient(ellipse_at_top_right,_rgba(37,99,235,0.22),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(56,189,248,0.10),_transparent_50%)]"
    >
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 sm:pt-12 sm:pb-14 lg:px-8 lg:pt-16 lg:pb-18">
        <div className="grid grid-cols-1 items-stretch gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Title, Short Description, Prominent CTA */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: EASE_SETTLE }}
            className="flex flex-col justify-center lg:col-span-6"
          >
            <p className="text-sm font-semibold tracking-wide text-[#60A5FA]">
              {COMPANY_LEGAL_NAME} • Computer Engineering &amp; Training
            </p>

            <h1
              className="mt-3 font-bold tracking-tight text-white text-balance"
              style={{ fontSize: 'clamp(1.875rem, 4.5vw, 3.5rem)', lineHeight: 1.12 }}
            >
              Built for Hardware Design, Systems Code, and Youth Training
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#CBD5E1] sm:mt-5 sm:text-lg">
              {BRAND_NAME} brings together precision engineering workstations, developer laptops, high-speed networking, and hands-on computer training for children and teams.
            </p>

            <div className="mt-7 flex flex-col gap-3.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={onGetStarted}
                className="group inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#E04F00] px-7 py-3.5 text-base font-semibold text-white whitespace-nowrap shrink-0 transition-[transform,background-color] duration-150 hover:bg-[#F25C05] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>

              <a
                href="#delivery"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#2F81F7]/45 bg-[#0E1D3B] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-[transform,background-color,border-color] duration-150 hover:border-[#60A5FA] hover:bg-[#12254B] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
              >
                <Truck className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
                <span>Request Delivery</span>
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl border border-[#2F81F7]/45 bg-[#0E1D3B] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-[transform,background-color,border-color] duration-150 hover:border-[#25D366] hover:bg-[#12254B] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#25D366] text-white">
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                </span>
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </motion.div>

          {/* Right Column: Workstation Product Image with Resilient Fallback */}
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.52, delay: 0.08, ease: EASE_SETTLE }}
            className="lg:col-span-6"
          >
            <button
              type="button"
              onClick={onPreviewHeroSystem}
              aria-label="View full picture of M.M TECH SOLUTION Engineering Pro Workstation"
              className="group relative block h-full min-h-[240px] w-full sm:min-h-[300px] overflow-hidden rounded-2xl border border-[#2F81F7]/35 bg-[#0E1D3B] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
            >
              {!imageError ? (
                <img
                  src={WORKSTATION_IMAGE}
                  alt="M.M TECH SOLUTION computer engineering workstation tower beside dual monitors displaying PCB schematics and systems code"
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02] lg:h-full"
                />
              ) : (
                <div className="flex h-full min-h-[260px] flex-col items-center justify-center bg-gradient-to-br from-[#0E1D3B] via-[#12254B] to-[#081226] p-8 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#2F81F7]/40 bg-[#2F81F7]/15 text-[#60A5FA]">
                    <Cpu className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <p className="mt-4 text-base font-semibold text-white">
                    {COMPANY_LEGAL_NAME} Engineering Workstation
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[#94A3B8]">
                    Dual-display hardware design and systems programming workstation chassis.
                  </p>
                </div>
              )}
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#081226]/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors group-hover:bg-[#2563EB]">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View System Photo</span>
              </span>
            </button>
          </motion.div>
        </div>

        {/* Full-Width Engineering Overview Strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: EASE_SETTLE }}
          className="mt-10 grid grid-cols-1 gap-5 border-t border-[#1E3A6E] pt-7 sm:mt-12 sm:grid-cols-2 sm:gap-6 sm:pt-8 lg:grid-cols-4"
        >
          {SYSTEM_HIGHLIGHTS.map((item) => (
            <div key={item.label} className="space-y-1">
              <p className="text-xs font-medium text-[#60A5FA]">{item.label}</p>
              <p className="text-sm font-medium text-white">{item.value}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
