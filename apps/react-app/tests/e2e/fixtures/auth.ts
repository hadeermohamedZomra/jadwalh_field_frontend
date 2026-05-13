import { test as base } from '@playwright/test'

/**
 * Storage keys must match @jadwalh-field/utils (authToken, authTenant).
 * Set PLAYWRIGHT_AUTH_TOKEN and PLAYWRIGHT_AUTH_TENANT in env for tests that need
 * a real API (e.g. from a one-time manual login or test-only API).
 * If unset, placeholder values are used so the app does not redirect to /login;
 * API calls may then return 401.
 */
const AUTH_TOKEN_KEY = 'authToken'
const AUTH_TENANT_KEY = 'authTenant'

function getAuthCredentials(): { token: string; tenant: string } {
  const token = process.env.PLAYWRIGHT_AUTH_TOKEN ?? 'e2e-test-token'
  const tenant = process.env.PLAYWRIGHT_AUTH_TENANT ?? 'e2e-test-tenant'
  return { token, tenant }
}

/** Mock responses for enums and profile so the app does not 401 on load when using placeholder token. */
export function addLoggedInApiMocks(page: import('@playwright/test').Page): void {
  page.route('**/system/member/enums', (route) => {
    route.fulfill({ status: 200, body: JSON.stringify({ data: { enums: {} } }) })
  })
  page.route(
    (url) => url.pathname.endsWith('/member/profile'),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: {
            provisioning_status: 3,
            role_key: 1,
            first_name: 'E2E',
            last_name: 'User',
            full_name: 'E2E User',
            email: 'e2e@example.com',
            features_flags: {
              calendar: true,
              clients: true,
              service_requests: true,
              users: true,
            },
            permissions: [
              'clients.index',
              'clients.service_requests.index',
              'settings.show',
              'settings.update',
              'products-and-services.index',
              'products-and-services.store',
              'products-and-services.update',
              'products-and-services.destroy',
            ],
          },
        }),
      })
    }
  )
}

/**
 * Injects auth token and tenant into the page's localStorage and reloads
 * so Redux/store hydrates. Call this in the browser context (e.g. before
 * visiting a protected route).
 */
export async function injectAuthStorage(page: import('@playwright/test').Page): Promise<void> {
  const { token, tenant } = getAuthCredentials()
  addLoggedInApiMocks(page)
  await page.goto('/')
  await page.evaluate(
    ({ tokenKey, tenantKey, tokenVal, tenantVal }) => {
      localStorage.setItem(tokenKey, tokenVal)
      localStorage.setItem(tenantKey, tenantVal)
      localStorage.setItem('lang', 'en')
    },
    {
      tokenKey: AUTH_TOKEN_KEY,
      tenantKey: AUTH_TENANT_KEY,
      tokenVal: token,
      tenantVal: tenant,
    }
  )
  await page.reload()
}

export const test = base.extend<{ authenticatedPage: import('@playwright/test').Page }>({
  authenticatedPage: async ({ page }, use) => {
    await injectAuthStorage(page)
    await use(page)
  },
})

export { expect } from '@playwright/test'
