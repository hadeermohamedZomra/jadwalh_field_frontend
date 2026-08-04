export type ListPageMeta = {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

function readMetaRecord(raw: Record<string, unknown>): Record<string, unknown> | undefined {
  const direct = raw.meta ?? raw.pagination
  if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
    return direct as Record<string, unknown>
  }
  const data = raw.data
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const nested = (data as Record<string, unknown>).meta ?? (data as Record<string, unknown>).pagination
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      return nested as Record<string, unknown>
    }
  }
  return undefined
}

/** Laravel paginator fields often sit on the JSON root next to `data`. */
function readRootPaginationFields(raw: Record<string, unknown>): Record<string, unknown> {
  const keys = [
    'current_page',
    'currentPage',
    'page',
    'last_page',
    'lastPage',
    'total_pages',
    'per_page',
    'perPage',
    'limit',
    'page_size',
    'pageSize',
    'total',
    'total_count',
    'totalCount',
    'from',
    'to',
  ] as const

  const out: Record<string, unknown> = {}
  for (const key of keys) {
    if (raw[key] !== undefined && raw[key] !== null) {
      out[key] = raw[key]
    }
  }
  return out
}

function mergePaginationSources(raw: Record<string, unknown>): Record<string, unknown> {
  const root = readRootPaginationFields(raw)
  const nested = readMetaRecord(raw) ?? {}
  return { ...root, ...nested }
}

/** Normalize Laravel-style list meta from assorted response shapes. */
export function parseListPageMeta(
  body: unknown,
  fallbackRowCount: number,
): ListPageMeta {
  const raw =
    body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {}

  const metaRaw = mergePaginationSources(raw)

  const per_page =
    Number(
      metaRaw.per_page ??
        metaRaw.perPage ??
        metaRaw.limit ??
        metaRaw.page_size ??
        metaRaw.pageSize,
    ) ||
    fallbackRowCount ||
    20

  const total =
    Number(metaRaw.total ?? metaRaw.total_count ?? metaRaw.totalCount) ||
    fallbackRowCount

  let current_page =
    Number(metaRaw.current_page ?? metaRaw.currentPage ?? metaRaw.page) || 1

  let last_page =
    Number(metaRaw.last_page ?? metaRaw.lastPage ?? metaRaw.total_pages) || 0

  if (last_page < 1 && total > 0 && per_page > 0) {
    last_page = Math.ceil(total / per_page)
  }
  if (last_page < 1) {
    last_page = current_page
  }

  return { current_page, last_page, per_page, total }
}

export function getInfiniteListNextPageParam(
  meta: ListPageMeta,
): number | undefined {
  if (meta.current_page >= meta.last_page) {
    const calcLast =
      meta.total > 0 && meta.per_page > 0
        ? Math.ceil(meta.total / meta.per_page)
        : meta.last_page
    if (meta.current_page >= calcLast) return undefined
    return meta.current_page + 1
  }
  return meta.current_page + 1
}

/** Prefer `lastPageParam` over API `current_page` for infinite queries. */
export function getNextInfinitePageParam(
  lastPageParam: number,
  meta: ListPageMeta,
  rowCount: number,
): number | undefined {
  if (rowCount === 0) return undefined
  const effectiveLastPage =
    meta.last_page > 0
      ? meta.last_page
      : meta.total > 0 && meta.per_page > 0
        ? Math.ceil(meta.total / meta.per_page)
        : lastPageParam
  if (lastPageParam >= effectiveLastPage) return undefined
  return lastPageParam + 1
}
