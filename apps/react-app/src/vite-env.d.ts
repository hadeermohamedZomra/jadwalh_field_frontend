/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />
/// <reference types="google.maps" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_FORM_EMBED_CSS_URL?: string;
  readonly VITE_FORM_EMBED_SCRIPT_URL?: string;
  readonly VITE_PUBLIC_FORM_ORIGIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
