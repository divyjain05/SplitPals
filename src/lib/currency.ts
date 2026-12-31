// Symbol-only currency display — amounts are never converted, we just swap the
// glyph in front. Codes match src/lib/locale-options.ts CURRENCIES.
export const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
  AED: "د.إ",
  SGD: "S$",
  AUD: "A$",
  CAD: "C$",
  JPY: "¥",
};

export function symbolFor(code: string | null | undefined): string {
  return (code && CURRENCY_SYMBOLS[code]) || "₹";
}
