export async function readCursorRows<T extends { id: string }>(
  fetchPage: (after?: string) => Promise<T[]>,
  pageSize = 100,
  maxRows = 50000,
  onPage?: (rows: T[]) => void,
): Promise<T[]> {
  const rows: T[] = [];
  let cursor: string | undefined;
  while (true) {
    const page = await fetchPage(cursor);
    if (!page.length) break;
    if (rows.length + page.length > maxRows)
      throw Error(
        "This workspace is too large to load at once. Contact support for help.",
      );
    const last = page[page.length - 1].id;
    if (cursor && last <= cursor)
      throw Error("Workspace pagination did not advance. Please refresh.");
    onPage?.(page);
    rows.push(...page);
    cursor = last;
    if (page.length < pageSize) break;
  }
  return rows;
}
