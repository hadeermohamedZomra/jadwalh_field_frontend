import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

const ARABIC_DAY_LABELS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
]

async function setSyncfusionSelectValue(
  page: import('@playwright/test').Page,
  id: string,
  value: string,
) {
  await page.evaluate(
    ({ id, value }) => {
      const input = document.getElementById(id)
      if (!input) throw new Error(`Could not find element #${id}`)

      let el: Element | null = input
      while (el) {
        const instances = (el as unknown as { ej2_instances?: unknown[] }).ej2_instances
        if (instances?.[0]) break
        el = el.parentElement
      }

      const inst = (el as unknown as { ej2_instances?: Array<Record<string, unknown>> })
        ?.ej2_instances?.[0] as
        | {
            value?: string
            index?: number
            dataSource?: Array<{ value?: string }>
            dataBind?: () => void
            change?: (args: { value?: string }) => void
          }
        | undefined

      if (!inst) throw new Error(`Syncfusion instance not found for #${id}`)

      const dataSource = Array.isArray(inst.dataSource) ? inst.dataSource : []
      const index = dataSource.findIndex((row) => String(row?.value ?? '').trim() === value)
      inst.index = index
      inst.value = value
      inst.dataBind?.()
      inst.change?.({ value })
    },
    { id, value },
  )
}

async function openSyncfusionSelect(
  page: import('@playwright/test').Page,
  id: string,
) {
  await page
    .locator(`#${id}`)
    .locator('xpath=ancestor::span[contains(@class, "e-input-group")]')
    .click()
}

function addJobScheduleMocks(page: import('@playwright/test').Page): void {
  page.route((url) => url.pathname.endsWith('/member/profile'), (route) => {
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
            clients: true,
            service_requests: true,
            users: true,
          },
          permissions: [
            'clients.index',
            'clients.service_requests.index',
            'clients.service_requests.store',
            'clients.service_requests.update',
            'settings.show',
            'products-and-services.index',
            'products-and-services.store',
          ],
        },
      }),
    })
  })

  page.route('**/system/member/enums', (route) => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: {
          enums: {
            day_of_week_enums: [
              { value: '1', label: ARABIC_DAY_LABELS[0] },
              { value: '2', label: ARABIC_DAY_LABELS[1] },
              { value: '3', label: ARABIC_DAY_LABELS[2] },
              { value: '4', label: ARABIC_DAY_LABELS[3] },
              { value: '5', label: ARABIC_DAY_LABELS[4] },
              { value: '6', label: ARABIC_DAY_LABELS[5] },
              { value: '7', label: ARABIC_DAY_LABELS[6] },
            ],
            custom_schedule_unit_enum: [
              { value: '1', label: 'Day' },
              { value: '2', label: 'Week' },
              { value: '3', label: 'Month' },
              { value: '4', label: 'Year' },
            ],
            visit_end_after_unit_enum: [
              { value: '1', label: 'Day' },
              { value: '2', label: 'Week' },
              { value: '3', label: 'Month' },
              { value: '4', label: 'Year' },
            ],
          },
        },
      }),
    })
  })

  page.route((url) => url.pathname.endsWith('/member/clients/list'), (route) => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        clients: [
          {
            id: 10,
            first_name: 'John',
            last_name: 'Client',
            company_name: 'Client Co',
          },
        ],
      }),
    })
  })

  page.route((url) => url.pathname.endsWith('/member/users/list'), (route) => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [{ id: 99, name: 'E2E Tech' }],
      }),
    })
  })

  page.route((url) => url.pathname.endsWith('/member/next-number'), (route) => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({ number: '1001' }),
    })
  })
}

function computeFirstWeekdayAfter(startDate: Date, targetWeekday: number): Date {
  const first = new Date(startDate)
  while (first.getDay() !== targetWeekday) {
    first.setDate(first.getDate() + 1)
  }
  return first
}

