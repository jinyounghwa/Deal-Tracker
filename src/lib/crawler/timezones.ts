/**
 * Timezone mapping for each deal source
 * This helps display the "Origin Time" correctly on the UI
 */
export const TIMEZONE_MAP: Record<string, { offset: number; abbr: string; city: string }> = {
  AppSumo: {
    offset: -5, // EST (UTC-5) or EDT (UTC-4) - using EST for consistency
    abbr: "EST",
    city: "San Francisco, USA",
  },
  DealNews: {
    offset: -5, // EST - most deals are North America based
    abbr: "EST",
    city: "North America",
  },
  YesStyle: {
    offset: 9, // KST (UTC+9)
    abbr: "KST",
    city: "Seoul, South Korea",
  },
};

/**
 * Get timezone info for a source
 */
export function getSourceTimezone(source: string) {
  return TIMEZONE_MAP[source] || { offset: 0, abbr: "UTC", city: "UTC" };
}

/**
 * Convert UTC date to source timezone
 * @param utcDate - Date in UTC
 * @param source - Deal source
 * @returns { local: Date, originTime: string }
 */
export function convertToSourceTime(
  utcDate: Date,
  source: string
): { originTime: string; offsetHours: number } {
  const tz = getSourceTimezone(source);

  // Calculate hours offset from UTC
  const offsetMs = tz.offset * 3600000;
  const sourceTime = new Date(utcDate.getTime() + offsetMs);

  // Format as readable time
  const timeStr = sourceTime.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return {
    originTime: `${timeStr} ${tz.abbr}`,
    offsetHours: tz.offset,
  };
}

/**
 * Calculate remaining time between now and expiry date
 * @param expiryDate - Expiration date
 * @returns { hours, minutes, seconds, isExpired }
 */
export function calculateRemainingTime(expiryDate: Date) {
  const now = new Date();
  const diffMs = expiryDate.getTime() - now.getTime();

  if (diffMs <= 0) {
    return { hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    hours,
    minutes,
    seconds,
    isExpired: false,
  };
}

/**
 * Format remaining time as HH:MM:SS
 */
export function formatRemainingTime(hours: number, minutes: number, seconds: number): string {
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(
    seconds
  ).padStart(2, "0")}`;
}
