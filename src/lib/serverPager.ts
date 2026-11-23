import type { Pagination } from "./api";

/** Menyusun props komponen <Pagination> dari info paginasi server. */
export function serverPager(p: Pagination | undefined, visibleCount: number) {
  const page = p?.page ?? 1;
  const limit = p?.limit ?? 10;
  const total = p?.total ?? 0;
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  return { page, pages: p?.totalPages ?? 1, from, to: from === 0 ? 0 : from + visibleCount - 1, total };
}
