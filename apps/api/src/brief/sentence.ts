import { formatDisplayDate } from '../dates';
import type { Facts } from './engine';

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

export function buildSentence(symbol: string, date: string, facts: Facts): string {
  if (facts.closePaise === null) {
    return `No trading data for ${symbol} on ${formatDisplayDate(date)}.`;
  }
  const parts = [`${symbol} closed at ${inr.format(facts.closePaise / 100)}`];
  if (facts.dayChangePercent !== null) parts.push(describeChange(facts.dayChangePercent));
  if (facts.volumeRatio !== null) {
    parts.push(`on ${facts.volumeRatio.toFixed(1)} times its 20-day average volume`);
  }
  const sentence = `${parts.join(', ')}.`;
  return facts.status === 'insufficient_history'
    ? `${sentence} Not enough history for 20-day comparisons.`
    : sentence;
}

function describeChange(percent: number): string {
  if (percent === 0) return 'unchanged';
  const size = Math.abs(percent).toFixed(2);
  return `${percent > 0 ? 'up' : 'down'} ${size === '0.00' ? 'less than 0.01' : size}%`;
}
