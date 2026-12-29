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

export const IkonaReport = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M4 20V4M4 20h16M8.5 16v-5M13 16V7.5M17.5 16v-3" />
  </svg>
);

export const IkonaNastavenia = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </svg>
);

export const IkonaPlus = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IkonaMinus = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M5 12h14" />
  </svg>
);

export const IkonaZavriet = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);

export const IkonaHotovo = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const IkonaKalendar = (p: P) => (
  <svg {...zaklad(p)}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);

export const IkonaStiahnut = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14" />
  </svg>
);

export const IkonaViac = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M4 6.5h16M4 12h16M4 17.5h16" />
  </svg>
);

export const IkonaVlavo = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="m15 18-6-6 6-6" />
  </svg>
);
