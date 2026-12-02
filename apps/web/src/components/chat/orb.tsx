export function Orb() {
  return (
    <div aria-hidden="true" className="relative size-7">
      <div className="absolute inset-0 animate-orb rounded-full bg-conic from-orb-1 via-orb-2 to-orb-1 opacity-70 blur-sm motion-reduce:animate-none" />
      <div className="absolute inset-0.5 animate-orb rounded-full bg-conic from-orb-2 via-orb-3 to-orb-2 blur-[2px] motion-reduce:animate-none" />
    </div>
  );
}