test.describe('Custom repeat schedule summary', () => {
  test('hides schedule summary for as-needed while keeping end controls visible', async ({
    authenticatedPage: page,
  }) => {
    addJobScheduleMocks(page)
    await page.goto('/jobs/new')

    await page.locator('[role="tab"]').nth(1).click()

    await setSyncfusionSelectValue(page, 'job-visit-repeat-type', 'daily')
    await expect(page.getByText('Total visits')).toBeVisible({ timeout: 10_000 })

    await setSyncfusionSelectValue(page, 'job-visit-repeat-type', 'as_needed')
    await expect(page.getByText('Total visits')).toHaveCount(0)
    await expect(page.locator('#job-visit-end-after')).toBeVisible()
  })

  test('uses first custom occurrence for summary start and uses full enum day labels', async ({
    authenticatedPage: page,
  }) => {
    addJobScheduleMocks(page)
    await page.goto('/jobs/new')

    await page.locator('[role="tab"]').nth(1).click()

    const startYmd = await page.locator('#job-visit-start-date').inputValue()
    const startDate = new Date(`${startYmd}T12:00:00`)
    const targetWeekday = (startDate.getDay() + 1) % 7
    const targetArabicDay = ARABIC_DAY_LABELS[targetWeekday]
    const firstVisitDate = computeFirstWeekdayAfter(startDate, targetWeekday)
    const expectedStartText = new Intl.DateTimeFormat('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(firstVisitDate)

    await setSyncfusionSelectValue(page, 'job-visit-repeat-type', 'custom')
    await expect(page.getByText('Custom schedule')).toBeVisible({ timeout: 10_000 })

    await page.locator('#custom-schedule-unit').click()
    await page.locator('[role="option"]').filter({ hasText: 'Week' }).click()
    await page
      .locator('.custom-repeat-schedule-modal .grid.grid-cols-7.place-items-center button')
      .nth(targetWeekday)
      .click()
    await page
      .locator('.custom-repeat-schedule-modal button')
      .filter({ hasText: /^save$/i })
      .click()

    await page.locator('#job-visit-end-after').fill('2')
    await setSyncfusionSelectValue(page, 'job-visit-end-after-unit', '2')

    await expect(page.getByText('Total visits')).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText('Starts')).toBeVisible()
    await expect(page.getByText(expectedStartText)).toBeVisible()
    await expect(page.getByText(targetArabicDay)).toBeVisible()
  })

  test('shows more than 52 visits for custom daily schedules', async ({
    authenticatedPage: page,
  }) => {
    addJobScheduleMocks(page)
    await page.goto('/jobs/new')

    await page.locator('[role="tab"]').nth(1).click()

    await setSyncfusionSelectValue(page, 'job-visit-repeat-type', 'custom')
    const customScheduleModal = page.getByRole('dialog', {
      name: /set up recurring/i,
    })
    await expect(customScheduleModal).toBeVisible({
      timeout: 10_000,
    })

    await customScheduleModal.locator('#custom-schedule-unit').click()
    await page.locator('[role="option"]').filter({ hasText: 'Day' }).click()
    await customScheduleModal
      .locator('button')
      .filter({ hasText: /^save$/i })
      .click()

    await page.locator('#job-visit-end-after').fill('60')
    await setSyncfusionSelectValue(page, 'job-visit-end-after-unit', '1')

    const totalVisitsSummary = page
      .locator('span.inline-flex.items-baseline.gap-1')
      .filter({ hasText: 'Total visits' })

    await expect(totalVisitsSummary).toBeVisible({ timeout: 10_000 })
    await expect(totalVisitsSummary).toContainText(/Total visits\s*60/)
  })

  test('clears custom description when switching away and can reopen custom', async ({
    authenticatedPage: page,
  }) => {
    addJobScheduleMocks(page)
    await page.goto('/jobs/new')

    await page.locator('[role="tab"]').nth(1).click()

    await setSyncfusionSelectValue(page, 'job-visit-repeat-type', 'custom')
    const customScheduleModal = page.getByRole('dialog', {
      name: /set up recurring/i,
    })
    await expect(customScheduleModal).toBeVisible({ timeout: 10_000 })

    await customScheduleModal.locator('#custom-schedule-unit').click()
    await page.locator('[role="option"]').filter({ hasText: 'Day' }).click()
    await customScheduleModal
      .locator('button')
      .filter({ hasText: /^save$/i })
      .click()
    await expect(customScheduleModal).toBeHidden({ timeout: 10_000 })

    await expect(page.getByText(/Repeats every 1 Day/i)).toBeVisible({
      timeout: 10_000,
    })

    await openSyncfusionSelect(page, 'job-visit-repeat-type')
    await page.locator('#job-visit-repeat-type_popup .e-list-item', {
      hasText: /^Daily$/,
    }).click()

    await expect(page.getByText(/Repeats every 1 Day/i)).toHaveCount(0)

    await openSyncfusionSelect(page, 'job-visit-repeat-type')
    await page.locator('#job-visit-repeat-type_popup .e-list-item', {
      hasText: /Custom schedule/i,
    }).click()

    await expect(customScheduleModal).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('#job-visit-repeat-type')).toHaveValue(
      /Custom schedule/i,
    )
    await customScheduleModal
      .locator('button')
      .filter({ hasText: /^save$/i })
      .click()
    await expect(customScheduleModal).toBeHidden({ timeout: 10_000 })
    await expect(page.locator('#job-visit-repeat-type')).toHaveValue(
      /Custom schedule/i,
    )
  })
})
