import {
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Truck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  COMPANY_LEGAL_NAME,
  type SystemCatalogItem,
} from '../data/workstationData';
import { EASE_SETTLE } from './MotionPrimitives';
import { WhatsAppIcon } from './WhatsAppIcon';

interface SystemPreviewModalProps {
  systemId: string | null;
  catalogItems: SystemCatalogItem[];
  prices: Record<string, string>;
  whatsappNumber: string;
  onClose: () => void;
  onSelectSystemId: (systemId: string) => void;
  onOrderSystem: (item: SystemCatalogItem) => void;
  onRequestDelivery: (item: SystemCatalogItem) => void;
}

const ZOOM_LEVELS = [50, 100, 150, 200] as const;
type ZoomPercent = (typeof ZOOM_LEVELS)[number];

export function SystemPreviewModal({
  systemId,
  catalogItems,
  prices,
  whatsappNumber,
  onClose,
  onSelectSystemId,
  onOrderSystem,
  onRequestDelivery,
}: SystemPreviewModalProps) {
  const [zoomPercent, setZoomPercent] = useState<ZoomPercent>(100);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const currentIndex = systemId
    ? catalogItems.findIndex((item) => item.id === systemId)
    : -1;
  const activeSystem =
    currentIndex >= 0 ? catalogItems[currentIndex] : null;

  useEffect(() => {
    setZoomPercent(100);
  }, [systemId]);

  useEffect(() => {
    if (!systemId || catalogItems.length === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && currentIndex >= 0) {
        const nextIndex = (currentIndex + 1) % catalogItems.length;
        onSelectSystemId(catalogItems[nextIndex].id);
      } else if (event.key === 'ArrowLeft' && currentIndex >= 0) {
        const prevIndex =
          (currentIndex - 1 + catalogItems.length) % catalogItems.length;
        onSelectSystemId(catalogItems[prevIndex].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [systemId, currentIndex, catalogItems, onClose, onSelectSystemId]);

  const handleStep = (direction: -1 | 1) => {
    if (currentIndex < 0 || catalogItems.length === 0) return;
    const nextIndex =
      (currentIndex + direction + catalogItems.length) % catalogItems.length;
    onSelectSystemId(catalogItems[nextIndex].id);
  };

  const stepZoom = (direction: -1 | 1) => {
    const idx = ZOOM_LEVELS.indexOf(zoomPercent);
    const nextIdx = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, idx + direction));
    setZoomPercent(ZOOM_LEVELS[nextIdx]);
  };

  const cycleImageZoom = () => {
    if (zoomPercent === 100) setZoomPercent(150);
    else if (zoomPercent === 150) setZoomPercent(50);
    else setZoomPercent(100);
  };

  return (
    <AnimatePresence>
      {activeSystem && (
        <motion.div
          key="system-preview-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_SETTLE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081226]/80 p-2 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="system-preview-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EASE_SETTLE }}
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0F172A] shadow-2xl"
          >
            {/* Header */}
            <div className="flex flex-col gap-2.5 border-b border-slate-200 bg-[#F8FAFC] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex items-start justify-between gap-3 min-w-0">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold tracking-wide text-[#2563EB]">
                    {COMPANY_LEGAL_NAME} · {activeSystem.category}
                  </p>
                  <h2
                    id="system-preview-title"
                    className="truncate text-base font-bold text-[#081226] sm:text-xl"
                  >
                    {activeSystem.name}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close system picture viewer"
                  className="flex sm:hidden min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#334155] transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 sm:justify-end shrink-0">
                {/* Zoom Controls including explicit 50% zoom */}
                <div
                  role="group"
                  aria-label="Image zoom controls"
                  className="inline-flex w-full justify-between sm:w-auto sm:justify-start items-center rounded-lg border border-slate-300 bg-white p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => stepZoom(-1)}
                    disabled={zoomPercent === 50}
                    aria-label="Zoom out"
                    title="Zoom out"
                    className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[#334155] transition-colors hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {ZOOM_LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setZoomPercent(level)}
                      aria-pressed={zoomPercent === level}
                      className={`min-h-[34px] sm:min-h-[32px] flex-1 sm:flex-none rounded-md px-2 font-mono text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        zoomPercent === level
                          ? 'bg-[#2563EB] text-white'
                          : 'text-[#334155] hover:bg-slate-100'
                      }`}
                    >
                      {level}%
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => stepZoom(1)}
                    disabled={zoomPercent === 200}
                    aria-label="Zoom in"
                    title="Zoom in"
                    className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[#334155] transition-colors hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close system picture viewer"
                  className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white text-[#334155] transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
              {/* Left: Large Photo Stage */}
              <div className="relative flex flex-col justify-between bg-[#081226] lg:col-span-7">
                <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#081226]">
                  {!failedImages[activeSystem.id] ? (
                    <img
                      src={activeSystem.image}
                      alt={activeSystem.imageAlt}
                      referrerPolicy="no-referrer"
                      onClick={cycleImageZoom}
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [activeSystem.id]: true,
                        }))
                      }
                      style={{ transform: `scale(${zoomPercent / 100})` }}
                      className="h-full w-full object-contain transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-zoom-in"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center text-white">
                      <Cpu className="h-10 w-10 text-[#60A5FA]" aria-hidden="true" />
                      <p className="mt-3 text-base font-semibold">{activeSystem.name}</p>
                    </div>
                  )}

                  {/* Zoom indicator */}
                  <span className="pointer-events-none absolute left-3 bottom-3 rounded-lg border border-white/20 bg-[#081226]/75 px-2.5 py-1 font-mono text-xs font-semibold text-white tabular-nums">
                    {zoomPercent}%
                  </span>

                  {/* Prev / Next Overlay Controls */}
                  <button
                    type="button"
                    onClick={() => handleStep(-1)}
                    aria-label="Previous system picture"
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#081226]/75 text-white transition-colors hover:bg-[#2563EB] cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStep(1)}
                    aria-label="Next system picture"
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#081226]/75 text-white transition-colors hover:bg-[#2563EB] cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {/* Thumbnail Strip */}
                <div className="flex items-center gap-2 overflow-x-auto border-t border-[#1E3A6E] bg-[#0B1730] px-3 py-2.5">
                  {catalogItems.map((item) => {
                    const isActive = item.id === activeSystem.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectSystemId(item.id)}
                        title={item.name}
                        aria-label={`View photo of ${item.name}`}
                        className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                          isActive
                            ? 'border-[#E04F00] opacity-100'
                            : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: System Price, Specs, and Actions */}
              <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-4">
                    <span className="text-xs font-semibold text-[#2563EB]">
                      {activeSystem.kind === 'laptop'
                        ? activeSystem.isNewArrival
                          ? 'Laptop · New Arrival'
                          : 'Laptop Specification'
                        : 'Workstation System'}
                    </span>
                    <span className="font-mono text-2xl font-bold text-[#081226] tabular-nums">
                      {prices[activeSystem.id] || activeSystem.defaultPrice}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-[#475569]">
                    {activeSystem.summary}
                  </p>

                  <p className="mt-5 text-xs font-semibold tracking-wide text-[#081226]">
                    Included Hardware &amp; Features
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {activeSystem.specs.map((spec) => (
                      <li
                        key={spec}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-[#334155]"
                      >
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
                          aria-hidden="true"
                        />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 space-y-2.5 border-t border-slate-200 pt-5">
                  <button
                    type="button"
                    onClick={() => onOrderSystem(activeSystem)}
                    className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#E04F00] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] cursor-pointer"
                  >
                    Order This System
                  </button>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onRequestDelivery(activeSystem)}
                      className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[#081226] transition-colors hover:border-[#2563EB] cursor-pointer"
                    >
                      <Truck className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                      <span>Request Delivery</span>
                    </button>

                    <a
                      href={buildWhatsAppUrl(
                        whatsappNumber,
                        `Hello ${BRAND_NAME}! I viewed the ${activeSystem.name} (${
                          prices[activeSystem.id] || activeSystem.defaultPrice
                        }) photo on your site and would like to buy it.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[#081226] transition-colors hover:border-[#25D366]"
                    >
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#25D366] text-white">
                        <WhatsAppIcon className="h-3 w-3" />
                      </span>
                      <span>Ask on WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
