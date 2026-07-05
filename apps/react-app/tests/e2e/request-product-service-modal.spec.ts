import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

/** Set item-type DDL value inside nested Add Product modal (Syncfusion instance on wrapper, not only #ps-item-type). */
async function selectItemTypeInNestedProductModal(
  page: import('@playwright/test').Page,
  optionText: 'Product' | 'Service',
) {
  const value = optionText === 'Service' ? 'service' : 'product'
  await page.evaluate((v) => {
    const root = document.querySelector('.e-dialog.add-product-service-settings-modal')
    const input = root?.querySelector('#ps-item-type')
    let el: Element | null = input
    while (el) {
      const instances = (el as unknown as { ej2_instances?: unknown[] }).ej2_instances
      if (instances?.[0]) break
      el = el.parentElement
    }
    const inst = (el as unknown as { ej2_instances?: Array<Record<string, unknown>> })?.ej2_instances?.[0] as
      | {
          value?: string
          index?: number
          dataSource?: Array<{ value?: string }>
          dataBind?: () => void
          change?: (args: { value?: string }) => void
        }
      | undefined
    if (!inst) throw new Error('Item type DropDownList instance not found')
    const ds = Array.isArray(inst.dataSource) ? inst.dataSource : []
    const idx = ds.findIndex((row) => String(row?.value ?? '').toLowerCase() === v)
    inst.index = idx >= 0 ? idx : v === 'service' ? 1 : 0
    inst.value = v
    inst.dataBind?.()
    inst.change?.({ value: v })
  }, value)
}

function addRequestFormMocks(
  page: import('@playwright/test').Page,
  onCatalogCreate?: (payload: Record<string, unknown>) => void,
) {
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
            'settings.show',
            'products-and-services.index',
            'products-and-services.store',
          ],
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

  page.route(
    (url) => url.pathname.endsWith('/member/settings/products-and-services'),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({ data: { show_costs: true } }),
      })
    },
  )

  page.route((url) => url.pathname.endsWith('/member/products-and-services/list'), (route) => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        data: [
          {
            id: 1,
            item_type: 1,
            item_type_value: 'Product',
            name: 'Catalog Seed Product',
            description: 'seed',
            cost: 10,
            markup: 20,
            unit_price: 12,
            is_exempt_from_tax: false,
            is_online_booking_enabled: false,
            booking_type: 1,
            service_duration: 60,
            allow_quantity_selection: false,
            min_quantity: 1,
            max_quantity: 1,
            image_url: null,
          },
        ],
      }),
    })
  })

  page.route((url) => url.pathname.endsWith('/member/products-and-services'), (route) => {
    if (route.request().method() === 'POST') {
      const payload = (route.request().postDataJSON?.() ?? {}) as Record<string, unknown>
      onCatalogCreate?.(payload)
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: {
            id: 222,
            item_type: 1,
            name: 'Created from nested modal',
            description: '',
            cost: Number(payload.cost) || 0,
            markup: Number(payload.markup) || 0,
            unit_price: Number(payload.unit_price) || 0,
          },
        }),
      })
    }
    return route.continue()
  })
}

