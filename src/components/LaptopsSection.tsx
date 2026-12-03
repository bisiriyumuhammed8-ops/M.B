import { ChevronLeft, ChevronRight, Eye, Laptop, Pencil, Plus, Truck } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  type LaptopModel,
} from '../data/workstationData';
import { RevealBlock, StaggerCard } from './MotionPrimitives';
import { WhatsAppIcon } from './WhatsAppIcon';

interface LaptopsSectionProps {
  laptops: LaptopModel[];
  prices: Record<string, string>;
  whatsappNumber: string;
  isOwner: boolean;
  onSelectLaptop: (laptop: LaptopModel) => void;
  onRequestDelivery: (laptop: LaptopModel) => void;
  onPreviewLaptop: (laptop: LaptopModel, photoIndex?: number) => void;
  onOpenStoreManager: (tab: 'prices' | 'add-laptop') => void;
  onEditLaptop?: (laptop: LaptopModel) => void;
}

export function LaptopsSection({
  laptops,
  prices,
  whatsappNumber,
  isOwner,
  onSelectLaptop,
  onRequestDelivery,
  onPreviewLaptop,
  onOpenStoreManager,
  onEditLaptop,
}: LaptopsSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [activePhotoById, setActivePhotoById] = useState<Record<string, number>>({});
  const touchStartRef = useRef<Record<string, { x: number; y: number }>>({});
  const lastSwipeAtRef = useRef<number>(0);

  return (
    <section
      id="laptops"
      className="border-b border-slate-200 bg-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <RevealBlock className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-[#2563EB]">
              Available Laptop Brands
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081226] sm:text-3xl text-balance">
              HP, Dell, Lenovo, and Apple Engineering Laptops
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#475569]">
              Browse genuine HP, Dell, Lenovo, and Apple laptops supplied and configured by {BRAND_NAME} for engineering, programming, and everyday work. Click any photo to zoom and inspect it closely.
            </p>
          </div>

          {isOwner && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenStoreManager('prices')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] whitespace-nowrap shrink-0 transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>Edit Prices</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenStoreManager('add-laptop')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#2563EB] bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-[#2563EB] whitespace-nowrap shrink-0 transition-colors hover:bg-[#2563EB] hover:text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add New Laptop</span>
              </button>
            </div>
          )}
        </RevealBlock>

        {laptops.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF] text-[#2563EB]">
              <Laptop className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-[#081226]">
              No Laptops Published Yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">
              {isOwner
                ? 'Your live laptop catalog is currently empty. Add your real laptops in Store Manager to show them to buyers.'
                : `Live laptop listings are published directly by the store owner. Check back soon or message ${BRAND_NAME} on WhatsApp for available stock.`}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => onOpenStoreManager('add-laptop')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add First Laptop</span>
                </button>
              ) : (
                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    `Hello ${BRAND_NAME}! Please share your currently available laptops and prices.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1EBE5D]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>Ask on WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {laptops.map((laptop, index) => {
              const currentPrice = prices[laptop.id] ?? laptop.defaultPrice;
              const gallery = Array.from(
                new Set(
                  (Array.isArray(laptop.images) && laptop.images.length > 0
                    ? laptop.images
                    : [laptop.image]
                  ).filter(Boolean)
                )
              ).slice(0, 4);
              const rawActiveIdx = activePhotoById[laptop.id] ?? 0;
              const activeIdx = rawActiveIdx < gallery.length ? rawActiveIdx : 0;
              const activePhotoUrl = gallery[activeIdx] || laptop.image;
              const imageKey = `${laptop.id}-${activeIdx}`;
              const hasFailed = Boolean(failedImages[imageKey]);
              const whatsappHref = buildWhatsAppUrl(
                whatsappNumber,
                `Hello ${BRAND_NAME}! I am interested in the ${laptop.name} (${currentPrice || '[Price]'}). Can you share availability and specs?`
              );

              return (
                <StaggerCard key={laptop.id} index={index} className="flex">
                  <article className="group flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-[#2563EB]/60 hover:shadow-md">
                    <div>
                      <div
                        className="relative aspect-[4/3] w-full overflow-hidden border-b border-slate-200 bg-[#081226]"
                        onTouchStart={(event) => {
                          if (gallery.length <= 1 || event.touches.length !== 1) return;
                          touchStartRef.current[laptop.id] = {
                            x: event.touches[0].clientX,
                            y: event.touches[0].clientY,
                          };
                        }}
                        onTouchEnd={(event) => {
                          const start = touchStartRef.current[laptop.id];
                          delete touchStartRef.current[laptop.id];
                          if (!start || gallery.length <= 1 || event.changedTouches.length === 0) return;
                          const dx = event.changedTouches[0].clientX - start.x;
                          const dy = event.changedTouches[0].clientY - start.y;
                          if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                            lastSwipeAtRef.current = Date.now();
                            const step = dx < 0 ? 1 : -1;
                            setActivePhotoById((prev) => ({
                              ...prev,
                              [laptop.id]: (activeIdx + step + gallery.length) % gallery.length,
                            }));
                          }
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (Date.now() - lastSwipeAtRef.current < 350) return;
                            onPreviewLaptop(laptop, activeIdx);
                          }}
                          aria-label={`View full picture of ${laptop.name}`}
                          className="relative block h-full w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                        >
                          {!hasFailed ? (
                            <img
                              src={activePhotoUrl}
                              alt={`${laptop.imageAlt} (Photo ${activeIdx + 1} of ${gallery.length})`}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [imageKey]: true }))
                              }
                              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0E1D3B] via-[#12254B] to-[#081226] p-6 text-center">
                              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#2F81F7]/40 bg-[#2F81F7]/15 text-[#60A5FA]">
                                <Laptop className="h-6 w-6" aria-hidden="true" />
                              </div>
                              <p className="mt-3 text-sm font-semibold text-white">
                                {laptop.name}
                              </p>
                            </div>
                          )}
                          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#081226]/80 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors group-hover:bg-[#2563EB]">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>View &amp; Zoom</span>
                          </span>
                        </button>

                        {gallery.length > 1 && (
                          <>
                            <span className="pointer-events-none absolute top-3 left-3 rounded-lg border border-white/20 bg-[#081226]/80 px-2.5 py-1 font-mono text-xs font-semibold text-white tabular-nums backdrop-blur-xs">
                              {activeIdx + 1} / {gallery.length}
                            </span>
                            <button
                              type="button"
                              aria-label={`Previous photo of ${laptop.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActivePhotoById((prev) => ({
                                  ...prev,
                                  [laptop.id]: (activeIdx - 1 + gallery.length) % gallery.length,
                                }));
                              }}
                              className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#081226]/75 text-white transition-colors hover:bg-[#2563EB] cursor-pointer"
                            >
                              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Next photo of ${laptop.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActivePhotoById((prev) => ({
                                  ...prev,
                                  [laptop.id]: (activeIdx + 1) % gallery.length,
                                }));
                              }}
                              className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#081226]/75 text-white transition-colors hover:bg-[#2563EB] cursor-pointer"
                            >
                              <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>

                      {gallery.length > 1 && (
                        <div className="grid grid-cols-4 gap-2 border-b border-slate-200 bg-white px-3 py-2.5">
                          {gallery.map((thumbUrl, thumbIdx) => {
                            const isSelectedThumb = thumbIdx === activeIdx;
                            return (
                              <button
                                key={`${laptop.id}-thumb-${thumbIdx}`}
                                type="button"
                                onClick={() =>
                                  setActivePhotoById((prev) => ({
                                    ...prev,
                                    [laptop.id]: thumbIdx,
                                  }))
                                }
                                aria-label={`Show photo ${thumbIdx + 1} of ${laptop.name}`}
                                aria-pressed={isSelectedThumb}
                                className={`relative aspect-[4/3] overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                                  isSelectedThumb
                                    ? 'border-[#E04F00] ring-1 ring-[#E04F00]/40'
                                    : 'border-slate-200 opacity-75 hover:opacity-100'
                                }`}
                              >
                                <img
                                  src={thumbUrl}
                                  alt={`${laptop.name} view ${thumbIdx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="p-5 sm:p-6">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-semibold text-[#2563EB]">
                          <span>
                            {laptop.category}
                            {laptop.isNewArrival ? ' · New Arrival' : ''}
                          </span>
                          <span className="font-mono text-base font-bold text-[#081226] tabular-nums">
                            {currentPrice || laptop.defaultPrice}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-start justify-between gap-2">
                          <h3 className="text-xl font-semibold tracking-tight text-[#081226]">
                            {laptop.name}
                          </h3>
                          {isOwner && laptop.isCustom && onEditLaptop && (
                            <button
                              type="button"
                              onClick={() => onEditLaptop(laptop)}
                              aria-label={`Edit ${laptop.name}`}
                              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#081226] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                            >
                              <Pencil className="h-3 w-3 text-[#2563EB]" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          )}
                        </div>

                        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                          {laptop.summary}
                        </p>

                        <ul className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
                          {laptop.specs.map((spec) => (
                            <li
                              key={spec}
                              className="py-2.5 text-xs sm:text-sm text-[#1E293B] last:pb-0"
                            >
                              {spec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5 px-5 pb-5 sm:px-6 sm:pb-6">
                      <button
                        type="button"
                        onClick={() => onSelectLaptop(laptop)}
                        className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#E04F00] px-4 py-2.5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-[#F25C05] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
                      >
                        Get Started
                      </button>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => onRequestDelivery(laptop)}
                          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm font-medium text-[#081226] transition-[transform,border-color] duration-150 hover:border-[#2563EB] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
                        >
                          <Truck className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                          <span>Request Delivery</span>
                        </button>

                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm font-medium text-[#081226] transition-[transform,border-color] duration-150 hover:border-[#25D366] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                        >
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#25D366] text-white">
                            <WhatsAppIcon className="h-3 w-3" />
                          </span>
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </article>
                </StaggerCard>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
