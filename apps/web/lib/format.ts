const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

export const formatPrice = (value: number | null) => (value === null ? '—' : inr.format(value));

export const formatRatio = (value: number | null) =>
  value === null ? '—' : `${value.toFixed(2)}×`;

export const formatDate = (value: string) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
