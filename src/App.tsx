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

const INTRO_SEEN_KEY = 'mmtech_intro_seen';
const AUTH_TOKEN_KEY = 'mmtech_auth_token';
const ADMIN_TOKEN_KEY = 'mmtech_admin_token';

function readStoredString(storage: 'local' | 'session', key: string): string | null {
  try {
    const store = storage === 'local' ? window.localStorage : window.sessionStorage;
    const val = store.getItem(key);
    return val && val.trim().length > 0 ? val : null;
  } catch {
    return null;
  }
}

function writeStoredString(storage: 'local' | 'session', key: string, value: string | null): void {
  try {
    const store = storage === 'local' ? window.localStorage : window.sessionStorage;
    if (value) {
      store.setItem(key, value);
    } else {
      store.removeItem(key);
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function detectMobilePhone(): boolean {
  if (typeof window === 'undefined') return false;
  const smallViewport = window.matchMedia('(max-width: 767px)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(
    window.navigator.userAgent || ''
  );
  return smallViewport || mobileUa || (coarsePointer && window.innerWidth <= 1024);
}

export default function App() {
  const [hasEntered, setHasEntered] = useState(
    () => readStoredString('session', INTRO_SEEN_KEY) === '1'
  );
  const [restoringSession, setRestoringSession] = useState(
    () =>
      Boolean(readStoredString('local', AUTH_TOKEN_KEY)) ||
      Boolean(readStoredString('local', ADMIN_TOKEN_KEY))
  );
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [customLaptops, setCustomLaptops] = useState<LaptopModel[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>(INITIAL_PRICES);
  const [whatsappNumber, setWhatsappNumber] = useState<string>(DEFAULT_WHATSAPP_NUMBER);

  const [getStartedOpen, setGetStartedOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string>('pro');
  const [deliveryItemName, setDeliveryItemName] = useState<string>('');
  const [previewSystemId, setPreviewSystemId] = useState<string | null>(null);
  const [previewPhotoIndex, setPreviewPhotoIndex] = useState<number>(0);

  const [storeManagerOpen, setStoreManagerOpen] = useState(false);
  const [storeManagerTab, setStoreManagerTab] = useState<'prices' | 'add-laptop' | 'orders'>('prices');
  const [editLaptopId, setEditLaptopId] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [requireVisitorLogin, setRequireVisitorLogin] = useState(true);
  const [isMobileDevice, setIsMobileDevice] = useState<boolean>(() => detectMobilePhone());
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

    const updateDeviceType = () => setIsMobileDevice(detectMobilePhone());
    window.addEventListener('resize', updateDeviceType);

    const params = new URLSearchParams(window.location.search);
    if (params.has('owner') || window.location.hash === '#owner') {
      setStoreManagerTab('prices');
      setStoreManagerOpen(true);
    }

    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
      window.removeEventListener('keydown', handleOwnerShortcut);
      window.removeEventListener('resize', updateDeviceType);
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
  const hasWebsiteAccess =
    isMobileDevice || !requireVisitorLogin || Boolean(authUser || adminToken);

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

  const updateAdminToken = useCallback((token: string | null) => {
    setAdminToken(token);
    writeStoredString('local', ADMIN_TOKEN_KEY, token);
  }, []);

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

  useEffect(() => {
    const savedAuthToken = readStoredString('local', AUTH_TOKEN_KEY);
    const savedAdminToken = readStoredString('local', ADMIN_TOKEN_KEY);

    if (!savedAuthToken && !savedAdminToken) {
      setRestoringSession(false);
      return;
    }

    let cancelled = false;
    const restore = async () => {
      await Promise.all([
        savedAuthToken
          ? safeFetchJson<{ user?: AuthUser; error?: string }>('/api/auth/me', {
              headers: { Authorization: `Bearer ${savedAuthToken}` },
            }).then((res) => {
              if (cancelled) return;
              if (res.ok && res.data?.user) {
                setAuthToken(savedAuthToken);
                setAuthUser(res.data.user);
                if (res.data.user.language && res.data.user.language in AUTH_TRANSLATIONS) {
                  setLanguage(res.data.user.language as LanguageCode);
                }
                void fetchAccountRecords(savedAuthToken);
              } else if (res.status === 401) {
                writeStoredString('local', AUTH_TOKEN_KEY, null);
              }
            })
          : Promise.resolve(),
        savedAdminToken
          ? safeFetchJson<{ ok?: boolean; error?: string }>('/api/admin/verify', {
              headers: { Authorization: `Bearer ${savedAdminToken}` },
            }).then((res) => {
              if (cancelled) return;
              if (res.ok && res.data?.ok) {
                setAdminToken(savedAdminToken);
              } else if (res.status === 401) {
                writeStoredString('local', ADMIN_TOKEN_KEY, null);
              }
            })
          : Promise.resolve(),
      ]);

      if (!cancelled) {
        setRestoringSession(false);
      }
    };

    void restore();
    return () => {
      cancelled = true;
    };
  }, [fetchAccountRecords]);

  const anyModalOpen =
    getStartedOpen || storeManagerOpen || authModalOpen || Boolean(previewSystemId);

  useEffect(() => {
    if (!anyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [anyModalOpen]);

  const handleAuthenticated = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setAuthUser(user);
    writeStoredString('local', AUTH_TOKEN_KEY, token);
    if (user.language && user.language in AUTH_TRANSLATIONS) {
      setLanguage(user.language as LanguageCode);
    }
    void fetchAccountRecords(token);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    writeStoredString('local', AUTH_TOKEN_KEY, null);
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

  const openStoreManager = (
    tab: 'prices' | 'add-laptop' | 'orders' = 'prices',
    laptopId: string | null = null
  ) => {
    setEditLaptopId(laptopId);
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
      updateAdminToken(null);
      openStoreManager('prices');
    }
  };

  const handleLoaderComplete = useCallback(() => {
    writeStoredString('session', INTRO_SEEN_KEY, '1');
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
        className={`min-h-screen overflow-x-clip ${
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
        hasEntered && !restoringSession ? (
          <AccessGate
            whatsappNumber={whatsappNumber}
            language={language}
            onLanguageChange={setLanguage}
            onVisitorAuthenticated={handleAuthenticated}
            onOwnerAuthenticated={updateAdminToken}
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
                  className="hidden sm:inline font-medium text-[#60A5FA] hover:text-white transition-colors"
                >
                  View Map
                </a>
                {authUser ? (
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="hidden md:inline font-medium text-white hover:text-[#60A5FA] transition-colors cursor-pointer"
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
                      onClick={() => updateAdminToken(null)}
                      className="font-medium text-white hover:text-[#E04F00] transition-colors cursor-pointer"
                    >
                      Lock
                    </button>
                  </div>
                ) : (
                  <div className="hidden md:flex items-center gap-2.5">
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
            isOwner={Boolean(adminToken)}
            onOpenAuth={openAuthModal}
            onOpenStoreManager={() => openStoreManager('prices')}
            onGetStarted={() => handleOpenGetStarted()}
          />

      <main>
        <HeroSection
          whatsappNumber={whatsappNumber}
          onGetStarted={() => handleOpenGetStarted()}
          onPreviewHeroSystem={() => {
            setPreviewPhotoIndex(0);
            setPreviewSystemId('pro');
          }}
        />
        <LaptopsSection
          laptops={allLaptops}
          prices={prices}
          whatsappNumber={whatsappNumber}
          isOwner={Boolean(adminToken)}
          onSelectLaptop={(laptop) => handleOpenGetStarted(laptop)}
          onRequestDelivery={handleRequestDelivery}
          onPreviewLaptop={(laptop, photoIndex = 0) => {
            setPreviewPhotoIndex(photoIndex);
            setPreviewSystemId(laptop.id);
          }}
          onOpenStoreManager={(tab) => openStoreManager(tab)}
          onEditLaptop={(laptop) => openStoreManager('add-laptop', laptop.id)}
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
          onPreviewTier={(tier) => {
            setPreviewPhotoIndex(0);
            setPreviewSystemId(tier.id);
          }}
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
          onPreviewSystem={(itemId) => {
            setPreviewPhotoIndex(0);
            setPreviewSystemId(itemId);
          }}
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
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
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
        onPreviewSystem={(itemId) => {
          setPreviewPhotoIndex(0);
          setPreviewSystemId(itemId);
        }}
        onInquirySaved={() => {
          if (authToken) {
            void fetchAccountRecords(authToken);
          }
        }}
      />

      <SystemPreviewModal
        systemId={previewSystemId}
        initialPhotoIndex={previewPhotoIndex}
        catalogItems={catalogItems}
        prices={prices}
        whatsappNumber={whatsappNumber}
        onClose={() => {
          setPreviewSystemId(null);
          setPreviewPhotoIndex(0);
        }}
        onSelectSystemId={(itemId) => {
          setPreviewPhotoIndex(0);
          setPreviewSystemId(itemId);
        }}
        onOrderSystem={(item) => {
          setPreviewSystemId(null);
          setPreviewPhotoIndex(0);
          handleOpenGetStarted(item);
        }}
        onRequestDelivery={(item) => {
          setPreviewSystemId(null);
          setPreviewPhotoIndex(0);
          handleRequestDelivery(item);
        }}
      />

      <StoreManagerModal
        isOpen={storeManagerOpen}
        initialTab={storeManagerTab}
        initialEditLaptopId={editLaptopId}
        adminToken={adminToken}
        requireVisitorLogin={requireVisitorLogin}
        laptops={allLaptops}
        prices={prices}
        onClose={() => {
          setStoreManagerOpen(false);
          setEditLaptopId(null);
        }}
        onAdminAuthenticated={updateAdminToken}
        onAdminLogout={() => updateAdminToken(null)}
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
        onLaptopUpdated={(updatedLaptop) => {
          setCustomLaptops((prev) =>
            prev.map((item) => (item.id === updatedLaptop.id ? updatedLaptop : item))
          );
          setPrices((prev) => ({
            ...prev,
            [updatedLaptop.id]: updatedLaptop.defaultPrice,
          }));
          setEditLaptopId(null);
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
