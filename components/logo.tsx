import Image from "next/image";

/** Logo Babylo z manuálu značky. Farby ani pomer strán sa nemenia, najmenšia šírka je 120 px. */
export function Logo({ svetle = false, sirka = 136 }: { svetle?: boolean; sirka?: number }) {
  return (
    <Image
      src={svetle ? "/logo-white-horizontal.png" : "/logo-color-horizontal.png"}
      alt="Babylo"
      width={sirka}
      height={Math.round((sirka * 185) / 837)}
      priority
    />
  );
}
