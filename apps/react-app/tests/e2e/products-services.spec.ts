import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

const PRODUCTS_SERVICES_URL = '/settings/products-services'

/** Mock list: API shape (snake_case, numbers for enums). */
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
  {
    id: 3,
    item_type: 2,
    item_type_value: 'Service',
    name: 'Coil Cleaning',
    description: 'Deep cleaning for condenser and evaporator coils.',
    cost: 80,
    markup: 16,
    unit_price: 96,
    is_exempt_from_tax: false,
    is_online_booking_enabled: true,
    booking_type: 1,
    service_duration: 45,
    allow_quantity_selection: false,
    min_quantity: 1,
    max_quantity: 1,
    image_url: null,
  },
  {
    id: 4,
    item_type: 1,
    item_type_value: 'Product',
    name: 'Air Filter Pack',
    description: 'Replacement filter set for standard systems.',
    cost: 35,
    markup: 10,
    unit_price: 45,
    is_exempt_from_tax: false,
    is_online_booking_enabled: false,
    booking_type: 1,
    service_duration: 60,
    allow_quantity_selection: true,
    min_quantity: 1,
    max_quantity: 5,
    image_url: null,
  },
  {
    id: 5,
    item_type: 2,
    item_type_value: 'Service',
    name: 'Duct Inspection',
    description: 'Inspect airflow and ductwork integrity.',
    cost: 65,
    markup: 13,
    unit_price: 78,
    is_exempt_from_tax: false,
    is_online_booking_enabled: true,
    booking_type: 1,
    service_duration: 30,
    allow_quantity_selection: false,
    min_quantity: 1,
    max_quantity: 1,
    image_url: null,
  },
  {
    id: 6,
    item_type: 1,
    item_type_value: 'Product',
    name: 'Thermostat Wiring Kit',
    description: 'Installation kit for smart thermostat upgrades.',
    cost: 55,
    markup: 11,
    unit_price: 66,
    is_exempt_from_tax: false,
    is_online_booking_enabled: false,
    booking_type: 1,
    service_duration: 60,
    allow_quantity_selection: true,
    min_quantity: 1,
    max_quantity: 3,
    image_url: null,
  },
  {
    id: 7,
    item_type: 2,
    item_type_value: 'Service',
    name: 'Emergency Callout',
    description: 'Priority after-hours HVAC support.',
    cost: 180,
    markup: 40,
    unit_price: 220,
    is_exempt_from_tax: false,
    is_online_booking_enabled: true,
    booking_type: 1,
    service_duration: 90,
    allow_quantity_selection: false,
    min_quantity: 1,
    max_quantity: 1,
    image_url: null,
  },
]

/** Single item for GET by id (edit). */
function mockItem(id: number) {
  const base = MOCK_LIST.find((i) => i.id === id) ?? MOCK_LIST[0]
  return { ...base, id }
}

function filterProductsBySearch(
  items: typeof MOCK_LIST,
  requestUrl: string,
) {
  const search = new URL(requestUrl).searchParams.get('search')?.trim().toLowerCase()
  if (!search) {
    return items
  }

  return items.filter((item) => item.name.toLowerCase().includes(search))
}

function paginateProductsList(items: typeof MOCK_LIST, requestUrl: string) {
  const url = new URL(requestUrl)
  const perPage = Math.max(
    1,
    Number(url.searchParams.get('per_page') ?? url.searchParams.get('limit')) || 5,
  )
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
  const filtered = filterProductsBySearch(items, requestUrl)
  const total = filtered.length
  const last_page = Math.max(1, Math.ceil(total / perPage))
  const current_page = Math.min(page, last_page)
  const start = (current_page - 1) * perPage

  return {
    data: filtered.slice(start, start + perPage),
    meta: {
      current_page,
      from: total === 0 ? 0 : start + 1,
      last_page,
      per_page: perPage,
      to: total === 0 ? 0 : Math.min(start + perPage, total),
      total,
    },
  }
}

