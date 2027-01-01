// SplitPals mark. Single source of truth: app/icon.svg (served at /icon.svg),
// which is also the browser-tab favicon — edit that one file to change the logo
// everywhere. next/image gives nothing for a static, inline-served SVG.
export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/icon.svg" alt="SplitPals logo" className={className} />;
}
