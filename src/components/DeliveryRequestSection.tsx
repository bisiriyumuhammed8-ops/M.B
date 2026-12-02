import {
  AlertCircle,
  CheckCircle2,
  Eye,
  MapPin,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Truck,
  WifiOff,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  BRAND_NAME,
  buildSystemCatalog,
  buildWhatsAppUrl,
  COMPANY_ADDRESS,
  DELIVERY_TIME_WINDOWS,
  DELIVERY_ZONES,
  FORMSPREE_ENDPOINT,
  PRICING_TIERS,
  type LaptopModel,
} from '../data/workstationData';
import { safeFetchJson } from '../utils/network';
import type { AuthUser } from './AuthModal';
import { EASE_SETTLE, RevealBlock } from './MotionPrimitives';
import { WhatsAppIcon } from './WhatsAppIcon';

interface DeliveryRequestSectionProps {
  laptops: LaptopModel[];
  prices: Record<string, string>;
  whatsappNumber: string;
  authToken: string | null;
  authUser: AuthUser | null;
  preselectedItemName: string;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onDeliverySaved: () => void;
  onPreviewSystem: (itemId: string) => void;
}

export function DeliveryRequestSection({
  laptops,
  prices,
  whatsappNumber,
  authToken,
  authUser,
  preselectedItemName,
  onOpenAuth,
  onDeliverySaved,
  onPreviewSystem,
}: DeliveryRequestSectionProps) {
  const deliveryItemOptions = [
    ...laptops.map((laptop) => ({
      id: laptop.id,
      label: laptop.name,
      defaultPrice: laptop.defaultPrice,
    })),
    ...PRICING_TIERS.map((tier) => ({
      id: tier.id,
      label: tier.name,
      defaultPrice: tier.defaultPrice,
    })),
    {
      id: 'custom-repair-delivery',
      label: 'Custom Order / Laptop Pickup & Return',
      defaultPrice: 'Quote on confirmation',
    },
  ];

  const [selectedZoneId, setSelectedZoneId] = useState(DELIVERY_ZONES[0].id);
  const [itemName, setItemName] = useState(deliveryItemOptions[0]?.label ?? '');
  const [quantity, setQuantity] = useState('1');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [preferredWindow, setPreferredWindow] = useState(DELIVERY_TIME_WINDOWS[0]);
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [canRetry, setCanRetry] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<{
    recipientName: string;
    itemName: string;
    quantity: number;
    zoneLabel: string;
    fee: string;
    deliveryAddress: string;
    preferredWindow: string;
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
      setRecipientName((prev) => prev || authUser.name);
      if (authUser.email) {
        setRecipientEmail((prev) => prev || authUser.email);
      }
      if (authUser.phone) {
        setRecipientPhone((prev) => prev || authUser.phone);
      }
    }
  }, [authUser]);

  useEffect(() => {
    if (preselectedItemName) {
      setItemName(preselectedItemName);
      setSubmittedRequest(null);
    }
  }, [preselectedItemName]);

  const activeZone =
    DELIVERY_ZONES.find((zone) => zone.id === selectedZoneId) ?? DELIVERY_ZONES[0];
  const catalogItems = buildSystemCatalog(laptops);
  const matchedCatalogItem = catalogItems.find(
    (item) => item.name === itemName
  );

  const handleSelectZone = (zoneId: string) => {
    setSelectedZoneId(zoneId);
    if (zoneId === 'pickup' && !deliveryAddress.trim()) {
      setDeliveryAddress(COMPANY_ADDRESS);
    }
  };

  const submitDeliveryRequest = async () => {
    setErrorMessage('');
    setCanRetry(false);

    const cleanName = recipientName.trim();
    const cleanPhone = recipientPhone.trim();
    const cleanEmail = recipientEmail.trim();
    const cleanAddress =
      activeZone.id === 'pickup' && !deliveryAddress.trim()
        ? COMPANY_ADDRESS
        : deliveryAddress.trim();
    const cleanNotes = notes.trim();
    const parsedQty = Number.parseInt(quantity, 10);

    if (cleanName.length < 2) {
      setErrorMessage('Please enter the recipient full name.');
      return;
    }
    if (cleanPhone.length < 6) {
      setErrorMessage('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!Number.isInteger(parsedQty) || parsedQty < 1 || parsedQty > 50) {
      setErrorMessage('Please enter a quantity between 1 and 50.');
      return;
    }
    if (cleanAddress.length < 5) {
      setErrorMessage('Please enter the full delivery street address and landmark.');
      return;
    }

    const matchedItem = deliveryItemOptions.find((opt) => opt.label === itemName);
    const itemPrice = matchedItem
      ? prices[matchedItem.id] ?? matchedItem.defaultPrice
      : 'Quote on confirmation';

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
        _subject: `${BRAND_NAME} Delivery Request: ${itemName} (${activeZone.label})`,
        formType: 'Hardware & Laptop Delivery Request',
        recipientName: cleanName,
        email: cleanEmail,
        recipientPhone: cleanPhone,
        itemName,
        itemPrice,
        quantity: parsedQty,
        deliveryZone: activeZone.label,
        deliveryFee: activeZone.fee,
        deliveryAddress: cleanAddress,
        preferredWindow,
        notes: cleanNotes || 'None provided',
      }),
    });

    if (!fsRes.ok) {
      setSubmitting(false);
      const detail = fsRes.data?.errors?.[0]?.message || fsRes.error;
      setErrorMessage(
        detail || 'Could not submit delivery request. Please try again.'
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

    await safeFetchJson('/api/delivery-requests', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        recipientName: cleanName,
        recipientEmail: cleanEmail,
        recipientPhone: cleanPhone,
        itemName,
        quantity: parsedQty,
        deliveryZone: activeZone.label,
        deliveryFee: activeZone.fee,
        deliveryAddress: cleanAddress,
        preferredWindow,
        notes: cleanNotes,
      }),
    });

    setSubmitting(false);
    setSubmittedRequest({
      recipientName: cleanName,
      itemName,
      quantity: parsedQty,
      zoneLabel: activeZone.label,
      fee: activeZone.fee,
      deliveryAddress: cleanAddress,
      preferredWindow,
    });
    setNotes('');

    if (authToken) {
      onDeliverySaved();
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitDeliveryRequest();
  };

  const whatsappDeliveryHref = submittedRequest
    ? buildWhatsAppUrl(
        whatsappNumber,
        `Hello ${BRAND_NAME}! I just submitted a delivery request for ${submittedRequest.quantity}x ${submittedRequest.itemName} to ${submittedRequest.deliveryAddress} (${submittedRequest.zoneLabel}, Fee: ${submittedRequest.fee}, Window: ${submittedRequest.preferredWindow}).`
      )
    : buildWhatsAppUrl(
        whatsappNumber,
        `Hello ${BRAND_NAME}! I want to request delivery for ${itemName} (${activeZone.label}).`
      );

  return (
    <section
      id="delivery"
      className="border-b border-slate-200 bg-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <RevealBlock className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-[#2563EB]">
            Doorstep Dispatch &amp; Pickup
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081226] sm:text-3xl text-balance">
            Request Laptop or Workstation Delivery
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#475569]">
            Order same-day dispatch across Surulere and Lagos or insured nationwide waybill from our office at {COMPANY_ADDRESS}.
          </p>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Delivery Zones & Fees */}
          <RevealBlock delay={0.06} className="space-y-4 lg:col-span-5">
            <div className="space-y-3">
              {DELIVERY_ZONES.map((zone) => {
                const isSelected = zone.id === selectedZoneId;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => handleSelectZone(zone.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-[transform,background-color,border-color,box-shadow] duration-200 hover:-translate-y-0.5 cursor-pointer ${
                      isSelected
                        ? 'border-[#2563EB] bg-[#081226] text-white shadow-sm'
                        : 'border-slate-200 bg-[#F8FAFC] text-[#0F172A] hover:border-[#2563EB]/60 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-semibold">{zone.label}</span>
                      <span className="font-mono text-sm font-bold tabular-nums">
                        {zone.fee}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-xs ${
                        isSelected ? 'text-[#CBD5E1]' : 'text-[#475569]'
                      }`}
                    >
                      {zone.description}
                    </p>
                    <p
                      className={`mt-2 text-[11px] font-semibold ${
                        isSelected ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                      }`}
                    >
                      Estimated time: {zone.eta}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
              <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
                Dispatch Standards
              </p>
              <ul className="mt-3 space-y-2.5 text-xs sm:text-sm text-[#334155]">
                <li className="flex items-start gap-2.5">
                  <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  <span>Pre-tested hardware &amp; sealed protective packaging before dispatch</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  <span>Direct rider verification call prior to arrival</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  <span>Dispatched from {COMPANY_ADDRESS}</span>
                </li>
              </ul>
            </div>
          </RevealBlock>

          {/* Right Column: Delivery Request Form */}
          <RevealBlock
            delay={0.12}
            className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 sm:p-8 lg:col-span-7"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
                <Truck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#081226] sm:text-xl">
                  Schedule a Delivery Request
                </h3>
                <p className="text-xs sm:text-sm text-[#475569]">
                  Selected zone: <span className="font-semibold text-[#081226]">{activeZone.label}</span> ({activeZone.fee})
                </p>
              </div>
            </div>

            {submittedRequest ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: EASE_SETTLE }}
                className="mt-6 space-y-5"
              >
                <div className="flex items-start gap-3 rounded-xl border border-[#2563EB]/30 bg-white p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  <div className="text-sm leading-relaxed text-[#0F172A]">
                    <p className="font-semibold">Delivery request received</p>
                    <p className="mt-1 text-[#334155]">
                      Thank you,{' '}
                      <span className="font-semibold text-[#081226]">
                        {submittedRequest.recipientName}
                      </span>
                      . Your delivery request for{' '}
                      <span className="font-semibold text-[#081226]">
                        {submittedRequest.quantity}x {submittedRequest.itemName}
                      </span>{' '}
                      to{' '}
                      <span className="font-semibold text-[#081226]">
                        {submittedRequest.deliveryAddress}
                      </span>{' '}
                      ({submittedRequest.zoneLabel} — {submittedRequest.fee}) has been sent to{' '}
                      {BRAND_NAME}.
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
                    href={whatsappDeliveryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-[#1EBE5D] active:scale-[0.98]"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    <span>Confirm Dispatch on WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setSubmittedRequest(null)}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#081226] transition-colors hover:border-[#2563EB] cursor-pointer"
                  >
                    Request Another Delivery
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
                      You are currently offline. Turn on mobile data or Wi-Fi to submit this delivery request.
                    </span>
                  </div>
                )}

                {!authUser && (
                  <p className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-[#475569]">
                    Save this delivery to your profile:{' '}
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
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="delivery-item"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Laptop, Workstation, or Service
                    </label>
                    <select
                      id="delivery-item"
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    >
                      {deliveryItemOptions.map((opt) => (
                        <option key={opt.id} value={opt.label}>
                          {opt.label} ({prices[opt.id] || opt.defaultPrice})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-qty"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Quantity
                    </label>
                    <input
                      id="delivery-qty"
                      type="number"
                      min={1}
                      max={50}
                      required
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base sm:text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] tabular-nums"
                    />
                  </div>
                </div>

                {matchedCatalogItem && (
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
                    <button
                      type="button"
                      onClick={() => onPreviewSystem(matchedCatalogItem.id)}
                      aria-label={`View photo of ${matchedCatalogItem.name}`}
                      className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-[#081226] cursor-pointer"
                    >
                      <img
                        src={matchedCatalogItem.image}
                        alt={matchedCatalogItem.imageAlt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#081226]">
                        {matchedCatalogItem.name}
                      </p>
                      <p className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                        {prices[matchedCatalogItem.id] || matchedCatalogItem.defaultPrice}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPreviewSystem(matchedCatalogItem.id)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#081226] transition-colors hover:border-[#2563EB] cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      <span>View Photo</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="delivery-name"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Recipient Full Name
                    </label>
                    <input
                      id="delivery-name"
                      type="text"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Chinedu Okafor"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-phone"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Recipient Phone / WhatsApp
                    </label>
                    <input
                      id="delivery-phone"
                      type="tel"
                      required
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                      placeholder="08012345678"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="delivery-email"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Email Address
                    </label>
                    <input
                      id="delivery-email"
                      type="email"
                      required
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="recipient@example.com"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-window"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Preferred Delivery Window
                    </label>
                    <select
                      id="delivery-window"
                      value={preferredWindow}
                      onChange={(e) => setPreferredWindow(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    >
                      {DELIVERY_TIME_WINDOWS.map((win) => (
                        <option key={win} value={win}>
                          {win}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="delivery-address"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    Full Street Address &amp; Nearest Landmark
                  </label>
                  <input
                    id="delivery-address"
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House number, street name, bus stop or landmark"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="delivery-notes"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    Delivery Instructions (Optional)
                  </label>
                  <textarea
                    id="delivery-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Gate code, receiver name, or software pre-install notes"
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
                        onClick={() => void submitDeliveryRequest()}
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
                    href={whatsappDeliveryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 text-xs font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors"
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#25D366] text-white">
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                    </span>
                    <span>Arrange delivery on WhatsApp</span>
                  </a>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#E04F00] px-6 py-2.5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-[#F25C05] active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer"
                  >
                    <Truck className="h-4 w-4" aria-hidden="true" />
                    <span>{submitting ? 'Sending Request...' : 'Request Delivery'}</span>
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
