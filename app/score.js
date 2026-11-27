// DealHound v1 — deal math: discount, verdict weight, deal score, sorting.
// The score is what "Best deal first" sorts by: half the discount, half how
// strong the verdict is, so a true lowest-ever at 40% off beats a routine
// 60% off. Every number here is computed from the two prices, never typed.

export const VERDICTS = {
  "lowest-ever": { label: "LOWEST EVER", weight: 100 },
  "lowest-yet": { label: "LOWEST YET", weight: 90 },
  strong: { label: "STRONG DEAL", weight: 75 },
  rare: { label: "RARE DEAL", weight: 60 },
  small: { label: "SMALL DEAL", weight: 40 },
};

export function percentOff(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

export function dealScore(d) {
  const v = VERDICTS[d.verdict] ?? VERDICTS.small;
  return Math.min(100, Math.round(0.5 * percentOff(d) + 0.5 * v.weight));
}

export function verdictLabel(d) {
  return (VERDICTS[d.verdict] ?? VERDICTS.small).label;
}

export function sortDeals(list, mode) {
  const rows = [...list];
  if (mode === "discount") return rows.sort((a, b) => percentOff(b) - percentOff(a) || a.price - b.price);
  if (mode === "lowest") return rows.sort((a, b) => a.price - b.price);
  if (mode === "highest") return rows.sort((a, b) => b.price - a.price);
  return rows.sort((a, b) => dealScore(b) - dealScore(a) || percentOff(b) - percentOff(a) || a.price - b.price);
}

export function filterDeals(list, f) {
  const q = (f.query ?? "").trim().toLowerCase();
  return list.filter((d) => {
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (f.category && d.category !== f.category) return false;
    if (f.store && d.store !== f.store) return false;
    if (f.minOff && percentOff(d) < f.minOff) return false;
    return true;
  });
}
