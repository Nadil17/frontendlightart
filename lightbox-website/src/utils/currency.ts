/**
 * Currency Utility for LightArts
 * All prices displayed in LKR only
 */

/**
 * Detect user's country from browser (for phone code only)
 */
export async function detectUserCountry(): Promise<string> {
  // Try to get from localStorage first
  const stored = localStorage.getItem('lightarts_country');
  if (stored) return stored;

  try {
    // Use timezone to guess country
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    
    // Simple timezone to country mapping
    if (timezone.includes('Colombo') || timezone.includes('Sri_Lanka')) {
      localStorage.setItem('lightarts_country', 'LK');
      return 'LK';
    }
    
    // Try to use an IP-based API (free tier)
    const response = await fetch('https://ipapi.co/json/');
    const data = await response.json();
    const country = data.country_code || 'LK';
    localStorage.setItem('lightarts_country', country);
    return country;
  } catch (error) {
    console.error('Failed to detect country:', error);
    // Default to LK
    localStorage.setItem('lightarts_country', 'LK');
    return 'LK';
  }
}

/**
 * Convert base price to LKR (fixed rate)
 */
export function convertPrice(basePriceUSD: number, countryCode?: string): number {
  return Math.round(basePriceUSD * 200); // $20 = Rs 4,000
}

/**
 * Format price with LKR symbol
 */
export function formatPrice(price: number, countryCode?: string): string {
  // Format number with commas
  const formatted = price.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  
  return `Rs ${formatted}`;
}

/**
 * Get display price in LKR
 */
export function getDisplayPrice(basePriceUSD: number, countryCode?: string): string {
  const localPrice = convertPrice(basePriceUSD);
  return formatPrice(localPrice);
}

/**
 * Set user's country manually
 */
export function setUserCountry(countryCode: string): void {
  localStorage.setItem('lightarts_country', countryCode);
  window.dispatchEvent(new Event('countrychange'));
}

/**
 * Get current user's country
 */
export function getUserCountry(): string {
  return localStorage.getItem('lightarts_country') || 'US';
}

/**
 * Get phone code for a country
 */
export function getPhoneCode(countryCode: string): string {
  const phoneCodes: Record<string, string> = {
    LK: '+94',
    US: '+1',
  };
  return phoneCodes[countryCode] || '+1';
}
