import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

const PRODUCTS_SERVICES_URL = '/settings/products-services'

/** Mock list: API shape (snake_case, numbers for enums). 2 items for search, edit, delete. */
const MOCK_LIST = [
  {
    id: 1,
    item_type: 2,
    item_type_value: 'Service',
    name: 'AC Maintenance Visit',
    description: 'Routine HVAC inspection and maintenance.',
    cost: 120,
    markup: 24,
    unit_price: 144,
    is_exempt_from_tax: false,
    is_online_booking_enabled: true,
    booking_type: 1,
    service_duration: 60,
    allow_quantity_selection: false,
    min_quantity: 1,
    max_quantity: 1,
    image_url: null,
  },
  {
    id: 2,
    item_type: 1,
    item_type_value: 'Product',
    name: 'Smart Thermostat',
    description: 'Wi-Fi enabled thermostat.',
    cost: 240,
    markup: 36,
    unit_price: 276,
    is_exempt_from_tax: false,
    is_online_booking_enabled: false,
    booking_type: 1,
    service_duration: 60,
    allow_quantity_selection: true,
    min_quantity: 1,
    max_quantity: 10,
    image_url: null,
  },
]

/** Single item for GET by id (edit). */
function mockItem(id: number) {
  const base = MOCK_LIST.find((i) => i.id === id) ?? MOCK_LIST[0]
  return { ...base, id }
}

function addProductsServicesMocks(page: import('@playwright/test').Page) {
  page.route('**/member/products-and-services', (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({ data: MOCK_LIST }),
      })
    }
    if (route.request().method() === 'POST') {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({ data: { id: 99, name: 'Created' } }),
      })
    }
    return route.continue()
  })
  page.route('**/member/products-and-services/*', (route) => {
    const url = route.request().url()
    const id = parseInt(url.split('/').filter(Boolean).pop() ?? '0', 10)
    if (route.request().method() === 'GET') {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({ data: mockItem(id) }),
      })
    }
    if (route.request().method() === 'PUT') {
      return route.fulfill({ status: 200, body: JSON.stringify({ data: { id } }) })
    }
    if (route.request().method() === 'DELETE') {
      return route.fulfill({ status: 200, body: JSON.stringify({}) })
    }
    return route.continue()
  })
}

/**
 * Select an option from a Syncfusion DropDownList.
 * Opens the popup via the component API (on the <input> element),
 * then clicks the list item via Playwright so the change event fires normally.
 */
async function selectDropdownOption(
  page: import('@playwright/test').Page,
  dropdownId: string,
  optionText: string,
) {
  const input = page.locator(`#${dropdownId}`)
  await input.waitFor({ state: 'attached', timeout: 5_000 })
  await page.evaluate((id) => {
    const el = document.getElementById(id)
    const inst = (el as any)?.ej2_instances?.[0]
    if (!inst || typeof inst.showPopup !== 'function') {
      throw new Error(`No Syncfusion DDL instance on #${id}`)
    }
    inst.showPopup()
  }, dropdownId)
  const popup = page.locator('.e-popup.e-ddl')
  await popup.waitFor({ state: 'visible', timeout: 5_000 })
  await popup.locator('.e-list-item').filter({ hasText: optionText }).click()
  await popup.waitFor({ state: 'hidden', timeout: 5_000 })
}

test.describe('Products & Services – List and navigation', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    addProductsServicesMocks(page)
    await page.goto(PRODUCTS_SERVICES_URL)
    await expect(page).toHaveURL(/\/settings\/products-services/)
  })

  test('page shows title and description', async ({ authenticatedPage: page }) => {
    await expect(page.getByText('Product / Service')).toBeVisible()
    await expect(
      page.getByText(/Add and update your products & services to stay organized/)
    ).toBeVisible()
  })

  test('Add new button opens add modal', async ({ authenticatedPage: page }) => {
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()
    await expect(page.getByRole('button', { name: /Create/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /Cancel/i })).toBeVisible()
  })

  test('search filters list by name on input', async ({ authenticatedPage: page }) => {
    const grid = page.getByRole('grid')
    await expect(grid.getByText('AC Maintenance Visit')).toBeVisible({ timeout: 15_000 })
    const searchInput = page.getByRole('main').getByPlaceholder('Enter name')
    await searchInput.click()
    await searchInput.pressSequentially('Smart')
    await expect(grid.getByText('Smart Thermostat')).toBeVisible({ timeout: 5_000 })
    await expect(grid.getByText('AC Maintenance Visit')).not.toBeVisible()
  })

  test('grid shows name, type and actions', async ({ authenticatedPage: page }) => {
    const grid = page.getByRole('grid')
    await expect(grid.getByText('AC Maintenance Visit')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole('button', { name: /More/i }).first()).toBeVisible({ timeout: 10_000 })
  })

  test('Costs section has toggle and description', async ({ authenticatedPage: page }) => {
    await expect(page.getByText('Products & Services costs')).toBeVisible()
    await expect(
      page.getByText(/Add costs to your product and services on quotes and jobs/)
    ).toBeVisible()
  })
})

