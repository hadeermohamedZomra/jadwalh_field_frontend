import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

const MANAGE_TEAM_URL = '/settings/manage-team'

const MOCK_TEAM_MEMBERS = Array.from({ length: 10 }, (_, index) => {
  const id = index + 1

  return {
    id,
    first_name: `Team${id}`,
    last_name: `Member${id}`,
    full_name: `Team Member ${id}`,
    email: `team${id}@example.com`,
    phone_country_code: '+1',
    phone_national_number: `555000${String(id).padStart(2, '0')}`,
    image_url: null,
    role_key: 2,
    role_value: id % 2 === 0 ? 'Technician' : 'Dispatcher',
    status_key: 2,
    status_value: 'Active',
    street_1: '123 Main St',
    city: 'Riyadh',
    province: 'Riyadh',
    short_address: null,
    invitation_language_key: 1,
    invitation_language_value: 'English',
    survey: 0,
    reassign_incomplete_invoice_reminders: 0,
    schedules: [],
  }
})

function filterTeamMembers(requestUrl: string) {
  const search = new URL(requestUrl).searchParams.get('search')?.trim().toLowerCase()
  if (!search) {
    return MOCK_TEAM_MEMBERS
  }

  return MOCK_TEAM_MEMBERS.filter(
    (member) =>
      member.full_name.toLowerCase().includes(search) ||
      member.email.toLowerCase().includes(search),
  )
}

function addManageTeamMocks(page: import('@playwright/test').Page) {
  page.route((url) => url.pathname.endsWith('/member/users'), (route) => {
    if (route.request().method() !== 'GET') {
      return route.continue()
    }

    const members = filterTeamMembers(route.request().url())

    return route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: members,
        meta: {
          current_page: 1,
          last_page: 1,
          per_page: 30,
          total: members.length,
        },
      }),
    })
  })
}

async function goToPaginationPage(
  page: import('@playwright/test').Page,
  pageNumber: number,
) {
  await page.getByRole('button', { name: String(pageNumber), exact: true }).click()
}

test.describe('Manage Team pagination', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    addManageTeamMocks(page)
    await page.goto(MANAGE_TEAM_URL)
    await expect(page).toHaveURL(/\/settings\/manage-team/)
  })

  test('desktop pagination switches the visible grid rows', async ({ authenticatedPage: page }) => {
    const grid = page.getByRole('grid')

    await expect(page.getByText('1 of 2 pages (10 items)')).toBeVisible()
    await expect(grid.getByText('Team Member 9', { exact: true })).not.toBeVisible()

    await goToPaginationPage(page, 2)

    await expect(page.getByText('2 of 2 pages (10 items)')).toBeVisible()
    await expect(grid.getByText('Team Member 9', { exact: true })).toBeVisible()
    await expect(grid.getByText('Team Member 10', { exact: true })).toBeVisible()
    await expect(grid.getByText('Team Member 1', { exact: true })).not.toBeVisible()
  })

  test('search resets pagination back to the first page', async ({ authenticatedPage: page }) => {
    await goToPaginationPage(page, 2)
    await expect(page.getByText('2 of 2 pages (10 items)')).toBeVisible()

    const grid = page.getByRole('grid')
    await page.getByPlaceholder('Enter name').fill('Member 2')

    await expect(page.getByText('1 of 1 pages (1 items)')).toBeVisible({ timeout: 5_000 })
    await expect(grid.getByText('Team Member 2', { exact: true })).toBeVisible()
    await expect(grid.getByText('Team Member 9', { exact: true })).not.toBeVisible()
  })

  test('mobile pagination switches the visible card rows', async ({ authenticatedPage: page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(MANAGE_TEAM_URL)
    const mobileList = page.locator('.sm\\:hidden')

    await expect(page.getByText('1 of 2 pages (10 items)')).toBeVisible()
    await expect(mobileList.getByText('Team Member 9', { exact: true })).not.toBeVisible()

    await goToPaginationPage(page, 2)

    await expect(page.getByText('2 of 2 pages (10 items)')).toBeVisible()
    await expect(mobileList.getByText('Team Member 9', { exact: true })).toBeVisible()
    await expect(mobileList.getByText('Team Member 10', { exact: true })).toBeVisible()
    await expect(mobileList.getByText('Team Member 1', { exact: true })).not.toBeVisible()
  })
})
