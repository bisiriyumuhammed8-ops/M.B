import { MapPin } from 'lucide-react';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  COMPANY_ADDRESS,
  COMPANY_LEGAL_NAME,
} from '../data/workstationData';
import { WhatsAppIcon } from './WhatsAppIcon';

interface FooterProps {
  whatsappNumber: string;
  onOpenAuth: () => void;
  onGetStarted: () => void;
}

export function Footer({ whatsappNumber, onOpenAuth, onGetStarted }: FooterProps) {
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Hello ${BRAND_NAME}! I need technical support or pricing information.`
  );

  return (
    <footer id="support" className="bg-[#081226] py-12 text-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 border-b border-[#1E3A6E] pb-10 md:flex-row md:items-center md:justify-between">
          <div className="max-w-md">
            <p className="text-base font-bold tracking-tight text-white">
              {COMPANY_LEGAL_NAME}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
              Computer engineering workstations, mobile engineering laptops, children&apos;s computer training, and direct specialist support.
            </p>
            <a
              href="#location"
              className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#60A5FA] hover:text-white transition-colors"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{COMPANY_ADDRESS}</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[#CBD5E1]">
            <a href="#system" className="py-1 hover:text-white transition-colors">
              System
            </a>
            <a href="#laptops" className="py-1 hover:text-white transition-colors">
              Laptops
            </a>
            <a href="#training" className="py-1 hover:text-white transition-colors">
              Training
            </a>
            <a href="#pricing" className="py-1 hover:text-white transition-colors">
              Pricing
            </a>
            <a href="#delivery" className="py-1 hover:text-white transition-colors">
              Delivery
            </a>
            <a href="#location" className="py-1 hover:text-white transition-colors">
              Location
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-1 text-white hover:text-[#25D366] transition-colors"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#25D366] text-white">
                <WhatsAppIcon className="h-3 w-3" />
              </span>
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={onOpenAuth}
              className="py-1 hover:text-white transition-colors cursor-pointer"
            >
              Account
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="py-1 font-semibold text-[#60A5FA] hover:text-white transition-colors cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {COMPANY_LEGAL_NAME}. All rights reserved.</p>
          <p>Workstation engineering, youth computer training &amp; support</p>
        </div>
      </div>
    </footer>
  );
}
