/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapPin } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { AccessGate } from './components/AccessGate';
import {
  AuthModal,
  type AuthUser,
  type SavedDeliveryRequest,
  type SavedInquiry,
  type SavedTrainingRegistration,
} from './components/AuthModal';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { ChildTrainingSection } from './components/ChildTrainingSection';
import { DeliveryRequestSection } from './components/DeliveryRequestSection';
import { Footer } from './components/Footer';
import { GetStartedModal } from './components/GetStartedModal';
import { HeroSection } from './components/HeroSection';
import { LaptopsSection } from './components/LaptopsSection';
import { LocationMapSection } from './components/LocationMapSection';
import { Navbar } from './components/Navbar';
import { PageLoader } from './components/PageLoader';
import { PricingSection } from './components/PricingSection';
import { StoreManagerModal } from './components/StoreManagerModal';
import { SystemPreviewModal } from './components/SystemPreviewModal';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import { WhatsAppSection } from './components/WhatsAppSection';
import { AUTH_TRANSLATIONS, type LanguageCode } from './data/localeData';
import {
  BRAND_NAME,
  buildSystemCatalog,
  buildWhatsAppUrl,
  COMPANY_ADDRESS,
  DEFAULT_WHATSAPP_NUMBER,
  LAPTOP_MODELS,
  PRICING_TIERS,
  TRAINING_PROGRAMS,
  type LaptopModel,
  type PricingTier,
  type SystemCatalogItem,
} from './data/workstationData';
import { safeFetchJson } from './utils/network';

const INITIAL_PRICES: Record<string, string> = Object.fromEntries([
  ...PRICING_TIERS.map((tier) => [tier.id, tier.defaultPrice]),
  ...LAPTOP_MODELS.map((laptop) => [laptop.id, laptop.defaultPrice]),
  ...TRAINING_PROGRAMS.map((program) => [program.id, program.defaultPrice]),
]);

