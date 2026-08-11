/** Base API URL (no trailing slash). */
export function getApiBase(): string {
  let base = process.env.NEXT_PUBLIC_API_URL ?? "";
  base = base.replace(/\/$/, "");
  while (base.includes("/api/api/")) {
    base = base.replace(/\/api\/api\//g, "/api/");
  }
  return base;
}
