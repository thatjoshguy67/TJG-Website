export const blogSortLabels = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  title: 'Title (A–Z)',
} as const;

export type BlogSort = keyof typeof blogSortLabels;

export function isBlogSort(value: string): value is BlogSort {
  return Object.hasOwn(blogSortLabels, value);
}
