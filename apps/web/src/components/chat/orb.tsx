export function Orb({ animate }: { animate: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative size-7 overflow-hidden rounded-full shadow-[0_0_10px] shadow-orb-2/50"
    >
      <div
        className={`absolute -inset-1 animate-orb bg-conic from-orb-1 via-orb-2 to-orb-1 blur-sm motion-reduce:animate-none ${animate ? "running" : "paused"}`}
      />
      <div
        className={`absolute inset-1 animate-orb rounded-full bg-conic from-orb-3 via-orb-2 to-orb-3 blur-[3px] [animation-direction:reverse] motion-reduce:animate-none ${animate ? "running" : "paused"}`}
      />
      <div className="absolute inset-0 bg-radial-[at_30%_25%] from-white/60 to-55%" />
    </div>
  );
}
