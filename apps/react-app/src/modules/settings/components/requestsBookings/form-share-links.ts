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
    // Validate absolute URL — relative paths are not shareable across browsers.
    return new URL(trimmed).toString();
  } catch {
    return "";
  }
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

export function buildEmbedCode(
  shareUrl: string,
  formUuid: string,
  formId: number,
): string {
  const resolvedShareUrl = resolvePublicFormUrl(shareUrl);
  if (!resolvedShareUrl) return "";
  const embedId = buildEmbedHostId(formUuid, formId);
  const { cssUrl, scriptUrl } = getEmbedAssetUrls(resolvedShareUrl);
  if (!cssUrl || !scriptUrl) return "";
  return `<div id="${embedId}"></div>
<link rel="stylesheet" href="${cssUrl}" media="screen" />
<script src="${scriptUrl}" clienthub_id="${embedId}" form_url="${resolvedShareUrl}"></script>`;
}

export function withLeadSource(shareUrl: string, source: string): string {
  const url = new URL(shareUrl);
  url.searchParams.set("lead_source", source);
  return url.toString();
}
