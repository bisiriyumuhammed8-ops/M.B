import { ArrowUpRight, Pencil } from 'lucide-react';
import { useState } from 'react';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  DEFAULT_WHATSAPP_NUMBER,
} from '../data/workstationData';
import { RevealBlock } from './MotionPrimitives';
import { WhatsAppIcon } from './WhatsAppIcon';

interface WhatsAppSectionProps {
  whatsappNumber: string;
  onUpdateWhatsAppNumber: (value: string) => void;
}

const QUICK_TOPICS = [
  'Workstation Pricing Inquiry',
  'Laptop Model Recommendation',
  'Children Computer Training',
  'Technical Support Question',
];

export function WhatsAppSection({
  whatsappNumber,
  onUpdateWhatsAppNumber,
}: WhatsAppSectionProps) {
  const [selectedTopic, setSelectedTopic] = useState(QUICK_TOPICS[0]);
  const [customMessage, setCustomMessage] = useState(
    `Hello ${BRAND_NAME}! I would like to learn more about your workstations, laptops, and training.`
  );
  const [isEditingNumber, setIsEditingNumber] = useState(false);

  const combinedMessage = `${selectedTopic}: ${customMessage}`.trim();
  const whatsappUrl = buildWhatsAppUrl(whatsappNumber, combinedMessage);

  return (
    <section id="whatsapp" className="border-b border-slate-200 bg-[#F8FAFC] py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <RevealBlock className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-8 lg:p-10 shadow-sm">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#25D366] text-white">
                  <WhatsAppIcon className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    Direct WhatsApp Contact
                  </p>
                  <p className="text-sm font-semibold text-[#081226]">
                    {BRAND_NAME} Support &amp; Admissions
                  </p>
                </div>
              </div>

              <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#081226] sm:text-3xl text-balance">
                Reach Us Directly on WhatsApp
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#475569]">
                Ask about workstation specs, engineering laptops, or children&apos;s computer training registration directly on WhatsApp from your phone or computer.
              </p>

              <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#2563EB]">
                      WhatsApp Contact Number
                    </p>
                    {!isEditingNumber && (
                      <p className="mt-1 font-mono text-base font-semibold text-[#081226] tabular-nums">
                        {whatsappNumber || DEFAULT_WHATSAPP_NUMBER}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsEditingNumber((prev) => !prev)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isEditingNumber ? 'Save Number' : 'Edit Number'}</span>
                  </button>
                </div>

                {isEditingNumber && (
                  <div className="mt-3">
                    <label htmlFor="whatsapp-number-input" className="sr-only">
                      WhatsApp phone number with country code
                    </label>
                    <input
                      id="whatsapp-number-input"
                      type="tel"
                      value={whatsappNumber}
                      onChange={(e) => onUpdateWhatsAppNumber(e.target.value)}
                      placeholder="07078187296"
                      className="min-h-[44px] w-full rounded-lg border border-[#2563EB] bg-white px-3.5 py-2 font-mono text-base sm:text-sm text-[#081226] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <p className="mt-1.5 text-xs text-[#64748B]">
                      Include your country code (for example: +234 or +1) so WhatsApp links connect directly.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    Quick Topic
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {QUICK_TOPICS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => setSelectedTopic(topic)}
                        className={`min-h-[44px] rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                          selectedTopic === topic
                            ? 'border-[#2563EB] bg-[#081226] text-white'
                            : 'border-slate-200 bg-[#F8FAFC] text-[#334155] hover:border-[#2563EB]/60 hover:text-[#081226]'
                        }`}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="whatsapp-message"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    Your Message
                  </label>
                  <textarea
                    id="whatsapp-message"
                    rows={3}
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </div>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1EBE5D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  <span>Message on WhatsApp</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
