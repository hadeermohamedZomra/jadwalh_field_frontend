/** Shared helpers for public form share links / embed snippets. */

export function getPublicFormOrigin(): string {
  const configured = import.meta.env.VITE_PUBLIC_FORM_ORIGIN?.trim();
  if (configured) return configured.replace(/\/$/, "");
  if (typeof window !== "undefined" && window.location.origin) {
    return window.location.origin;
  }
  return "";
}

export function buildPublicFormUrl(uuid: string): string {
  const origin = getPublicFormOrigin();
  if (!origin) return `/forms/${encodeURIComponent(uuid)}`;
  return `${origin}/forms/${encodeURIComponent(uuid)}`;
}

function getEmbedAssetUrls(): { cssUrl: string; scriptUrl: string } {
  const envCss = import.meta.env.VITE_FORM_EMBED_CSS_URL?.trim();
  const envScript = import.meta.env.VITE_FORM_EMBED_SCRIPT_URL?.trim();
  const origin = getPublicFormOrigin();
  return {
    cssUrl: envCss || (origin ? `${origin}/embed/form_embed.css` : "/embed/form_embed.css"),
    scriptUrl:
      envScript ||
      (origin ? `${origin}/embed/form_embed_snippet.js` : "/embed/form_embed_snippet.js"),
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
  const embedId = buildEmbedHostId(formUuid, formId);
  const { cssUrl, scriptUrl } = getEmbedAssetUrls();
  return `<div id="${embedId}"></div>
<link rel="stylesheet" href="${cssUrl}" media="screen" />
<script src="${scriptUrl}" clienthub_id="${embedId}" form_url="${shareUrl}"></script>`;
}

export function withLeadSource(shareUrl: string, source: string): string {
  const url = new URL(shareUrl);
  url.searchParams.set("lead_source", source);
  return url.toString();
}
