/**
 * Note `related_links`: link a note to quote / job / invoice records by numeric id.
 *
 * API shapes we accept:
 * - Object keyed by type: `{ quotes: { id, value }, jobs: { id, value }, ... }`
 * - Flat numbers: `{ quotes: 1, jobs: 2 }`
 * - Array of `{ id, value }` (and legacy number/string entries)
 *
 * Submit: `related_links[quotes]=1&related_links[jobs]=2` (FormData) or flat numbers (JSON).
 */

export type NoteRelatedLinkKey = "quotes" | "jobs" | "invoices";

export type NoteRelatedLinks = Partial<Record<NoteRelatedLinkKey, number>>;

export const NOTE_RELATED_LINK_KEYS: NoteRelatedLinkKey[] = [
  "quotes",
  "jobs",
  "invoices",
];

/**
 * When no specific entity id is passed from the page, checked boxes use these
 * values (same encoding as legacy API arrays: 1 = quotes, 2 = jobs, 3 = invoices).
 */
export const NOTE_RELATED_LINK_TYPE_IDS: Record<NoteRelatedLinkKey, number> = {
  quotes: 1,
  jobs: 2,
  invoices: 3,
};

/** Single field from API: plain number or `{ id, value }`. */
function parseRelatedLinkFieldValue(v: unknown): number | undefined {
  if (v == null) return undefined;
  if (typeof v === "number" && Number.isFinite(v) && v > 0) return v;
  if (typeof v === "string") {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) return n;
    return undefined;
  }
  if (typeof v === "object" && !Array.isArray(v)) {
    const id = Number((v as { id?: unknown }).id);
    if (Number.isFinite(id) && id > 0) return id;
  }
  return undefined;
}

/** Parse API payload into a map of link type → entity id. */
export function mapNoteApiRelatedLinks(raw: unknown): NoteRelatedLinks {
  const out: NoteRelatedLinks = {};
  if (raw == null) return out;

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === "number") {
        if (item === 1) out.quotes = 1;
        else if (item === 2) out.jobs = 2;
        else if (item === 3) out.invoices = 3;
        continue;
      }
      if (typeof item === "string") {
        const n = Number(item);
        if (n === 1) out.quotes = n;
        else if (n === 2) out.jobs = n;
        else if (n === 3) out.invoices = n;
        continue;
      }
      if (item && typeof item === "object") {
        const o = item as { id?: unknown; value?: unknown };
        const id = Number(o.id);
        if (!Number.isFinite(id)) continue;
        const v =
          o.value != null && String(o.value).trim() !== ""
            ? String(o.value).toLowerCase()
            : "";
        if (v === "quotes") out.quotes = id;
        else if (v === "jobs") out.jobs = id;
        else if (v === "invoices") out.invoices = id;
        else {
          if (id === 1) out.quotes = id;
          else if (id === 2) out.jobs = id;
          else if (id === 3) out.invoices = id;
        }
      }
    }
    return out;
  }

  if (typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    for (const key of NOTE_RELATED_LINK_KEYS) {
      const n = parseRelatedLinkFieldValue(o[key]);
      if (n != null) out[key] = n;
    }
  }

  return out;
}

/** Normalize stored note / form default (object, legacy array, or undefined). */
export function normalizeNoteRelatedLinks(raw: unknown): NoteRelatedLinks {
  if (raw == null) return {};
  if (typeof raw === "object" && !Array.isArray(raw)) {
    const o = raw as Record<string, unknown>;
    const hasTyped = NOTE_RELATED_LINK_KEYS.some((k) => o[k] != null);
    if (hasTyped) {
      const out: NoteRelatedLinks = {};
      for (const key of NOTE_RELATED_LINK_KEYS) {
        const n = parseRelatedLinkFieldValue(o[key]);
        if (n != null) out[key] = n;
      }
      return out;
    }
  }
  if (Array.isArray(raw)) return mapNoteApiRelatedLinks(raw);
  return {};
}

export function appendNoteRelatedLinksToFormData(
  formData: FormData,
  prefix: string,
  links: NoteRelatedLinks | undefined,
): void {
  if (!links) return;
  for (const key of NOTE_RELATED_LINK_KEYS) {
    const v = links[key];
    if (v != null && Number.isFinite(v)) {
      formData.append(`${prefix}[${key}]`, String(v));
    }
  }
}

/** Plain object for JSON bodies (omit empty). */
export function noteRelatedLinksToApiRecord(
  links: NoteRelatedLinks | undefined,
): Record<string, number> | undefined {
  if (!links) return undefined;
  const o: Record<string, number> = {};
  for (const key of NOTE_RELATED_LINK_KEYS) {
    const v = links[key];
    if (v != null && Number.isFinite(v)) o[key] = v;
  }
  return Object.keys(o).length > 0 ? o : undefined;
}