test.describe('Products & Services – Add modal validations', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    addProductsServicesMocks(page)
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()
  })

  test('item type is required – shows message on Create', async ({ authenticatedPage: page }) => {
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Item type is required')).toBeVisible()
  })

  test('name is required – shows message on Create', async ({ authenticatedPage: page }) => {
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Name is required')).toBeVisible()
  })

  test('name max length 100 – shows validation message when over 100 chars', async ({
    authenticatedPage: page,
  }) => {
    const dialog = page.getByRole('dialog')
    const nameInput = dialog.locator('#ps-name')
    await nameInput.waitFor({ state: 'visible', timeout: 5_000 })
    await nameInput.evaluate((el: HTMLInputElement) => {
      el.removeAttribute('maxlength')
    })
    await nameInput.fill('a'.repeat(101))
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Maximum length is 100 characters')).toBeVisible({ timeout: 5_000 })
  })

  test('description max length 50 – shows validation message when over 50 chars', async ({
    authenticatedPage: page,
  }) => {
    const dialog = page.getByRole('dialog')
    await selectDropdownOption(page, 'ps-item-type', 'Product')
    await dialog.locator('#ps-name').fill('Has Long Desc')
    const descInput = dialog.locator('#ps-description')
    await descInput.waitFor({ state: 'visible', timeout: 5_000 })
    await descInput.evaluate((el: HTMLInputElement) => {
      el.removeAttribute('maxlength')
    })
    await descInput.fill('b'.repeat(51))
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Maximum length is 50 characters')).toBeVisible({ timeout: 5_000 })
  })

  test('allow quantity shows min/max fields when checkbox is checked', async ({
    authenticatedPage: page,
  }) => {
    const dialog = page.getByRole('dialog')
    await selectDropdownOption(page, 'ps-item-type', 'Product')
    await dialog.locator('#ps-name').fill('Qty Item')
    await dialog.getByRole('switch', { name: /Online booking/i }).click()
    await expect(dialog.getByText('Allow the customer to select the quantity')).toBeVisible({ timeout: 5_000 })
    await dialog.getByRole('checkbox', { name: /Allow the customer to select the quantity/i }).click()
    await expect(dialog.locator('#ps-min-qty')).toBeVisible({ timeout: 5_000 })
    await expect(dialog.locator('#ps-max-qty')).toBeVisible({ timeout: 5_000 })
    await expect(dialog.locator('#ps-min-qty')).toHaveValue('1')
    await expect(dialog.locator('#ps-max-qty')).toHaveValue('1')
  })

  test('max quantity must be greater than min – submit with max <= min shows message', async ({
    authenticatedPage: page,
  }) => {
    const dialog = page.getByRole('dialog')
    await selectDropdownOption(page, 'ps-item-type', 'Service')
    await dialog.locator('#ps-name').fill('Qty Service')
    await dialog.getByRole('switch', { name: /Online booking/i }).click()
    await dialog.getByRole('checkbox', { name: /Allow the customer to select the quantity/i }).click()
    await dialog.locator('#ps-min-qty').fill('5')
    await dialog.locator('#ps-max-qty').fill('3')
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(
      dialog.getByText('Maximum quantity must be greater than minimum quantity')
    ).toBeVisible({ timeout: 5_000 })
  })

  test('valid item type + name passes required validation and submits', async ({
    authenticatedPage: page,
  }) => {
    const dialog = page.getByRole('dialog')
    await selectDropdownOption(page, 'ps-item-type', 'Product')
    await dialog.locator('#ps-name').fill('E2E Test Product')
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Add Service / Product')).not.toBeVisible({ timeout: 10_000 })
  })
})

