import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

test.describe('Logged-in app', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    await page.route('**/system/member/enums', (route) => {
      route.fulfill({ status: 200, body: JSON.stringify({ data: { enums: {} } }) })
    })
    await page.route('**/*/member/profile', (route) => {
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
            features_flags: { clients: true, service_requests: true },
            permissions: ['clients.index', 'clients.service_requests.index', 'settings.show'],
          },
        }),
      })
    })
  })

  test('authenticated user sees home and is not redirected to login', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/(\?|$)/)
    await expect(page.getByRole('banner')).toBeVisible()
  })

  test('can open clients page without redirect', async ({ authenticatedPage: page }) => {
    await page.goto('/clients')
    await expect(page).not.toHaveURL(/\/login/)
  })

  test('can open requests page without redirect', async ({ authenticatedPage: page }) => {
    await page.goto('/requests')
    await expect(page).toHaveURL(/\/requests/)
  })

  test('can open settings page without redirect', async ({ authenticatedPage: page }) => {
    await page.goto('/settings')
    await expect(page).toHaveURL(/\/settings/)
  })

  test('resets the route scroll container on client-side navigation', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/clients')
    await page.waitForSelector('[data-route-scroll-container]')

    await page.evaluate(() => {
      const container = document.querySelector('[data-route-scroll-container]')
      if (!(container instanceof HTMLElement)) return

      const filler = document.createElement('div')
      filler.setAttribute('data-testid', 'scroll-filler')
      filler.style.height = '2000px'
      container.appendChild(filler)
      container.scrollTop = 240
      window.scrollTo(0, 240)
    })

    await page.getByRole('link', { name: /requests/i }).click()
    await expect(page).toHaveURL(/\/requests/)

    const scrollPositions = await page.evaluate(() => {
      const container = document.querySelector('[data-route-scroll-container]')
      return {
        containerTop: container instanceof HTMLElement ? container.scrollTop : null,
        windowTop: window.scrollY,
        documentTop: document.scrollingElement?.scrollTop ?? 0,
      }
    })

    expect(scrollPositions.containerTop).toBe(0)
    expect(scrollPositions.windowTop).toBe(0)
    expect(scrollPositions.documentTop).toBe(0)
  })

  test('logout redirects to /login and clears auth storage', async ({ authenticatedPage: page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/(\?|$)/)

    await page.getByLabel(/user profile/i).click()
    await page.getByRole('button', { name: /logout/i }).click()

    await expect(page).toHaveURL(/\/login/)
    const token = await page.evaluate(() => localStorage.getItem('authToken'))
    const tenant = await page.evaluate(() => localStorage.getItem('authTenant'))
    expect(token).toBeNull()
    expect(tenant).toBeNull()
  })
})
