export function prismaOrderBy(
  sortBy: string | undefined,
  order: 'asc' | 'desc' | undefined,
  allowed: string[],
): Record<string, 'asc' | 'desc'> | undefined {
  if (!sortBy || !allowed.includes(sortBy)) {
    return undefined;
  }
  return { [sortBy]: order === 'desc' ? 'desc' : 'asc' };
}
