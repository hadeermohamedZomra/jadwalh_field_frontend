import { expect } from '@playwright/test'
import { test } from '@playwright/test'

const TEST_LOGIN_EMAIL = 'amr@zumra.sa'
const TEST_OTP = '111'

test.describe('Auth', () => {
  test('unauthenticated user visiting / is redirected to /login', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/login/)
  })

  test('login page shows sign-in options', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByTestId('login-with-email')).toBeVisible()
  })

  test('email login flow: login options -> email -> verify-email (mocked send)', async ({
    page,
  }) => {
    await page.route('**/system/client/send', (route) => {
      route.fulfill({ status: 200, body: JSON.stringify({ message: 'ok' }) })
    })

    await page.goto('/login')
    await page.getByTestId('login-with-email').click()
    await expect(page).toHaveURL(/\/login\/email/)

    await page.locator('#login-email').fill(TEST_LOGIN_EMAIL)
    await page.getByTestId('login-submit').click()

    await expect(page).toHaveURL(/\/login\/verify-email/)
    const emailInStorage = await page.evaluate(() => localStorage.getItem('email'))
    expect(emailInStorage).toBe(TEST_LOGIN_EMAIL)
  })

  test('verify OTP step with mocked verify API redirects to home', async ({ page }) => {
    await page.route('**/system/client/send', (route) => {
      route.fulfill({ status: 200, body: JSON.stringify({ message: 'ok' }) })
    })
    await page.route('**/system/client/verify', (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          token: 'e2e-verify-token',
          user: { tenants: [{ tenant: 'e2e-tenant', provisioning_status: 3 }] },
        }),
      })
    })

    await page.goto('/login')
    await page.getByTestId('login-with-email').click()
    await page.locator('#login-email').fill(TEST_LOGIN_EMAIL)
    await page.getByTestId('login-submit').click()
    await expect(page).toHaveURL(/\/login\/verify-email/)

    const otpInputs = page.locator('.syncfusion-otp-wrapper input:not([type=hidden])')
    await otpInputs.nth(0).fill(TEST_OTP[0])
    await otpInputs.nth(1).fill(TEST_OTP[1])
    await otpInputs.nth(2).fill(TEST_OTP[2])
    await page.getByTestId('verify-otp-submit').click()

    await expect(page).toHaveURL(/\/(\?|$)/)
  })
})