export default function App() {
  const [hasEntered, setHasEntered] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [customLaptops, setCustomLaptops] = useState<LaptopModel[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>(INITIAL_PRICES);
  const [whatsappNumber, setWhatsappNumber] = useState<string>(DEFAULT_WHATSAPP_NUMBER);

  const [getStartedOpen, setGetStartedOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string>('pro');
  const [deliveryItemName, setDeliveryItemName] = useState<string>('');
  const [previewSystemId, setPreviewSystemId] = useState<string | null>(null);

  const [storeManagerOpen, setStoreManagerOpen] = useState(false);
  const [storeManagerTab, setStoreManagerTab] = useState<'prices' | 'add-laptop' | 'orders'>('prices');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [requireVisitorLogin, setRequireVisitorLogin] = useState(true);
  const [language, setLanguage] = useState<LanguageCode>('en');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [inquiries, setInquiries] = useState<SavedInquiry[]>([]);
  const [trainingRegistrations, setTrainingRegistrations] = useState<
    SavedTrainingRegistration[]
  >([]);
  const [deliveryRequests, setDeliveryRequests] = useState<SavedDeliveryRequest[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);

    const handleOwnerShortcut = (event: KeyboardEvent) => {
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        setStoreManagerTab('prices');
        setStoreManagerOpen(true);
      }
    };
    window.addEventListener('keydown', handleOwnerShortcut);

    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
      window.removeEventListener('keydown', handleOwnerShortcut);
    };
  }, []);

  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    let ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }
    ogUrlMeta.setAttribute('content', canonicalUrl);
  }, []);

  useEffect(() => {
    void safeFetchJson<{ requireVisitorLogin?: boolean; error?: string }>(
      '/api/access-config'
    ).then((res) => {
      if (res.ok && res.data && typeof res.data.requireVisitorLogin === 'boolean') {
        setRequireVisitorLogin(res.data.requireVisitorLogin);
      }
    });
  }, []);

  const activeToken = authToken || adminToken;
  const hasWebsiteAccess = !requireVisitorLogin || Boolean(authUser || adminToken);

  useEffect(() => {
    if (!hasWebsiteAccess) return;
    void safeFetchJson<{
      customPrices?: Record<string, string>;
      customLaptops?: LaptopModel[];
      error?: string;
    }>('/api/catalog', {
      headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined,
    }).then((res) => {
      if (!res.ok || !res.data) return;
      const loadedLaptops = Array.isArray(res.data.customLaptops)
        ? res.data.customLaptops
        : [];
      setCustomLaptops(loadedLaptops);

      const customLaptopDefaults = Object.fromEntries(
        loadedLaptops.map((item) => [item.id, item.defaultPrice])
      );
      const overrides =
        res.data.customPrices && typeof res.data.customPrices === 'object'
          ? res.data.customPrices
          : {};
      setPrices({
        ...INITIAL_PRICES,
        ...customLaptopDefaults,
        ...overrides,
      });
    });
  }, [hasWebsiteAccess, activeToken]);

  const fetchAccountRecords = useCallback(async (token: string) => {
    setLoadingRecords(true);
    try {
      const [inqRes, trainRes, delivRes] = await Promise.all([
        safeFetchJson<{ inquiries?: SavedInquiry[]; error?: string }>(
          '/api/inquiries',
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        ),
        safeFetchJson<{
          registrations?: SavedTrainingRegistration[];
          error?: string;
        }>('/api/training-registrations', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        safeFetchJson<{
          deliveryRequests?: SavedDeliveryRequest[];
          error?: string;
        }>('/api/delivery-requests', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (inqRes.ok && inqRes.data) {
        setInquiries(
          Array.isArray(inqRes.data.inquiries) ? inqRes.data.inquiries : []
        );
      }
      if (trainRes.ok && trainRes.data) {
        setTrainingRegistrations(
          Array.isArray(trainRes.data.registrations)
            ? trainRes.data.registrations
            : []
        );
      }
      if (delivRes.ok && delivRes.data) {
        setDeliveryRequests(
          Array.isArray(delivRes.data.deliveryRequests)
            ? delivRes.data.deliveryRequests
            : []
        );
      }
    } finally {
      setLoadingRecords(false);
    }
  }, []);

  const handleAuthenticated = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setAuthUser(user);
    if (user.language && user.language in AUTH_TRANSLATIONS) {
      setLanguage(user.language as LanguageCode);
    }
    void fetchAccountRecords(token);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    setInquiries([]);
    setTrainingRegistrations([]);
    setDeliveryRequests([]);
  };

  const openAuthModal = (mode: 'login' | 'register' = 'login') => {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  };

  const handleOpenGetStarted = (selection?: PricingTier | LaptopModel | SystemCatalogItem) => {
    if (selection) {
      setSelectedItemId(selection.id);
    }
    setGetStartedOpen(true);
  };

  const handleRequestDelivery = (item: LaptopModel | SystemCatalogItem) => {
    setDeliveryItemName(item.name);
    const target = document.getElementById('delivery');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openStoreManager = (tab: 'prices' | 'add-laptop' | 'orders' = 'prices') => {
    setStoreManagerTab(tab);
    setStoreManagerOpen(true);
  };

  const handleResetPrices = async () => {
    if (!adminToken) {
      openStoreManager('prices');
      return;
    }
    const res = await safeFetchJson('/api/admin/prices/reset', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const customLaptopDefaults = Object.fromEntries(
        customLaptops.map((item) => [item.id, item.defaultPrice])
      );
      setPrices({
        ...INITIAL_PRICES,
        ...customLaptopDefaults,
      });
    } else if (res.status === 401) {
      setAdminToken(null);
      openStoreManager('prices');
    }
  };

  const handleLoaderComplete = useCallback(() => {
    setHasEntered(true);
  }, []);

  const allLaptops = [...customLaptops, ...LAPTOP_MODELS];
  const catalogItems = buildSystemCatalog(allLaptops);

  const floatingWhatsAppHref = buildWhatsAppUrl(
    whatsappNumber,
    `Hello ${BRAND_NAME}! I have an inquiry.`
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`min-h-screen overflow-x-hidden ${
          hasWebsiteAccess ? 'bg-white text-[#0F172A]' : 'bg-[#081226] text-white'
        }`}
      >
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

      {!hasWebsiteAccess ? (
        hasEntered ? (
          <AccessGate
            whatsappNumber={whatsappNumber}
            language={language}
            onLanguageChange={setLanguage}
            onVisitorAuthenticated={handleAuthenticated}
            onOwnerAuthenticated={(token) => setAdminToken(token)}
          />
        ) : null
      ) : (
        <>
          {/* Top Address Strip */}
          <div className="border-b border-[#1E3A6E] bg-[#081226] text-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-3 py-2 text-xs sm:px-6 lg:px-8">
              <a
                href="#location"
                className="inline-flex min-w-0 items-center gap-2 font-medium text-[#E2E8F0] transition-colors hover:text-white"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" aria-hidden="true" />
                <span className="min-w-0 break-words">{COMPANY_ADDRESS}</span>
              </a>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#CBD5E1]">
                <a
                  href="#location"
                  className="font-medium text-[#60A5FA] hover:text-white transition-colors"
                >
                  View Map
                </a>
                {authUser ? (
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="font-medium text-white hover:text-[#60A5FA] transition-colors cursor-pointer"
                  >
                    Account ({authUser.name.split(' ')[0]})
                  </button>
                ) : adminToken ? (
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openStoreManager('prices')}
                      className="font-semibold text-[#60A5FA] hover:text-white transition-colors cursor-pointer"
                    >
                      Owner Mode
                    </button>
                    <span aria-hidden="true" className="text-[#475569]">
                      /
                    </span>
                    <button
                      type="button"
                      onClick={() => setAdminToken(null)}
                      className="font-medium text-white hover:text-[#E04F00] transition-colors cursor-pointer"
                    >
                      Lock
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openAuthModal('login')}
                      className="font-medium text-white hover:text-[#60A5FA] transition-colors cursor-pointer"
                    >
                      Sign In
                    </button>
                    <span aria-hidden="true" className="text-[#475569]">
                      /
                    </span>
                    <button
                      type="button"
                      onClick={() => openAuthModal('register')}
                      className="font-semibold text-[#60A5FA] hover:text-white transition-colors cursor-pointer"
                    >
                      Create Account
                    </button>
                  </div>
                )}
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
            onOpenAuth={openAuthModal}
            onGetStarted={() => handleOpenGetStarted()}
          />

      <main>
        <HeroSection
          whatsappNumber={whatsappNumber}
          onGetStarted={() => handleOpenGetStarted()}
          onPreviewHeroSystem={() => setPreviewSystemId('pro')}
        />
        <LaptopsSection
          laptops={allLaptops}
          prices={prices}
          whatsappNumber={whatsappNumber}
          isOwner={Boolean(adminToken)}
          onSelectLaptop={(laptop) => handleOpenGetStarted(laptop)}
          onRequestDelivery={handleRequestDelivery}
          onPreviewLaptop={(laptop) => setPreviewSystemId(laptop.id)}
          onOpenStoreManager={openStoreManager}
        />
        <ChildTrainingSection
          prices={prices}
          whatsappNumber={whatsappNumber}
          authToken={authToken}
          authUser={authUser}
          onOpenAuth={openAuthModal}
          onRegistrationSaved={() => {
            if (authToken) {
              void fetchAccountRecords(authToken);
            }
          }}
        />
        <CapabilitiesSection />
        <PricingSection
          laptops={allLaptops}
          prices={prices}
          isOwner={Boolean(adminToken)}
          onResetPrices={() => {
            void handleResetPrices();
          }}
          onSelectTier={(tier) => handleOpenGetStarted(tier)}
          onPreviewTier={(tier) => setPreviewSystemId(tier.id)}
          onOpenStoreManager={openStoreManager}
        />
        <DeliveryRequestSection
          laptops={allLaptops}
          prices={prices}
          whatsappNumber={whatsappNumber}
          authToken={authToken}
          authUser={authUser}
          preselectedItemName={deliveryItemName}
          onOpenAuth={openAuthModal}
          onPreviewSystem={(itemId) => setPreviewSystemId(itemId)}
          onDeliverySaved={() => {
            if (authToken) {
              void fetchAccountRecords(authToken);
            }
          }}
        />
        <WhatsAppSection
          whatsappNumber={whatsappNumber}
          onUpdateWhatsAppNumber={setWhatsappNumber}
        />
        <LocationMapSection whatsappNumber={whatsappNumber} />
      </main>

      <Footer
        whatsappNumber={whatsappNumber}
        user={authUser}
        isOwner={Boolean(adminToken)}
        onOpenAuth={openAuthModal}
        onOpenStoreManager={() => openStoreManager('prices')}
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
        laptops={allLaptops}
        prices={prices}
        whatsappNumber={whatsappNumber}
        authToken={authToken}
        authUser={authUser}
        onClose={() => setGetStartedOpen(false)}
        onSelectItemId={setSelectedItemId}
        onPreviewSystem={(itemId) => setPreviewSystemId(itemId)}
        onInquirySaved={() => {
          if (authToken) {
            void fetchAccountRecords(authToken);
          }
        }}
      />

      <SystemPreviewModal
        systemId={previewSystemId}
        catalogItems={catalogItems}
        prices={prices}
        whatsappNumber={whatsappNumber}
        onClose={() => setPreviewSystemId(null)}
        onSelectSystemId={(itemId) => setPreviewSystemId(itemId)}
        onOrderSystem={(item) => {
          setPreviewSystemId(null);
          handleOpenGetStarted(item);
        }}
        onRequestDelivery={(item) => {
          setPreviewSystemId(null);
          handleRequestDelivery(item);
        }}
      />

      <StoreManagerModal
        isOpen={storeManagerOpen}
        initialTab={storeManagerTab}
        adminToken={adminToken}
        requireVisitorLogin={requireVisitorLogin}
        laptops={allLaptops}
        prices={prices}
        onClose={() => setStoreManagerOpen(false)}
        onAdminAuthenticated={(token) => setAdminToken(token)}
        onAdminLogout={() => setAdminToken(null)}
        onVisitorGateUpdated={(enabled) => setRequireVisitorLogin(enabled)}
        onPricesUpdated={(nextPrices) => setPrices((prev) => ({ ...prev, ...nextPrices }))}
        onPricesReset={() => {
          const customLaptopDefaults = Object.fromEntries(
            customLaptops.map((item) => [item.id, item.defaultPrice])
          );
          setPrices({
            ...INITIAL_PRICES,
            ...customLaptopDefaults,
          });
        }}
        onLaptopAdded={(laptop) => {
          setCustomLaptops((prev) => [laptop, ...prev]);
          setPrices((prev) => ({ ...prev, [laptop.id]: laptop.defaultPrice }));
        }}
        onLaptopDeleted={(laptopId) => {
          setCustomLaptops((prev) => prev.filter((item) => item.id !== laptopId));
          setPrices((prev) => {
            const next = { ...prev };
            delete next[laptopId];
            return next;
          });
        }}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authInitialMode}
        language={language}
        user={authUser}
        inquiries={inquiries}
        trainingRegistrations={trainingRegistrations}
        deliveryRequests={deliveryRequests}
        loadingRecords={loadingRecords}
        onClose={() => setAuthModalOpen(false)}
        onLanguageChange={setLanguage}
        onAuthenticated={handleAuthenticated}
        onRefreshRecords={() => {
          if (authToken) {
            void fetchAccountRecords(authToken);
          }
        }}
        onLogout={handleLogout}
      />
        </>
      )}
      </div>
    </MotionConfig>
  );
}
