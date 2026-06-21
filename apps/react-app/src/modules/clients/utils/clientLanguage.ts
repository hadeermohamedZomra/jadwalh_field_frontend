/** Fallback when enums are not loaded — matches Arabic invitation_language_key. */
export const DEFAULT_CLIENT_LANGUAGE_KEY = 1;

export type InvitationLanguageOption = {
  value: number;
  text: string;
};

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
