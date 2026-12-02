import { useState } from 'react';
import { BRAND_LOGO_URLS, COMPANY_LEGAL_NAME } from '../data/workstationData';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export function BrandLogo({
  className = 'h-9 w-9 rounded-lg object-cover',
  alt = `${COMPANY_LEGAL_NAME} logo`,
}: BrandLogoProps) {
  const [urlIndex, setUrlIndex] = useState(0);

  if (urlIndex >= BRAND_LOGO_URLS.length) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-[#081226] font-mono text-xs font-bold text-[#60A5FA] ${className}`}
      >
        MM
      </div>
    );
  }

  return (
    <img
      src={BRAND_LOGO_URLS[urlIndex]}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setUrlIndex((prev) => prev + 1)}
      className={className}
    />
  );
}
