import type { ListingType } from '../types/property.types';

export function formatInrPrice(price: number, listingType: ListingType): string {
  if (!Number.isFinite(price) || price <= 0) return 'Price on Request';

  if (listingType === 'rent') {
    if (price >= 100_000) {
      const lakhs = (price / 100_000).toFixed(price % 100_000 === 0 ? 0 : 2).replace(/\.?0+$/, '');
      return `₹${lakhs} L / mo`;
    }
    return `₹${price.toLocaleString('en-IN')} / mo`;
  }

  if (price >= 10_000_000) {
    const cr = (price / 10_000_000).toFixed(2).replace(/\.?0+$/, '');
    return `₹${cr} Cr`;
  }

  if (price >= 100_000) {
    const lakhs = (price / 100_000).toFixed(1).replace(/\.0$/, '');
    return `₹${lakhs} L`;
  }

  return `₹${price.toLocaleString('en-IN')}`;
}

export function formatArea(area: number, unit = 'sq.ft.'): string {
  return `${area.toLocaleString('en-IN')} ${unit}`;
}
