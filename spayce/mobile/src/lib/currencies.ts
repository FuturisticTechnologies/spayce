/**
 * Common currencies and their mappings to countries.
 * Used for defaulting currency in Create Space based on user's country.
 */

export const COMMON_CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "INR",
  "JPY",
  "SGD",
  "AED",
  "CHF",
  "HKD",
  "NZD",
  "SEK",
  "NOK",
] as const;

export type CurrencyCode = (typeof COMMON_CURRENCIES)[number];

// Map countries to their primary currency
export const COUNTRY_TO_CURRENCY: Record<string, CurrencyCode> = {
  "United States": "USD",
  "United Kingdom": "GBP",
  Canada: "CAD",
  Australia: "AUD",
  India: "INR",
  Germany: "EUR",
  France: "EUR",
  Japan: "JPY",
  "United Arab Emirates": "AED",
  Singapore: "SGD",
  Switzerland: "CHF",
  "Hong Kong": "HKD",
  "New Zealand": "NZD",
  Sweden: "SEK",
  Norway: "NOK",
};

export function getCurrencyForCountry(country: string | null | undefined): CurrencyCode {
  if (!country) return "USD";
  return COUNTRY_TO_CURRENCY[country] || "USD";
}
