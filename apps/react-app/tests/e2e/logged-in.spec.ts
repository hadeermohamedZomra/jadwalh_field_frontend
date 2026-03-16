import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

test.describe('Logged-in app', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    await page.route('**/system/client/enums', (route) => {
      route.fulfill({ status: 200, body: JSON.stringify({ data: { enums: {} } }) })
    })
    await page.route('**/*/client/profile', (route) => {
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
