import { expect, test } from '@playwright/test'
import { injectAuthStorage } from './fixtures/auth'

type CalendarPreferences = {
  setup_completed: boolean
  appointment_layout: 'stacked' | 'nested'
  completed_appointments_style: 'strikethrough' | 'grey_out'
  day_view_orientation: 'horizontal' | 'vertical'
  show_weekends: boolean
}

const DEFAULT_PREFERENCES: CalendarPreferences = {
  setup_completed: false,
  appointment_layout: 'stacked',
  completed_appointments_style: 'strikethrough',
  day_view_orientation: 'horizontal',
  show_weekends: false,
}

async function mockCalendarApis(
  page: import('@playwright/test').Page,
  initial: CalendarPreferences,
) {
  let preferences = { ...initial }
  const patches: Partial<CalendarPreferences>[] = []
  let completeRequests = 0

  await page.route(
    (url) => url.pathname.endsWith('/member/calendar-preferences/complete'),
    async (route) => {
      completeRequests += 1
      preferences = { ...preferences, setup_completed: true }
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ data: preferences }),
        contentType: 'application/json',
      })
    },
  )

  await page.route(
    (url) => url.pathname.endsWith('/member/calendar-preferences'),
    async (route, request) => {
      if (request.method() === 'PATCH') {
        const draft = request.postDataJSON() as Partial<CalendarPreferences>
        patches.push(draft)
        preferences = { ...preferences, ...draft }
      }
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ data: preferences }),
        contentType: 'application/json',
      })
    },
  )

  await page.route(
    (url) => url.pathname.endsWith('/member/calendar/events'),
    async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: [
            {
              id: 'calendar-test-visit',
              title: 'Calendar test visit',
              start_date: new Date().toISOString().slice(0, 10),
              start_time: '09:00',
              end_time: '10:00',
              status_key: 5,
              status_value: 'Completed',
              color: 'green',
            },
          ],
        }),
        contentType: 'application/json',
      })
    },
  )

  return {
    get preferences() {
      return preferences
    },
    get patches() {
      return patches
    },
    get completeRequests() {
      return completeRequests
    },
  }
}

test.describe('calendar setup wizard', () => {
  test('keeps selected preferences local until the final submit', async ({ page }) => {
    const api = await mockCalendarApis(page, DEFAULT_PREFERENCES)
    await injectAuthStorage(page)
    await page.goto('/calendar')

    await expect(page.getByText('Customize your schedule')).toBeVisible()
    await page.getByRole('button', { name: /nested/i }).click()

    expect(api.preferences.appointment_layout).toBe('stacked')
    expect(api.patches).toEqual([])

    await expect(page.getByRole('button', { name: /nested/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /finish/i }).click()

    await expect.poll(() => api.preferences.appointment_layout).toBe('nested')
    expect(api.patches).toContainEqual({
      appointment_layout: 'nested',
      completed_appointments_style: 'strikethrough',
      day_view_orientation: 'horizontal',
      show_weekends: false,
    })
    await expect.poll(() => api.completeRequests).toBe(1)
  })

  test('finishes setup and skips the wizard on completed preferences', async ({ page }) => {
    await mockCalendarApis(page, {
      ...DEFAULT_PREFERENCES,
      setup_completed: true,
      show_weekends: true,
    })
    await injectAuthStorage(page)
    await page.goto('/calendar')

    await expect(page.getByText('Customize your schedule')).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Schedule' })).toBeVisible()
  })

  test('opens the wizard from the calendar sidebar tab', async ({ page }) => {
    await mockCalendarApis(page, {
      ...DEFAULT_PREFERENCES,
      setup_completed: true,
    })
    await injectAuthStorage(page)
    await page.goto('/calendar')

    await expect(page.getByText('Customize your schedule')).toBeHidden()
    await page.getByRole('link', { name: /calendar/i }).click()

    await expect(page).toHaveURL(/\/calendar\?setup=1$/)
    await expect(page.getByText('Customize your schedule')).toBeVisible()
  })

  test('marks setup complete from the final step', async ({ page }) => {
    const api = await mockCalendarApis(page, DEFAULT_PREFERENCES)
    await injectAuthStorage(page)
    await page.goto('/calendar')

    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /finish/i }).click()

    await expect.poll(() => api.preferences.setup_completed).toBe(true)
    await expect(page.getByText('Customize your schedule')).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Schedule' })).toBeVisible()
  })
})
