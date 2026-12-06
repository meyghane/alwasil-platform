export const HOME_MAP_PAGE_SIZE = 200;

/** Walk a stable ascending UUID stream without a global cap or shifting offsets. */
export async function collectHomeMapRows<T extends { id: string }>(
  fetchPage: (after: string | undefined, limit: number) => Promise<T[]>,
): Promise<T[]> {
  const rows: T[] = [];
  let after: string | undefined;
  while (true) {
    const page = await fetchPage(after, HOME_MAP_PAGE_SIZE);
    for (const row of page) {
      // UUIDs from PostgreSQL use canonical lowercase text, matching byte sort.
      if (after !== undefined && row.id <= after) throw new Error('Home map page is not ordered');
      rows.push(row);
      after = row.id;
    }
    if (page.length < HOME_MAP_PAGE_SIZE) return rows;
  }
}