test.describe('Request product/service modal regression', () => {
  test('nested product modal dropdown stays above the dialog and remains clickable', async ({
    authenticatedPage: page,
  }) => {
    addRequestFormMocks(page)
    await page.goto('/requests/new')

    await page.getByRole('button', { name: /add new service/i }).click()

    const outerDialog = page.locator('.e-dialog.add-service-product-modal')
    const innerDialog = page.locator('.e-dialog.add-product-service-settings-modal')
    await expect(outerDialog).toBeVisible({ timeout: 10_000 })

    const nameInput = page.locator('#add-service-name')
    await nameInput.click()
    await nameInput.press('ControlOrMeta+A')
    await nameInput.press('Backspace')
    await nameInput.type('LayeredCatalogItem')

    const comboPopup = page.locator('.e-popup.e-ddl.add-service-catalog-combo')
    await expect(comboPopup.getByText('Create new product')).toBeVisible({ timeout: 10_000 })
    await comboPopup.getByText('Create new product').click()

    await expect(outerDialog).toBeHidden({ timeout: 5_000 })
    await expect(comboPopup).toBeHidden({ timeout: 5_000 })
    await expect(innerDialog).toBeVisible({ timeout: 10_000 })

    const itemTypeInput = innerDialog.locator('#ps-item-type')
    const itemTypeControl = innerDialog.locator(
      '.syncfusion-select-wrapper:has(#ps-item-type) .e-input-group',
    )
    await itemTypeControl.click()

    const itemTypePopup = page.locator('#ps-item-type_popup.e-popup.e-ddl.e-popup-open')
    await expect(itemTypePopup).toBeVisible({ timeout: 10_000 })

    const layers = await page.evaluate(() => {
      const dialog = document.querySelector('.e-dialog.add-product-service-settings-modal')
      const popup = Array.from(document.querySelectorAll('.e-popup.e-ddl.e-popup-open'))
        .find((node) => node.textContent?.includes('Product'))
      const toZIndex = (node: Element | undefined | null) => {
        if (!node) return 0
        const value = window.getComputedStyle(node).zIndex
        const parsed = Number.parseInt(value, 10)
        return Number.isFinite(parsed) ? parsed : 0
      }
      return {
        dialog: toZIndex(dialog),
        popup: toZIndex(popup),
      }
    })

    expect(layers.popup).toBeGreaterThan(layers.dialog)

    await itemTypePopup.locator('.e-list-item').filter({ hasText: /^Product$/ }).click()
    await expect(itemTypePopup).toBeHidden({ timeout: 5_000 })
    await expect(itemTypeControl).toContainText(/Product/i)
  })

  test('catalog popup stays anchored on 540px width', async ({
    authenticatedPage: page,
  }) => {
    await page.setViewportSize({ width: 540, height: 900 })
    addRequestFormMocks(page)
    await page.goto('/jobs/new')

    await page.getByRole('button', { name: /add new service/i }).click()

    const nameInput = page.locator('#add-service-name')
    await expect(nameInput).toBeVisible({ timeout: 10_000 })
    await nameInput.click({ position: { x: 24, y: 18 } })

    const comboPopup = page.locator('.e-popup.e-ddl.add-service-catalog-combo')
    await expect(comboPopup).toBeVisible({ timeout: 10_000 })

    const inputBox = await nameInput.boundingBox()
    const popupBox = await comboPopup.boundingBox()

    expect(inputBox).not.toBeNull()
    expect(popupBox).not.toBeNull()

    if (!inputBox || !popupBox) return

    expect(Math.abs(popupBox.x - inputBox.x)).toBeLessThanOrEqual(12)
    expect(Math.abs(popupBox.y - (inputBox.y + inputBox.height))).toBeLessThanOrEqual(4)
    expect(popupBox.x + popupBox.width).toBeLessThanOrEqual(540 - 8)
  })

  test('catalog popup repositions after viewport layout shift at 540px', async ({
    authenticatedPage: page,
  }) => {
    await page.setViewportSize({ width: 540, height: 900 })
    addRequestFormMocks(page)
    await page.goto('/jobs/new')

    await page.getByRole('button', { name: /add new service/i }).click()

    const nameInput = page.locator('#add-service-name')
    await expect(nameInput).toBeVisible({ timeout: 10_000 })
    await nameInput.click({ position: { x: 24, y: 18 } })

    const comboPopup = page.locator('.e-popup.e-ddl.add-service-catalog-combo')
    await expect(comboPopup).toBeVisible({ timeout: 10_000 })

    await page.setViewportSize({ width: 540, height: 760 })
    await page.waitForTimeout(250)

    const inputBox = await nameInput.boundingBox()
    const popupBox = await comboPopup.boundingBox()

    expect(inputBox).not.toBeNull()
    expect(popupBox).not.toBeNull()

    if (!inputBox || !popupBox) return

    expect(Math.abs(popupBox.x - inputBox.x)).toBeLessThanOrEqual(12)
    expect(Math.abs(popupBox.y - (inputBox.y + inputBox.height))).toBeLessThanOrEqual(4)
    expect(popupBox.x + popupBox.width).toBeLessThanOrEqual(540 - 8)
  })

  test('name field body click still opens combo after nested create modal closes', async ({
    authenticatedPage: page,
  }) => {
    addRequestFormMocks(page)
    await page.goto('/requests/new')

    await page.getByRole('button', { name: /add new service/i }).click()

    const outerDialog = page.locator('.e-dialog.add-service-product-modal')
    const innerDialog = page.locator('.e-dialog.add-product-service-settings-modal')
    await expect(outerDialog).toBeVisible({ timeout: 10_000 })

    const nameInput = page.locator('#add-service-name')
    await nameInput.click()
    await nameInput.press('ControlOrMeta+A')
    await nameInput.press('Backspace')
    await nameInput.type('NeverInCatalog')

    const comboPopup = page.locator('.e-popup.e-ddl.add-service-catalog-combo')
    await expect(comboPopup.getByText('Create new product')).toBeVisible({ timeout: 10_000 })
    await comboPopup.getByText('Create new product').click()

    /**
     * Outer modal MUST close before the inner modal opens. Previously both
     * state changes happened in the same React batch, leaving leftover
     * overlay/scroll-lock state that broke the catalog ComboBox click-to-open
     * wiring on the next reopen.
     */
    await expect(outerDialog).toBeHidden({ timeout: 5_000 })
    await expect(innerDialog).toBeVisible({ timeout: 10_000 })

    await innerDialog.getByRole('button', { name: /^cancel$/i }).click()
    await expect(innerDialog).toBeHidden({ timeout: 10_000 })

    await page.getByRole('button', { name: /add new service/i }).click()
    await expect(outerDialog).toBeVisible({ timeout: 10_000 })

    const reopenedNameInput = page.locator('#add-service-name')
    await reopenedNameInput.click({ position: { x: 16, y: 16 } })
    await expect(page.locator('.e-popup.e-ddl.add-service-catalog-combo')).toBeVisible({
      timeout: 10_000,
    })
  })

  test('name field body click still opens combo after nested create modal saves', async ({
    authenticatedPage: page,
  }) => {
    addRequestFormMocks(page)
    await page.goto('/requests/new')

    await page.getByRole('button', { name: /add new service/i }).click()

    const outerDialog = page.locator('.e-dialog.add-service-product-modal')
    const innerDialog = page.locator('.e-dialog.add-product-service-settings-modal')
    await expect(outerDialog).toBeVisible({ timeout: 10_000 })

    const nameInput = page.locator('#add-service-name')
    await nameInput.click()
    await nameInput.press('ControlOrMeta+A')
    await nameInput.press('Backspace')
    await nameInput.type('NeverInCatalog')

    const comboPopup = page.locator('.e-popup.e-ddl.add-service-catalog-combo')
    await expect(comboPopup.getByText('Create new product')).toBeVisible({ timeout: 10_000 })
    await comboPopup.getByText('Create new product').click()

    await expect(outerDialog).toBeHidden({ timeout: 5_000 })
    await expect(innerDialog).toBeVisible({ timeout: 10_000 })

    await selectItemTypeInNestedProductModal(page, 'Product')

    // Save inner modal — POST is mocked in addRequestFormMocks
    await innerDialog.getByRole('button', { name: /^create$/i }).click()
    await expect(innerDialog).toBeHidden({ timeout: 10_000 })

    await page.getByRole('button', { name: /add new service/i }).click()
    await expect(outerDialog).toBeVisible({ timeout: 10_000 })

    const reopenedNameInput = page.locator('#add-service-name')
    await reopenedNameInput.click({ position: { x: 16, y: 16 } })
    await expect(page.locator('.e-popup.e-ddl.add-service-catalog-combo')).toBeVisible({
      timeout: 10_000,
    })
  })

  test('nested create preserves unit-price-only payload', async ({
    authenticatedPage: page,
  }) => {
    let nestedCreatePayload: Record<string, unknown> | null = null
    addRequestFormMocks(page, (payload) => {
      nestedCreatePayload = payload
    })
    await page.goto('/requests/new')

    await page.getByRole('button', { name: /add new service/i }).click()
    const outerDialog = page.locator('.e-dialog.add-service-product-modal')
    const innerDialog = page.locator('.e-dialog.add-product-service-settings-modal')
    await expect(outerDialog).toBeVisible({ timeout: 10_000 })

    const nameInput = page.locator('#add-service-name')
    await nameInput.click()
    await nameInput.press('ControlOrMeta+A')
    await nameInput.press('Backspace')
    await nameInput.type('PriceOnlyCatalogItem')

    const comboPopup = page.locator('.e-popup.e-ddl.add-service-catalog-combo')
    await expect(comboPopup.getByText('Create new product')).toBeVisible({ timeout: 10_000 })
    await comboPopup.getByText('Create new product').click()
    await expect(innerDialog).toBeVisible({ timeout: 10_000 })

    await selectItemTypeInNestedProductModal(page, 'Product')
    await innerDialog.locator('#ps-name').fill('PriceOnlyCatalogItem')
    await innerDialog.locator('#ps-unit-price').fill('88')
    await innerDialog.getByRole('button', { name: /^create$/i }).click()
    await expect(innerDialog).toBeHidden({ timeout: 10_000 })

    expect(nestedCreatePayload).not.toBeNull()
    expect(nestedCreatePayload?.cost).toBe(0)
    expect(nestedCreatePayload?.markup).toBe(0)
    expect(nestedCreatePayload?.unit_price).toBe(88)
  })
})
