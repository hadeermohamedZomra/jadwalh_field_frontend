/** Fallback when enums are not loaded — matches Arabic invitation_language_key. */
export const DEFAULT_CLIENT_LANGUAGE_KEY = 2;

export type InvitationLanguageOption = {
  value: number;
  text: string;
};

function pickFiniteInt(value: unknown): number | null {
  if (value == null) return null;
  const n = typeof value === "string" ? Number.parseInt(value, 10) : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Prefer `language_key` from show/detail APIs; fall back to legacy `language`. */
export function resolveClientLanguageKey(
  source: { language_key?: unknown; language?: unknown } | null | undefined,
  fallback = DEFAULT_CLIENT_LANGUAGE_KEY,
): number {
  const fromKey = pickFiniteInt(source?.language_key);
  if (fromKey != null) return fromKey;
  const fromLanguage = pickFiniteInt(source?.language);
  if (fromLanguage != null) return fromLanguage;
  return fallback;
}

export function buildInvitationLanguageSelectOptions(
  enums: Record<string, unknown> | null | undefined,
): InvitationLanguageOption[] {
  const raw = enums?.invitation_language_enums;
  if (Array.isArray(raw)) {
    const options: InvitationLanguageOption[] = [];
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const row = item as { label?: string; value?: string | number };
      const parsed = Number(row.value);
      if (!Number.isFinite(parsed)) continue;
      options.push({
        value: parsed,
        text: String(row.label ?? row.value ?? ""),
      });
    }
    if (options.length > 0) return options;
  }

  return [
    { value: 1, text: "اللغة العربية" },
    { value: 2, text: "English" },
  ];
}

/** Default to Arabic (اللغة العربية) when present in enum options. */
export function getDefaultArabicLanguageKey(
  options: InvitationLanguageOption[],
): number {
  const arabic = options.find((o) => /arab|عرب/i.test(o.text));
  if (arabic != null) return arabic.value;
  return options[0]?.value ?? DEFAULT_CLIENT_LANGUAGE_KEY;
}

/** Default to English when present in enum options. */
export function getDefaultEnglishLanguageKey(
  options: InvitationLanguageOption[],
): number {
  const english = options.find((o) => /english/i.test(o.text));
  if (english != null) return english.value;
  return DEFAULT_CLIENT_LANGUAGE_KEY;
}
