import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

const zaklad = (p: P) => ({
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

export const IkonaPrehlad = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
  </svg>
);

export const IkonaKlienti = (p: P) => (
  <svg {...zaklad(p)}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8" />
  </svg>
);

export const IkonaTelefon = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
  </svg>
);

export const IkonaEmail = (p: P) => (
  <svg {...zaklad(p)}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);

export const IkonaUloha = (p: P) => (
  <svg {...zaklad(p)}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
    <path d="m8 12 3 3 5-6" />
  </svg>
);

export const IkonaHladat = (p: P) => (
  <svg {...zaklad(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

export const IkonaVpravo = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export const IkonaVon = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />
  </svg>
);

export const IkonaNastenka = (p: P) => (
  <svg {...zaklad(p)}>
    <rect x="3" y="3" width="18" height="18" rx="2.5" />
    <rect x="6.5" y="6.5" width="4" height="10" rx="1" />
    <rect x="13.5" y="6.5" width="4" height="6" rx="1" />
  </svg>
);

export const IkonaOdkaz = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
  </svg>
);

export const IkonaHodiny = (p: P) => (
  <svg {...zaklad(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);
