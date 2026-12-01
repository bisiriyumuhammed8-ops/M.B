import { Check, Cpu, Eye, Pencil, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import {
  LAPTOP_MODELS,
  PRICING_TIERS,
  TRAINING_PROGRAMS,
  type PricingTier,
} from '../data/workstationData';
import { RevealBlock, StaggerCard } from './MotionPrimitives';

interface PricingSectionProps {
  prices: Record<string, string>;
  onUpdatePrice: (itemId: string, value: string) => void;
  onResetPrices: () => void;
  onSelectTier: (tier: PricingTier) => void;
  onPreviewTier: (tier: PricingTier) => void;
}

export function PricingSection({
  prices,
  onUpdatePrice,
  onResetPrices,
  onSelectTier,
  onPreviewTier,
}: PricingSectionProps) {
  const [isEditingPrices, setIsEditingPrices] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const hasCustomPrices = [
    ...PRICING_TIERS,
    ...LAPTOP_MODELS,
    ...TRAINING_PROGRAMS,
  ].some((item) => (prices[item.id] ?? item.defaultPrice) !== item.defaultPrice);

  return (
    <section id="pricing" className="border-b border-slate-200 bg-[#F8FAFC] py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <RevealBlock className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-[#2563EB]">
              Workstation Pricing
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081226] sm:text-3xl text-balance">
              Clear System Configurations and Included Engineering Tools
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#475569]">
              Compare what each configuration includes, with transparent pricing across individual, team, and lab deployments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {hasCustomPrices && (
              <button
                type="button"
                onClick={onResetPrices}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#334155] whitespace-nowrap shrink-0 transition-colors hover:border-[#2563EB] hover:text-[#081226] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Prices</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsEditingPrices((prev) => !prev)}
              aria-pressed={isEditingPrices}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer ${
                isEditingPrices
                  ? 'border-[#2563EB] bg-[#2563EB] text-white'
                  : 'border-slate-300 bg-white text-[#334155] hover:border-[#2563EB] hover:text-[#081226]'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEditingPrices ? 'Done Editing' : 'Customize Prices'}</span>
            </button>
          </div>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
          {PRICING_TIERS.map((tier, index) => {
            const currentPrice = prices[tier.id] ?? tier.defaultPrice;
            const isFeatured = Boolean(tier.featured);

            return (
              <StaggerCard key={tier.id} index={index} className="flex">
                <article
                  className={`group flex w-full flex-col justify-between rounded-2xl border p-5 sm:p-7 transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-md ${
                    isFeatured
                      ? 'border-[#2563EB] bg-[#081226] text-white'
                      : 'border-slate-200 bg-white text-[#0F172A]'
                  }`}
                >
                <div>
                  <button
                    type="button"
                    onClick={() => onPreviewTier(tier)}
                    aria-label={`View full picture of ${tier.name}`}
                    className={`relative mb-5 block aspect-[4/3] w-full overflow-hidden rounded-xl border text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                      isFeatured
                        ? 'border-[#1E3A6E] bg-[#0E1D3B]'
                        : 'border-slate-200 bg-[#081226]'
                    }`}
                  >
                    {!failedImages[tier.id] ? (
                      <img
                        src={tier.image}
                        alt={tier.imageAlt}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [tier.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-white">
                        <Cpu className="h-8 w-8 text-[#60A5FA]" aria-hidden="true" />
                        <p className="mt-2 text-sm font-semibold">{tier.name}</p>
                      </div>
                    )}
                    <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#081226]/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs transition-colors group-hover:bg-[#2563EB]">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View Photo</span>
                    </span>
                  </button>

                  {tier.featuredLabel && (
                    <p className="mb-2 text-xs font-semibold tracking-wide text-[#60A5FA]">
                      {tier.featuredLabel}
                    </p>
                  )}

                  <h3 className="text-xl font-semibold tracking-tight">
                    {tier.name}
                  </h3>
                  <p
                    className={`mt-1.5 text-sm ${
                      isFeatured ? 'text-[#CBD5E1]' : 'text-[#475569]'
                    }`}
                  >
                    {tier.subtitle}
                  </p>

                  {/* Prominent Price Block */}
                  <div
                    className={`mt-6 border-y py-5 ${
                      isFeatured ? 'border-[#1E3A6E]' : 'border-slate-200'
                    }`}
                  >
                    {isEditingPrices ? (
                      <div className="space-y-2">
                        <label
                          htmlFor={`price-input-${tier.id}`}
                          className={`block text-xs font-medium ${
                            isFeatured ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                          }`}
                        >
                          Custom price
                        </label>
                        <input
                          id={`price-input-${tier.id}`}
                          type="text"
                          value={currentPrice}
                          onChange={(e) => onUpdatePrice(tier.id, e.target.value)}
                          placeholder={tier.defaultPrice}
                          className={`min-h-[44px] w-full rounded-lg border px-3 py-2 font-mono text-2xl font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                            isFeatured
                              ? 'border-[#2F81F7] bg-[#0E1D3B] text-white'
                              : 'border-[#2563EB] bg-[#F8FAFC] text-[#081226]'
                          }`}
                        />
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-mono text-3xl font-bold tracking-tight sm:text-4xl tabular-nums">
                          {currentPrice || tier.defaultPrice}
                        </span>
                        <span
                          className={`text-sm ${
                            isFeatured ? 'text-[#94A3B8]' : 'text-[#64748B]'
                          }`}
                        >
                          <span aria-hidden="true">/ </span>
                          {tier.billingNote}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Included Items List */}
                  <div className="mt-6">
                    <p
                      className={`text-xs font-semibold tracking-wide ${
                        isFeatured ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                      }`}
                    >
                      What is included
                    </p>
                    <ul className="mt-4 space-y-3.5">
                      {tier.includes.map((item) => (
                        <li
                          key={item}
                          className={`flex items-start gap-3 text-sm leading-relaxed ${
                            isFeatured ? 'text-[#E2E8F0]' : 'text-[#334155]'
                          }`}
                        >
                          <Check
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isFeatured ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-8 pt-2">
                  <button
                    type="button"
                    onClick={() => onSelectTier(tier)}
                    className={`flex min-h-[48px] w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer ${
                      isFeatured
                        ? 'bg-[#E04F00] text-white hover:bg-[#F25C05]'
                        : 'border border-[#2563EB]/40 bg-[#F8FAFC] text-[#081226] hover:border-[#E04F00] hover:bg-[#E04F00] hover:text-white'
                    }`}
                  >
                    Get Started
                  </button>
                </div>
                </article>
              </StaggerCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
