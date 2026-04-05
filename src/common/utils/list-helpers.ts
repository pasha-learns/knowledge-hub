import { PaginatedResult } from '../dto/list-query.dto';

export function getComparableValue(item: unknown, key: string): string | number {
  if (item === null || typeof item !== 'object') {
    return '';
  }
  const v = (item as Record<string, unknown>)[key];
  if (typeof v === 'number' || typeof v === 'string') {
    return v;
  }
  if (v === null || v === undefined) {
    return '';
  }
  return String(v);
}

export function applySort<T>(
  items: T[],
  sortBy: string | undefined,
  order: 'asc' | 'desc' | undefined,
  allowed: string[],
): T[] {
  if (!sortBy || !allowed.includes(sortBy)) {
    return items;
  }
  const dir = order === 'desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    const av = getComparableValue(a, sortBy);
    const bv = getComparableValue(b, sortBy);
    if (av < bv) {
      return -1 * dir;
    }
    if (av > bv) {
      return 1 * dir;
    }
    return 0;
  });
}

export function applyPagination<T>(
  items: T[],
  page?: number,
  limit?: number,
): T[] | PaginatedResult<T> {
  if (page === undefined && limit === undefined) {
    return items;
  }
  const p = page ?? 1;
  const l = limit ?? 10;
  const start = (p - 1) * l;
  const data = items.slice(start, start + l);
  return { data, total: items.length, page: p, limit: l };
}
