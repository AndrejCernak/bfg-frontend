import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

const zaklad = (p: P) => ({
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

export const IkonaTelefon = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
  </svg>
);

export const IkonaZmeskany = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    <path d="M16 3l5 5M21 3l-5 5" />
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
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="m8 12 3 3 5-6" />
  </svg>
);

export const IkonaSpravy = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
  </svg>
);

export const IkonaHodiny = (p: P) => (
  <svg {...zaklad(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const IkonaHladat = (p: P) => (
  <svg {...zaklad(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

export const IkonaSpat = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M15 18l-6-6 6-6" />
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

export const IkonaSubor = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
  </svg>
);

export const IkonaAI = (p: P) => (
  <svg {...zaklad(p)}>
    <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
    <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
  </svg>
);

export const IkonaZamok = (p: P) => (
  <svg {...zaklad(p)}>
    <rect x="4" y="10" width="16" height="11" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
);

export const ikonaPodlaTypu = {
  hovor: IkonaTelefon,
  email: IkonaEmail,
  uloha: IkonaUloha,
  spravy: IkonaSpravy,
} as const;
