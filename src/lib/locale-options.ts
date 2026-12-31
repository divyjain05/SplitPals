// Option lists for the settings form. Curated, not exhaustive — ponytail: a
// short common set beats a 200-row dropdown; extend if someone needs more.

export const CURRENCIES: { code: string; label: string }[] = [
  { code: "INR", label: "Indian Rupee (₹)" },
  { code: "USD", label: "US Dollar ($)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "GBP", label: "British Pound (£)" },
  { code: "AED", label: "UAE Dirham (د.إ)" },
  { code: "SGD", label: "Singapore Dollar (S$)" },
  { code: "AUD", label: "Australian Dollar (A$)" },
  { code: "CAD", label: "Canadian Dollar (C$)" },
  { code: "JPY", label: "Japanese Yen (¥)" },
];

export const COUNTRIES: string[] = [
  "India",
  "United States",
  "United Kingdom",
  "United Arab Emirates",
  "Singapore",
  "Australia",
  "Canada",
  "Germany",
  "France",
  "Netherlands",
  "Japan",
  "New Zealand",
  "Ireland",
  "Spain",
  "Italy",
  "Switzerland",
  "Sweden",
  "Other",
];

// A representative IANA zone per country (multi-zone countries get their most
// common / capital zone). Picking a country in Settings snaps the time zone here.
export const COUNTRY_TZ: Record<string, string> = {
  India: "Asia/Kolkata",
  "United States": "America/New_York",
  "United Kingdom": "Europe/London",
  "United Arab Emirates": "Asia/Dubai",
  Singapore: "Asia/Singapore",
  Australia: "Australia/Sydney",
  Canada: "America/Toronto",
  Germany: "Europe/Berlin",
  France: "Europe/Paris",
  Netherlands: "Europe/Amsterdam",
  Japan: "Asia/Tokyo",
  "New Zealand": "Pacific/Auckland",
  Ireland: "Europe/Dublin",
  Spain: "Europe/Madrid",
  Italy: "Europe/Rome",
  Switzerland: "Europe/Zurich",
  Sweden: "Europe/Stockholm",
};

export const DEFAULT_COUNTRY = "India";
export const DEFAULT_TIMEZONE = "Asia/Kolkata";
