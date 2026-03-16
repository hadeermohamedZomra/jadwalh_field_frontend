import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

const PRODUCTS_SERVICES_URL = '/settings/products-services'

test.describe('Products & Services – List and navigation', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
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
    await expect(page.getByText('AC Maintenance Visit')).toBeVisible()
    const searchInput = page.getByPlaceholder('Enter name')
    await searchInput.fill('Duct')
    await expect(page.getByText('Duct Cleaning')).toBeVisible()
    await expect(page.getByText('AC Maintenance Visit')).not.toBeVisible()
  })

  test('grid shows name, description, type and actions', async ({ authenticatedPage: page }) => {
    await expect(page.getByText('AC Maintenance Visit')).toBeVisible()
    await expect(page.getByText('Product')).toBeVisible()
    await expect(page.getByText('Service')).toBeVisible()
    await expect(page.getByRole('button', { name: /More/i }).first()).toBeVisible()
  })

  test('pagination is present when multiple pages', async ({ authenticatedPage: page }) => {
    const pager = page.locator('.e-gridpager, .e-pager')
    await expect(pager.first()).toBeVisible()
  })

  test('Costs section has toggle and description', async ({ authenticatedPage: page }) => {
    await expect(page.getByText('Products & Services costs')).toBeVisible()
    await expect(
      page.getByText(/Add costs to your product and services on quotes and jobs/)
    ).toBeVisible()
    const toggle = page.locator('#ps-online-booking').first().or(page.locator('[id*="switch"]').first())
    const costsSection = page.getByText('Products & Services costs').locator('..')
    await expect(costsSection).toBeVisible()
  })
})

test.describe('Products & Services – Add modal validation and fields', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()
  })

  test('item type is required', async ({ authenticatedPage: page }) => {
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Item type is required')).toBeVisible()
  })

  test('name is required', async ({ authenticatedPage: page }) => {
    await page.getByPlaceholder('Enter name').fill('')
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Name is required')).toBeVisible()
  })

  test('can fill item type, name and submit to create', async ({ authenticatedPage: page }) => {
    await page.locator('#ps-item-type').click()
    await page.getByText('Product', { exact: true }).first().click()
    await page.getByPlaceholder('Enter name').fill('E2E Test Product')
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Add Service / Product')).not.toBeVisible()
    await expect(page.getByText('E2E Test Product')).toBeVisible()
  })

  test('description is optional and limited to 50 chars', async ({ authenticatedPage: page }) => {
    await page.locator('#ps-item-type').click()
    await page.getByText('Service', { exact: true }).first().click()
    await page.getByPlaceholder('Enter name').fill('E2E Service')
    await page.getByPlaceholder('Enter description').fill('A'.repeat(50))
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(page.getByText('Add Service / Product')).not.toBeVisible()
  })
})

test.describe('Products & Services – Add modal numeric and defaults', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()
  })

  test('cost and unit price default to 0.00, markup to 0', async ({ authenticatedPage: page }) => {
    const costInput = page.locator('#ps-cost').locator('input').first()
    const unitPriceInput = page.locator('#ps-unit-price').locator('input').first()
    const markupInput = page.locator('#ps-markup').locator('input').first()
    await expect(costInput).toHaveValue('0.00')
    await expect(markupInput).toHaveValue('0')
    await expect(unitPriceInput).toHaveValue('0.00')
  })

  test('unit price updates when cost and markup change', async ({ authenticatedPage: page }) => {
    const costInput = page.locator('#ps-cost').locator('input').first()
    const markupInput = page.locator('#ps-markup').locator('input').first()
    const unitPriceInput = page.locator('#ps-unit-price').locator('input').first()
    await costInput.fill('100')
    await markupInput.fill('20')
    await expect(unitPriceInput).toHaveValue('120')
  })
})

test.describe('Products & Services – Add modal online booking', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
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
    const onlineToggle = page.locator('#ps-online-booking').first()
    await onlineToggle.click()
    await expect(page.getByText('Book a service as')).toBeVisible()
    await expect(page.getByText('Service duration')).toBeVisible()
    await expect(page.getByText('Allow the customer to select the quantity')).toBeVisible()
    await expect(
      page.getByText(/These settings are only available for online booking/)
    ).toBeVisible()
  })
})

test.describe('Products & Services – Add modal quantity validation', () => {
  test.beforeEach(async ({ authenticatedPage: page }) => {
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /Add new/i }).click()
    await expect(page.getByText('Add Service / Product')).toBeVisible()
    await page.locator('#ps-online-booking').first().click()
    await page.getByText('Allow the customer to select the quantity').click()
  })

  test('max quantity must be greater than min on submit', async ({ authenticatedPage: page }) => {
    await page.locator('#ps-item-type').click()
    await page.getByText('Service', { exact: true }).first().click()
    await page.getByPlaceholder('Enter name').fill('Qty Service')
    const minQty = page.locator('#ps-min-qty').locator('input').first()
    const maxQty = page.locator('#ps-max-qty').locator('input').first()
    await minQty.fill('5')
    await maxQty.fill('3')
    await page.getByRole('button', { name: /Create/i }).click()
    await expect(
      page.getByText('Maximum quantity must be greater than minimum quantity')
    ).toBeVisible()
  })
})

test.describe('Products & Services – Edit and Delete', () => {
  test('edit opens modal with Update button and pre-filled data', async ({
    authenticatedPage: page,
  }) => {
    await page.goto(PRODUCTS_SERVICES_URL)
    await page.getByRole('button', { name: /More/i }).first().click()
    await page.getByRole('button', { name: /Edit/i }).click()
    await expect(page.getByText('Edit Service / Product')).toBeVisible()
    await expect(page.getByRole('button', { name: /Update/i })).toBeVisible()
    await expect(page.getByPlaceholder('Enter name')).toHaveValue('AC Maintenance Visit')
  })

  test('delete shows confirmation and removes item on confirm', async ({
    authenticatedPage: page,
  }) => {
    await page.goto(PRODUCTS_SERVICES_URL)
    const nameToDelete = 'HEPA Filter'
    await expect(page.getByText(nameToDelete)).toBeVisible()
    await page.getByRole('button', { name: /More/i }).nth(2).click()
    await page.getByRole('button', { name: /Delete/i }).click()
    await expect(page.getByText('Are you sure you want to delete this item?')).toBeVisible()
    await page.getByRole('button', { name: /Yes|نعم|Confirm/i }).click()
    await expect(page.getByText(nameToDelete)).not.toBeVisible()
  })
})
