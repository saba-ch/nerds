export const startsNewStretch = (
  earlier: string | undefined,
  later: string,
) => {
  if (!earlier) return true;
  const from = new Date(earlier);
  const to = new Date(later);
  if (from.toDateString() !== to.toDateString()) return true;
  return to.getTime() - from.getTime() > 60 * 60 * 1000;
};
