/** Prices are handled as integer paise so threshold comparisons are exact. */
export function toPaise(price: string): number {
  const [rupees = '0', fraction = ''] = price.split('.');
  return Number(rupees) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
}
