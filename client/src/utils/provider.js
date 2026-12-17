export const averageRating = (p) => (p.reviewCount > 0 ? p.ratingSum / p.reviewCount : 0);

export function initials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}
