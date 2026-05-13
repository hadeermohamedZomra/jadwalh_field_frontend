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

async function blockCalendarApis(page: import('@playwright/test').Page) {
  const requests: string[] = []

  await page.route(
    (url) => url.pathname.includes('/member/calendar'),
    async (route, request) => {
      requests.push(`${request.method()} ${new URL(request.url()).pathname}`)
      await route.abort()
    },
  )

  return requests
}

async function storeCalendarPreferences(
  page: import('@playwright/test').Page,
  preferences: CalendarPreferences,
) {
  await page.evaluate((storedPreferences) => {
    localStorage.setItem('calendarPreferences', JSON.stringify(storedPreferences))
  }, preferences)
}

async function readCalendarPreferences(
  page: import('@playwright/test').Page,
): Promise<CalendarPreferences | null> {
  return page.evaluate(() => {
    const stored = localStorage.getItem('calendarPreferences')
    return stored ? JSON.parse(stored) : null
  })
}

test.describe('calendar setup wizard', () => {
  test('keeps selected preferences local until the final submit', async ({ page }) => {
    const calendarRequests = await blockCalendarApis(page)
    await injectAuthStorage(page)
    await page.goto('/calendar')

    await expect(page.getByText('Customize your schedule')).toBeVisible()
    await page.getByRole('button', { name: /nested/i }).click()

    expect(calendarRequests).toEqual([])
    await expect.poll(() => readCalendarPreferences(page)).toBeNull()

    await expect(page.getByRole('button', { name: /nested/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /finish/i }).click()

    await expect.poll(() => readCalendarPreferences(page)).toMatchObject({
      ...DEFAULT_PREFERENCES,
      setup_completed: true,
      appointment_layout: 'nested',
    })
    expect(calendarRequests).toEqual([])
  })

  test('finishes setup and skips the wizard on completed preferences', async ({ page }) => {
    const calendarRequests = await blockCalendarApis(page)
    await injectAuthStorage(page)
    await storeCalendarPreferences(page, {
      ...DEFAULT_PREFERENCES,
      setup_completed: true,
      show_weekends: true,
    })
    await page.goto('/calendar')

    await expect(page.getByText('Customize your schedule')).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Schedule' })).toBeVisible()
    expect(calendarRequests).toEqual([])
  })

  test('opens the wizard from the calendar sidebar tab', async ({ page }) => {
    const calendarRequests = await blockCalendarApis(page)
    await injectAuthStorage(page)
    await storeCalendarPreferences(page, {
      ...DEFAULT_PREFERENCES,
      setup_completed: true,
    })
    await page.goto('/calendar')

    await expect(page.getByText('Customize your schedule')).toBeHidden()
    await page.getByRole('link', { name: /calendar/i }).click()

    await expect(page).toHaveURL(/\/calendar\?setup=1$/)
    await expect(page.getByText('Customize your schedule')).toBeVisible()
    expect(calendarRequests).toEqual([])
  })

  test('marks setup complete from the final step', async ({ page }) => {
    const calendarRequests = await blockCalendarApis(page)
    await injectAuthStorage(page)
    await page.goto('/calendar')

    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /continue/i }).click()
    await page.getByRole('button', { name: /finish/i }).click()

    await expect.poll(async () => {
      const preferences = await readCalendarPreferences(page)
      return preferences?.setup_completed
    }).toBe(true)
    await expect(page.getByText('Customize your schedule')).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Schedule' })).toBeVisible()
    expect(calendarRequests).toEqual([])
  })
})
