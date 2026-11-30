/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapPin } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  AuthModal,
  type AuthUser,
  type SavedInquiry,
  type SavedTrainingRegistration,
} from './components/AuthModal';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { ChildTrainingSection } from './components/ChildTrainingSection';
import { Footer } from './components/Footer';
import { GetStartedModal } from './components/GetStartedModal';
import { HeroSection } from './components/HeroSection';
import { LaptopsSection } from './components/LaptopsSection';
import { LocationMapSection } from './components/LocationMapSection';
import { Navbar } from './components/Navbar';
import { PageLoader } from './components/PageLoader';
import { PricingSection } from './components/PricingSection';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import { WhatsAppSection } from './components/WhatsAppSection';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  COMPANY_ADDRESS,
  DEFAULT_WHATSAPP_NUMBER,
  LAPTOP_MODELS,
  PRICING_TIERS,
  TRAINING_PROGRAMS,
  type LaptopModel,
  type PricingTier,
} from './data/workstationData';

const INITIAL_PRICES: Record<string, string> = Object.fromEntries([
  ...PRICING_TIERS.map((tier) => [tier.id, tier.defaultPrice]),
  ...LAPTOP_MODELS.map((laptop) => [laptop.id, laptop.defaultPrice]),
  ...TRAINING_PROGRAMS.map((program) => [program.id, program.defaultPrice]),
]);

export default function App() {
  const [hasEntered, setHasEntered] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [prices, setPrices] = useState<Record<string, string>>(INITIAL_PRICES);
  const [whatsappNumber, setWhatsappNumber] = useState<string>(DEFAULT_WHATSAPP_NUMBER);

  const [getStartedOpen, setGetStartedOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string>('pro');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [inquiries, setInquiries] = useState<SavedInquiry[]>([]);
  const [trainingRegistrations, setTrainingRegistrations] = useState<
    SavedTrainingRegistration[]
  >([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const fetchAccountRecords = useCallback(async (token: string) => {
    setLoadingRecords(true);
    try {
      const [inqRes, trainRes] = await Promise.all([
        fetch('/api/inquiries', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/training-registrations', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (inqRes.ok) {
        const data = (await inqRes.json()) as { inquiries?: SavedInquiry[] };
        setInquiries(Array.isArray(data.inquiries) ? data.inquiries : []);
      }
      if (trainRes.ok) {
        const data = (await trainRes.json()) as {
          registrations?: SavedTrainingRegistration[];
        };
        setTrainingRegistrations(
          Array.isArray(data.registrations) ? data.registrations : []
        );
      }
    } catch {
      // Ignore transient load failures cleanly
    } finally {
      setLoadingRecords(false);
    }
  }, []);

  const handleAuthenticated = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setAuthUser(user);
    void fetchAccountRecords(token);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    setInquiries([]);
    setTrainingRegistrations([]);
  };

  const handleOpenGetStarted = (selection?: PricingTier | LaptopModel) => {
    if (selection) {
      setSelectedItemId(selection.id);
    }
    setGetStartedOpen(true);
  };

  const handleUpdatePrice = (itemId: string, value: string) => {
    setPrices((prev) => ({
      ...prev,
      [itemId]: value,
    }));
  };

  const handleResetPrices = () => {
    setPrices(INITIAL_PRICES);
  };

  const handleLoaderComplete = useCallback(() => {
    setHasEntered(true);
  }, []);

  const floatingWhatsAppHref = buildWhatsAppUrl(
    whatsappNumber,
    `Hello ${BRAND_NAME}! I have an inquiry.`
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-[#0F172A]">
      {!hasEntered && <PageLoader onComplete={handleLoaderComplete} />}

      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Address Strip */}
      <div className="border-b border-[#1E3A6E] bg-[#081226] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-4 py-2 text-xs sm:px-6 lg:px-8">
          <a
            href="#location"
            className="inline-flex items-center gap-2 font-medium text-[#E2E8F0] transition-colors hover:text-white"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" aria-hidden="true" />
            <span>{COMPANY_ADDRESS}</span>
          </a>
          <div className="flex items-center gap-4 text-[#CBD5E1]">
            <a
              href="#location"
              className="font-medium text-[#60A5FA] hover:text-white transition-colors"
            >
              View Map
            </a>
            <a
              href={floatingWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#25D366] transition-colors"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
              <span className="tabular-nums">{whatsappNumber || DEFAULT_WHATSAPP_NUMBER}</span>
            </a>
          </div>
        </div>
      </div>

      <Navbar
        user={authUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onGetStarted={() => handleOpenGetStarted()}
      />

      <main>
        <HeroSection
          whatsappNumber={whatsappNumber}
          onGetStarted={() => handleOpenGetStarted()}
        />
        <LaptopsSection
          prices={prices}
          whatsappNumber={whatsappNumber}
          onSelectLaptop={(laptop) => handleOpenGetStarted(laptop)}
        />
        <ChildTrainingSection
          prices={prices}
          whatsappNumber={whatsappNumber}
          authToken={authToken}
          authUser={authUser}
          onRegistrationSaved={() => {
            if (authToken) {
              void fetchAccountRecords(authToken);
            }
          }}
        />
        <CapabilitiesSection />
        <PricingSection
          prices={prices}
          onUpdatePrice={handleUpdatePrice}
          onResetPrices={handleResetPrices}
          onSelectTier={(tier) => handleOpenGetStarted(tier)}
        />
        <WhatsAppSection
          whatsappNumber={whatsappNumber}
          onUpdateWhatsAppNumber={setWhatsappNumber}
        />
        <LocationMapSection whatsappNumber={whatsappNumber} />
      </main>

      <Footer
        whatsappNumber={whatsappNumber}
        onOpenAuth={() => setAuthModalOpen(true)}
        onGetStarted={() => handleOpenGetStarted()}
      />

      {/* Compact WhatsApp Quick Sign Button */}
      <a
        href={floatingWhatsAppHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with M.M TECH on WhatsApp"
        title="Chat on WhatsApp"
        className="fixed right-4 bottom-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
      >
        <WhatsAppIcon className="h-6 w-6" />
      </a>

      <GetStartedModal
        isOpen={getStartedOpen}
        selectedItemId={selectedItemId}
        prices={prices}
        whatsappNumber={whatsappNumber}
        authToken={authToken}
        authUser={authUser}
        onClose={() => setGetStartedOpen(false)}
        onSelectItemId={setSelectedItemId}
        onInquirySaved={() => {
          if (authToken) {
            void fetchAccountRecords(authToken);
          }
        }}
      />

      <AuthModal
        isOpen={authModalOpen}
        user={authUser}
        inquiries={inquiries}
        trainingRegistrations={trainingRegistrations}
        loadingRecords={loadingRecords}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        onLogout={handleLogout}
      />
    </div>
  );
}