function addProductsServicesMocks(
  page: import('@playwright/test').Page,
  getList: () => typeof MOCK_LIST = () => MOCK_LIST,
  onCreate?: (payload: Record<string, unknown>) => void,
) {
  page.route((url) => url.pathname.endsWith('/member/products-and-services'), (route) => {
    if (route.request().method() === 'GET') {
      const paginated = paginateProductsList(getList(), route.request().url())
      return route.fulfill({
        status: 200,
        body: JSON.stringify(paginated),
      })
    }
    if (route.request().method() === 'POST') {
      if (onCreate) {
        const payload = (route.request().postDataJSON?.() ?? {}) as Record<string, unknown>
        onCreate(payload)
      }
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
      const item = getList().find((entry) => entry.id === id) ?? mockItem(id)
      return route.fulfill({
        status: 200,
        body: JSON.stringify({ data: item }),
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

async function goToPaginationPage(
  page: import('@playwright/test').Page,
  pageNumber: number,
) {
  await page.getByRole('button', { name: String(pageNumber), exact: true }).click()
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
    const searchInput = page.getByPlaceholder('Enter name')
    await searchInput.fill('Smart')
    await expect(page.getByText('1 of 1 pages (1 items)')).toBeVisible({ timeout: 5_000 })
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

  test('desktop pagination changes the visible grid rows', async ({ authenticatedPage: page }) => {
    const grid = page.getByRole('grid')

    await expect(page.getByText('1 of 2 pages (7 items)')).toBeVisible()
    await expect(grid.getByText('Thermostat Wiring Kit')).not.toBeVisible()

    await goToPaginationPage(page, 2)

    await expect(page.getByText('2 of 2 pages (7 items)')).toBeVisible()
    await expect(grid.getByText('Thermostat Wiring Kit')).toBeVisible()
    await expect(grid.getByText('Emergency Callout')).toBeVisible()
    await expect(grid.getByText('AC Maintenance Visit')).not.toBeVisible()
  })

  test('search resets pagination back to the first page', async ({ authenticatedPage: page }) => {
    await goToPaginationPage(page, 2)
    await expect(page.getByText('2 of 2 pages (7 items)')).toBeVisible()

    const grid = page.getByRole('grid')
    const searchInput = page.getByPlaceholder('Enter name')
    await searchInput.fill('Smart')

    await expect(page.getByText('1 of 1 pages (1 items)')).toBeVisible({ timeout: 5_000 })
    await expect(grid.getByText('Smart Thermostat')).toBeVisible()
    await expect(grid.getByText('Thermostat Wiring Kit')).not.toBeVisible()
  })

  test('mobile pagination changes the visible card list', async ({ authenticatedPage: page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(PRODUCTS_SERVICES_URL)
    const mobileList = page.locator('.sm\\:hidden')

    await expect(page.getByText('1 of 2 pages (7 items)')).toBeVisible()
    await expect(mobileList.getByText('Thermostat Wiring Kit')).not.toBeVisible()

    await goToPaginationPage(page, 2)

    await expect(page.getByText('2 of 2 pages (7 items)')).toBeVisible()
    await expect(mobileList.getByText('Thermostat Wiring Kit')).toBeVisible()
    await expect(mobileList.getByText('Emergency Callout')).toBeVisible()
    await expect(mobileList.getByText('AC Maintenance Visit')).not.toBeVisible()
  })
})

test.describe('Products & Services – Add modal validations', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    addProductsServicesMocks(page)
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()
  })

  test('item type popup stays anchored at 540px after layout shift', async ({
    authenticatedPage: page,
  }) => {
    await page.setViewportSize({ width: 540, height: 900 })
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()

    const input = page.locator('#ps-item-type')
    await input.waitFor({ state: 'visible', timeout: 5_000 })
    await page.evaluate((id) => {
      const el = document.getElementById(id)
      const inst = (el as any)?.ej2_instances?.[0]
      if (!inst || typeof inst.showPopup !== 'function') {
        throw new Error(`No Syncfusion DDL instance on #${id}`)
      }
      inst.showPopup()
    }, 'ps-item-type')

    const popup = page.locator('.e-popup.e-ddl')
    await popup.waitFor({ state: 'visible', timeout: 5_000 })

    await page.setViewportSize({ width: 540, height: 760 })
    await page.waitForTimeout(250)

    const inputBox = await input.boundingBox()
    const popupBox = await popup.boundingBox()

    expect(inputBox).not.toBeNull()
    expect(popupBox).not.toBeNull()

    if (!inputBox || !popupBox) return

    expect(Math.abs(popupBox.x - inputBox.x)).toBeLessThanOrEqual(12)
    expect(Math.abs(popupBox.y - (inputBox.y + inputBox.height))).toBeLessThanOrEqual(2)
    expect(popupBox.x + popupBox.width).toBeLessThanOrEqual(540 - 8)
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
    const descInput = dialog.getByPlaceholder('Enter description')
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

  test('changing cost keeps markup percent and recalculates unit price', async ({
    authenticatedPage: page,
  }) => {
    const dialog = page.getByRole('dialog')
    const costInput = dialog.locator('#ps-cost')
    const markupInput = dialog.locator('#ps-markup')
    const unitPriceInput = dialog.locator('#ps-unit-price')

    await costInput.fill('100')
    await markupInput.fill('20')
    await expect(unitPriceInput).toHaveValue('120', { timeout: 5_000 })

    await costInput.fill('200')
    await expect(markupInput).toHaveValue('20', { timeout: 5_000 })
    await expect(unitPriceInput).toHaveValue('240', { timeout: 5_000 })
  })

  test('changing unit price updates markup while keeping cost unchanged', async ({
    authenticatedPage: page,
  }) => {
    const dialog = page.getByRole('dialog')
    const costInput = dialog.locator('#ps-cost')
    const markupInput = dialog.locator('#ps-markup')
    const unitPriceInput = dialog.locator('#ps-unit-price')

    await costInput.fill('100')
    await unitPriceInput.fill('150')

    await expect(costInput).toHaveValue('100', { timeout: 5_000 })
    await expect(markupInput).toHaveValue('50', { timeout: 5_000 })
  })

  test('submitting unit-price-only preserves zero cost and markup', async ({
    authenticatedPage: page,
  }) => {
    let createPayload: Record<string, unknown> | null = null
    addProductsServicesMocks(page, () => MOCK_LIST, (payload) => {
      createPayload = payload
    })
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()

    const dialog = page.getByRole('dialog')
    await selectDropdownOption(page, 'ps-item-type', 'Product')
    await dialog.locator('#ps-name').fill('Unit price only')
    await dialog.locator('#ps-unit-price').fill('123.45')
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Add Service / Product')).not.toBeVisible({ timeout: 10_000 })

    expect(createPayload).not.toBeNull()
    expect(createPayload?.cost).toBe(0)
    expect(createPayload?.markup).toBe(0)
    expect(createPayload?.unit_price).toBe(123.45)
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
    const grid = page.getByRole('grid')

    await page.route((url) => url.pathname.endsWith('/member/products-and-services'), async (route) => {
      if (route.request().method() === 'GET') {
        const remaining = MOCK_LIST.filter((i) => !deletedIds.includes(i.id))
        return route.fulfill({
          status: 200,
          body: JSON.stringify(paginateProductsList(remaining, route.request().url())),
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

    await goToPaginationPage(page, 2)
    await expect(page.getByText('2 of 2 pages (7 items)')).toBeVisible()
    await expect(grid.getByText('Thermostat Wiring Kit')).toBeVisible({ timeout: 10_000 })

    await page.getByRole('button', { name: /More/i }).first().click({ timeout: 10_000 })
    await page.getByRole('button', { name: /Delete/i }).click()
    await expect(page.getByText('Are you sure you want to delete this item?')).toBeVisible({ timeout: 5_000 })
    await page.getByRole('button', { name: /Yes/i }).click()
    await expect(page.getByText('2 of 2 pages (6 items)')).toBeVisible({ timeout: 10_000 })
    await expect(grid.getByText('Thermostat Wiring Kit')).not.toBeVisible({ timeout: 10_000 })
    await expect(grid.getByText('Emergency Callout')).toBeVisible({ timeout: 10_000 })
  })

  test('create from the second page returns the list to the first page', async ({
    authenticatedPage: page,
  }) => {
    const grid = page.getByRole('grid')

    await goToPaginationPage(page, 2)
    await expect(page.getByText('2 of 2 pages (7 items)')).toBeVisible()

    await page.getByRole('button', { name: /Add new/i }).click()
    const dialog = page.getByRole('dialog')
    await selectDropdownOption(page, 'ps-item-type', 'Product')
    await dialog.locator('#ps-name').fill('Paged Product')
    await page.getByRole('button', { name: /Create/i }).click()

    await expect(page.getByText('Add Service / Product')).not.toBeVisible({ timeout: 10_000 })
    await expect(page.getByText('1 of 2 pages (7 items)')).toBeVisible({ timeout: 10_000 })
    await expect(grid.getByText('AC Maintenance Visit')).toBeVisible({ timeout: 10_000 })
    await expect(grid.getByText('Thermostat Wiring Kit')).not.toBeVisible()
  })
})
