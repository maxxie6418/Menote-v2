interface Pagination {
  nextCursor?: unknown;
  hasMore?: boolean;
  fullResync?: boolean;
}

export interface PullStep {
  cursor: string;
  next: string;
  first: boolean;
  last: boolean;
  snapshot: boolean;
}

interface PullOptions<Page extends Pagination> {
  cursor: string;
  maxPages: number;
  readPage(cursor: string): Promise<Page>;
  applyPage(page: Page, step: PullStep): Promise<void>;
}

/** The caller owns transport, transactions and the last durable cursor. */
export async function pullPages<Page extends Pagination>({
  cursor, maxPages, readPage, applyPage,
}: PullOptions<Page>): Promise<void> {
  let snapshot = false;
  const requested = new Set<string>();
  for (let index = 0; index < maxPages; index += 1) {
    requested.add(cursor);
    const page = await readPage(cursor);
    const next = String(page.nextCursor ?? cursor);
    const last = !page.hasMore;
    if (!last && requested.has(next)) throw new Error("pull_cursor_stalled");
    const first = page.fullResync ? !snapshot : index === 0;
    snapshot = page.fullResync === true;
    await applyPage(page, { cursor, next, first, last, snapshot });
    if (last) return;
    cursor = next;
  }
  if (snapshot) throw new Error("full_resync_incomplete");
}
