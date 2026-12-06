/** Nombre à la française : 15,5 — 14,25 — 8 (jamais plus de 2 décimales). */
export function formatNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', ',');
}

/** "coef. 2", "coef. 0,5" */
export function formatCoefficient(value: number): string {
  return `coef. ${formatNumber(value)}`;
}
