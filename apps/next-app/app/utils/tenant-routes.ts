export function tenantPath(tenant: string, path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `/${tenant}${normalized}`
}

export const CLIENT_HUB_EMAIL_KEY = 'clientHubEmail'
