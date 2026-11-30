/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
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
import { Navbar } from './components/Navbar';
import { PageLoader } from './components/PageLoader';
import { PricingSection } from './components/PricingSection';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import { WhatsAppSection } from './components/WhatsAppSection';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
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
