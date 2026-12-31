// SplitPals mark: a bunch of credit cards sliding out of a wallet. Same art as
// app/icon.svg.
export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="SplitPals logo">
      <defs>
        <linearGradient id="splitpals-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#46b29d" />
          <stop offset="1" stopColor="#008080" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#splitpals-tile)" />
      {/* cards fanning up out of the wallet */}
      <rect x="9" y="5.5" width="14" height="9.5" rx="1.8" fill="#cdeae3" transform="rotate(-16 16 17)" />
      <rect x="9" y="5.5" width="14" height="9.5" rx="1.8" fill="#a2ded0" transform="rotate(-5 16 17)" />
      <g transform="rotate(7 16 17)">
        <rect x="9" y="5.5" width="14" height="9.5" rx="1.8" fill="#ffffff" />
        <rect x="11" y="8" width="3.2" height="2.4" rx="0.6" fill="#f2b84b" />
        <rect x="11" y="11.4" width="10" height="1" rx="0.5" fill="#008080" fillOpacity="0.35" />
      </g>
      {/* wallet pocket in front */}
      <rect x="3.5" y="15.5" width="25" height="9" rx="3" fill="#0f8a84" />
      <rect x="3.5" y="15.5" width="25" height="2.4" rx="1.2" fill="#13a79f" />
      <circle cx="24" cy="20" r="1.4" fill="#cdeae3" />
    </svg>
  );
}