test.describe('Products & Services – Add modal numeric defaults and unit price', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    addProductsServicesMocks(page)
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()
  })

  test('cost and unit price default to 0.00, markup to 0', async ({ authenticatedPage: page }) => {
    const dialog = page.getByRole('dialog')
    const costInput = dialog.locator('#ps-cost')
    const markupInput = dialog.locator('#ps-markup')
    const unitPriceInput = dialog.locator('#ps-unit-price')
    await expect(costInput).toHaveValue('0.00', { timeout: 5_000 })
    await expect(markupInput).toHaveValue('0', { timeout: 5_000 })
    await expect(unitPriceInput).toHaveValue('0.00', { timeout: 5_000 })
  })

  test('unit price updates when cost and markup change (cost + markup)', async ({
    authenticatedPage: page,
  }) => {
    const dialog = page.getByRole('dialog')
    const costInput = dialog.locator('#ps-cost')
    const markupInput = dialog.locator('#ps-markup')
    const unitPriceInput = dialog.locator('#ps-unit-price')
    await costInput.fill('100')
    await markupInput.fill('20')
    await expect(unitPriceInput).toHaveValue('120', { timeout: 5_000 })
  })
})

test.describe('Products & Services – Add modal online booking visibility', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    addProductsServicesMocks(page)
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()
  })

  test('online booking section hidden by default', async ({ authenticatedPage: page }) => {
    await expect(page.getByText('Book a service as')).not.toBeVisible()
  })

  test('turning online booking on shows Book as, duration, allow quantity', async ({
    authenticatedPage: page,
  }) => {
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('switch', { name: /Online booking/i }).click()
    await expect(dialog.getByText('Book a service as')).toBeVisible({ timeout: 5_000 })
    await expect(dialog.getByText('Service duration')).toBeVisible({ timeout: 5_000 })
    await expect(dialog.getByText('Allow the customer to select the quantity')).toBeVisible({ timeout: 5_000 })
    await expect(
      dialog.getByText(/These settings are only available for online booking/)
    ).toBeVisible({ timeout: 5_000 })
  })
})

test.describe('Products & Services – Edit and Delete', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    addProductsServicesMocks(page)
    await page.goto(PRODUCTS_SERVICES_URL)
    const grid = page.getByRole('grid')
    await expect(grid.getByText('AC Maintenance Visit')).toBeVisible({ timeout: 15_000 })
  })

  test('edit opens modal with Update and pre-filled name', async ({ authenticatedPage: page }) => {
    await page.getByRole('button', { name: /More/i }).first().click({ timeout: 10_000 })
    await page.getByRole('button', { name: /Edit/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Edit Service / Product')).toBeVisible({ timeout: 10_000 })
    await expect(dialog.getByRole('button', { name: /Update/i })).toBeVisible()
    await expect(dialog.locator('#ps-name')).toHaveValue('AC Maintenance Visit', { timeout: 5_000 })
  })

  test('delete shows confirmation and removes item on confirm', async ({
    authenticatedPage: page,
  }) => {
    const deletedIds: number[] = []
    await page.route('**/member/products-and-services', async (route) => {
      if (route.request().method() === 'GET') {
        const remaining = MOCK_LIST.filter((i) => !deletedIds.includes(i.id))
        return route.fulfill({
          status: 200,
          body: JSON.stringify({ data: remaining }),
        })
      }
      return route.continue()
    })
    await page.route('**/member/products-and-services/*', async (route) => {
      const url = route.request().url()
      const id = parseInt(url.split('/').filter(Boolean).pop() ?? '0', 10)
      if (route.request().method() === 'DELETE') {
        deletedIds.push(id)
        return route.fulfill({ status: 200, body: JSON.stringify({}) })
      }
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 200,
          body: JSON.stringify({ data: mockItem(id) }),
        })
      }
      return route.continue()
    })

    const grid = page.getByRole('grid')
    await expect(grid.getByText('Smart Thermostat')).toBeVisible({ timeout: 10_000 })
    await page.getByRole('button', { name: /More/i }).nth(1).click({ timeout: 10_000 })
    await page.getByRole('button', { name: /Delete/i }).click()
    await expect(page.getByText('Are you sure you want to delete this item?')).toBeVisible({ timeout: 5_000 })
    await page.getByRole('button', { name: /Yes/i }).click()
    await expect(grid.getByText('Smart Thermostat')).not.toBeVisible({ timeout: 10_000 })
  })
})
