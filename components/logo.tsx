export function Logo({ velky = false }: { velky?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span
        aria-hidden
        className={`grid place-items-center rounded-xl bg-znacka font-serif font-semibold text-white ${velky ? "size-12 text-2xl" : "size-10 text-xl"}`}
      >
        B
      </span>
      <span className="leading-tight">
        <span className={`block font-serif font-semibold tracking-tight ${velky ? "text-2xl" : "text-xl"}`}>Babylo</span>
        <span className="block text-sm whitespace-nowrap text-tlmena">Prehľad klientov</span>
      </span>
    </span>
  );
}
