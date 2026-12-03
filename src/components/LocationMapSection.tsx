import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMapView,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ArrowUpRight, Clock, MapPin, Navigation } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  COMPANY_ADDRESS,
  COMPANY_FULL_ADDRESS,
  GOOGLE_MAPS_DIRECTIONS_URL,
} from '../data/workstationData';
import { RevealBlock } from './MotionPrimitives';
import { WhatsAppIcon } from './WhatsAppIcon';

interface LocationMapSectionProps {
  whatsappNumber: string;
}

interface ResolvedPlaceState {
  location: { lat: number; lng: number };
  formattedAddress: string;
  displayName: string;
  exactMatch: boolean;
}

const SEARCH_QUERIES = [
  {
    query: 'No 7 Sanusi Street, Ijeshatedo, Surulere, Lagos, Nigeria',
    exactMatch: true,
  },
  {
    query: 'Sanusi Street, Ijeshatedo, Surulere, Lagos, Nigeria',
    exactMatch: false,
  },
  {
    query: 'Ijeshatedo, Surulere, Lagos, Nigeria',
    exactMatch: false,
  },
] as const;

function isQuotaError(err: unknown): boolean {
  const text = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('QuotaExceededError') ||
    text.includes('OverQuotaMapError') ||
    text.includes('429')
  );
}

function SurulereMapCanvas() {
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');

  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlaceState | null>(null);
  const [lookupDone, setLookupDone] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  useEffect(() => {
    if (apiStatus === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [apiStatus]);

  useEffect(() => {
    if (!placesLib) {
      return;
    }

    let cancelled = false;

    async function resolveOfficeLocation() {
      setLookupError(null);
      try {
        for (const candidate of SEARCH_QUERIES) {
          const { places } = await placesLib!.Place.searchByText({
            textQuery: candidate.query,
            fields: ['displayName', 'formattedAddress', 'location', 'id'],
            language: 'en',
            region: 'ng',
            maxResultCount: 1,
            internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
          });

          const match = places?.[0];
          if (match?.location) {
            if (!cancelled) {
              setResolvedPlace({
                location: {
                  lat: match.location.lat(),
                  lng: match.location.lng(),
                },
                formattedAddress: match.formattedAddress || COMPANY_FULL_ADDRESS,
                displayName: match.displayName || BRAND_NAME,
                exactMatch: candidate.exactMatch,
              });
              setLookupDone(true);
            }
            return;
          }
        }

        if (!cancelled) {
          setLookupDone(true);
          setLookupError('Could not locate the street pin automatically.');
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) {
          setLookupDone(true);
          setLookupError('Map service is temporarily unavailable.');
        }
      }
    }

    void resolveOfficeLocation();

    return () => {
      cancelled = true;
    };
  }, [placesLib]);

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
          <MapPin className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 text-base font-bold text-[#081226]">{BRAND_NAME}</p>
        <p className="mt-1 max-w-sm text-sm text-[#475569]">{COMPANY_FULL_ADDRESS}</p>
        <a
          href={GOOGLE_MAPS_DIRECTIONS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#081226] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#12254B]"
        >
          <Navigation className="h-4 w-4" aria-hidden="true" />
          <span>Open in Google Maps</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    );
  }

  if (!lookupDone || (!resolvedPlace && !lookupError)) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#F8FAFC] p-6 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#2563EB]" />
        <p className="text-sm font-medium text-[#475569]">
          Loading map for {COMPANY_ADDRESS}…
        </p>
      </div>
    );
  }

  if (!resolvedPlace) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
          <MapPin className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 text-base font-bold text-[#081226]">{BRAND_NAME}</p>
        <p className="mt-1 max-w-sm text-sm text-[#475569]">{COMPANY_FULL_ADDRESS}</p>
        {lookupError && <p className="mt-2 text-xs text-[#64748B]">{lookupError}</p>}
        <a
          href={GOOGLE_MAPS_DIRECTIONS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#081226] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#12254B]"
        >
          <Navigation className="h-4 w-4" aria-hidden="true" />
          <span>Open in Google Maps</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <GoogleMapView
      defaultCenter={resolvedPlace.location}
      defaultZoom={resolvedPlace.exactMatch ? 16 : 15}
      mapId="DEMO_MAP_ID"
      gestureHandling="cooperative"
      mapTypeControl={false}
      streetViewControl={false}
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      style={{ width: '100%', height: '100%' }}
    >
      <AdvancedMarker
        ref={markerRef}
        position={resolvedPlace.location}
        title={`${BRAND_NAME} — ${COMPANY_ADDRESS}`}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin background="#E04F00" borderColor="#9A3412" glyphColor="#FFFFFF" />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#0F172A]">
            <p className="text-sm font-bold text-[#081226]">{BRAND_NAME}</p>
            <p className="mt-1 text-xs font-medium leading-snug text-[#334155]">
              {COMPANY_ADDRESS}
            </p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              {resolvedPlace.formattedAddress}
            </p>
            <a
              href={GOOGLE_MAPS_DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              <span>Get Directions</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </InfoWindow>
      )}
    </GoogleMapView>
  );
}

export function LocationMapSection({ whatsappNumber }: LocationMapSectionProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Hello ${BRAND_NAME}! I am planning to visit your office at ${COMPANY_ADDRESS}.`
  );

  return (
    <section
      id="location"
      className="border-b border-slate-200 bg-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <RevealBlock className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-[#2563EB]">
            Office &amp; Training Center
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081226] sm:text-4xl text-balance">
            Visit {BRAND_NAME} in Surulere
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#475569]">
            Inspect engineering laptops in person, drop off workstations for servicing, or bring your child to our hands-on computer training lab.
          </p>
        </RevealBlock>

        <RevealBlock delay={0.08} className="mt-8 grid grid-cols-1 gap-6 lg:mt-10 lg:grid-cols-12 lg:items-stretch">
          {/* Address & Directions Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-6 shadow-sm lg:col-span-5">
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    Street Address
                  </p>
                  <p className="mt-1 text-base font-bold text-[#081226]">
                    {COMPANY_ADDRESS}
                  </p>
                  <p className="mt-0.5 text-sm text-[#475569]">Lagos, Nigeria</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 border-t border-slate-100 pt-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#081226]">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
                    Walk-In &amp; Training Hours
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#0F172A]">
                    Monday – Saturday: 9:00 AM – 6:00 PM
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Message us on WhatsApp before visiting for laptop inspections or student enrollment.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row lg:flex-col">
              <a
                href={GOOGLE_MAPS_DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#E04F00] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#F25C05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                <span>Get Directions</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#081226] transition-colors duration-150 hover:border-[#25D366] hover:bg-emerald-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#25D366] text-white">
                  <WhatsAppIcon className="h-3 w-3" />
                </span>
                <span>WhatsApp for Directions</span>
              </a>
            </div>
          </div>

          {/* Interactive Google Map */}
          <div className="h-[300px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:h-[420px] lg:col-span-7 lg:h-auto lg:min-h-[420px]">
            {apiKey ? (
              <APIProvider apiKey={apiKey} region="NG" language="en">
                <SurulereMapCanvas />
              </APIProvider>
            ) : (
              <div className="flex h-full flex-col items-center justify-center bg-white p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                  <MapPin className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="mt-4 text-base font-bold text-[#081226]">{BRAND_NAME}</p>
                <p className="mt-1 text-sm text-[#475569]">{COMPANY_FULL_ADDRESS}</p>
                <a
                  href={GOOGLE_MAPS_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#081226] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#12254B]"
                >
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                  <span>Open in Google Maps</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
