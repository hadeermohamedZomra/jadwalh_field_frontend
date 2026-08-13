/** Shared helpers for public form share links / embed snippets. */

function originFromAbsoluteUrl(value?: string | null): string {
  const trimmed = value?.trim();
  if (!trimmed) return "";
  try {
    return new URL(trimmed).origin.replace(/\/$/, "");
  } catch {
    return "";
  }
}

/** Prefer the absolute public form URL returned by the backend. */
export function resolvePublicFormUrl(publicUrl?: string | null): string {
  const trimmed = publicUrl?.trim() ?? "";
  if (!trimmed) return "";
  try {
    return new URL(trimmed).toString();
  } catch {
    // Protocol-relative URLs from some environments.
    if (trimmed.startsWith("//")) {
      try {
        return new URL(`https:${trimmed}`).toString();
      } catch {
        return "";
      }
    }
    return "";
  }
}

/** Pull form uuid from share URL path when the show payload omits uuid. */
export function extractFormUuidFromShareUrl(shareUrl?: string | null): string {
  const resolved = resolvePublicFormUrl(shareUrl);
  if (!resolved) return "";
  try {
    const pathname = new URL(resolved).pathname.replace(/\/+$/, "");
    const parts = pathname.split("/").filter(Boolean);
    // `/forms/{uuid}` or `/{tenant}/clienthub/form/{uuid}`
    const formsIdx = parts.lastIndexOf("forms");
    if (formsIdx >= 0 && parts[formsIdx + 1]) {
      return decodeURIComponent(parts[formsIdx + 1]);
    }
    const formIdx = parts.lastIndexOf("form");
    if (
      formIdx >= 0 &&
      parts[formIdx - 1] === "clienthub" &&
      parts[formIdx + 1]
    ) {
      return decodeURIComponent(parts[formIdx + 1]);
    }
  } catch {
    return "";
  }
  return "";
}

function getEmbedAssetUrls(shareUrl?: string | null): {
  cssUrl: string;
  scriptUrl: string;
} {
  const envCss = import.meta.env.VITE_FORM_EMBED_CSS_URL?.trim();
  const envScript = import.meta.env.VITE_FORM_EMBED_SCRIPT_URL?.trim();
  const origin = originFromAbsoluteUrl(shareUrl);
  return {
    cssUrl: envCss || (origin ? `${origin}/embed/form_embed.css` : ""),
    scriptUrl:
      envScript || (origin ? `${origin}/embed/form_embed_snippet.js` : ""),
  };
}

function buildEmbedHostId(formUuid: string, formId: number): string {
  return `${formUuid}-${formId}`;
}

function buildIframeEmbed(shareUrl: string): string {
  return `<iframe src="${shareUrl}" title="Jadwalh form" style="width:100%;min-height:720px;border:0;display:block;" loading="lazy"></iframe>`;
}

/**
 * Build the HTML snippet users paste into their website.
 * Always returns pasteable HTML when `share_url` is a valid absolute URL.
 */
export function buildEmbedCode(
  shareUrl: string,
  formUuid: string,
  formId: number,
): string {
  const resolvedShareUrl = resolvePublicFormUrl(shareUrl);
  if (!resolvedShareUrl) return "";

  const idNum = Number(formId);
  const uuid =
    formUuid.trim() || extractFormUuidFromShareUrl(resolvedShareUrl);
  const { cssUrl, scriptUrl } = getEmbedAssetUrls(resolvedShareUrl);

  if (uuid && Number.isFinite(idNum) && cssUrl && scriptUrl) {
    const embedId = buildEmbedHostId(uuid, idNum);
    return `<div id="${embedId}"></div><link rel="stylesheet" href="${cssUrl}" media="screen" /><script src="${scriptUrl}" clienthub_id="${embedId}" form_url="${resolvedShareUrl}"></script>`;
  }

  // Guaranteed pasteable fallback when uuid/assets are unavailable.
  return buildIframeEmbed(resolvedShareUrl);
}

export function withLeadSource(shareUrl: string, source: string): string {
  const url = new URL(shareUrl);
  url.searchParams.set("lead_source", source);
  return url.toString();
}
