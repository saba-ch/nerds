export function TypingDots() {
  return (
    <span
      role="status"
      aria-label="Working"
      className="inline-flex h-4 items-center gap-1 align-middle"
    >
      <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground motion-reduce:animate-none" />
      <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:200ms] motion-reduce:animate-none" />
      <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:400ms] motion-reduce:animate-none" />
    </span>
  );
}
