import type { Platform } from "@/lib/mock-data";

interface PlatformIconProps {
  platform: Platform;
  size?: number;
}

export function PlatformIcon({ platform, size = 20 }: PlatformIconProps) {
  const s = size;
  if (platform === "google_ads") {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
        <circle cx="6" cy="18" r="4" fill="#4285F4" />
        <rect x="2" y="6" width="8" height="16" rx="4" fill="#34A853" transform="rotate(-25 10 14)" />
        <rect x="10" y="2" width="8" height="16" rx="4" fill="#FBBC05" transform="rotate(-25 14 10)" />
        <circle cx="18" cy="6" r="4" fill="#EA4335" />
      </svg>
    );
  }
  if (platform === "meta_ads") {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" fill="#1877F2" />
        <text x="12" y="17" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">f</text>
      </svg>
    );
  }
  // tiktok
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
      <rect width="24" height="24" rx="6" fill="#010101" />
      <path d="M17 9.5a4 4 0 01-3-1.5v7a4.5 4.5 0 11-3-4.2v2.2a2.5 2.5 0 101 2V4h2a4 4 0 003 3.5v2z" fill="#25F4EE" />
      <path d="M16.5 9.5a4 4 0 01-3-1.5v7a4.5 4.5 0 11-3-4.2v2.2a2.5 2.5 0 101 2V4h2a4 4 0 003 3.5v2z" fill="#FE2C55" opacity="0.7" />
    </svg>
  );
}
