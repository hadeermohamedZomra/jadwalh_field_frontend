import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

const SOURCE_ID = 42

function invoiceCreateSimilarMocks(page: import('@playwright/test').Page) {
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
          currency: 'USD',
          features_flags: {
            calendar: true,
            clients: true,
            service_requests: true,
            users: true,
            invoices: true,
          },
          permissions: [
            'clients.service_requests.index',
            'clients.service_requests.show',
            'invoices.index',
            'invoices.store',
            'products-and-services.index',
          ],
        },
      }),
    })
  })

  // Detail view (GET /member/invoices/42/view).
  page.route(
    (url) => url.pathname.endsWith(`/member/invoices/view/${SOURCE_ID}`),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: {
            id: SOURCE_ID,
            invoice_number: '555',
            status_key: 1,
            status_value: 'Draft',
            client_id: 10,
            client: { id: 10, first_name: 'John', last_name: 'Client' },
            sub_total: 800,
            total: 750,
            currency: 'USD',
          },
        }),
      })
    },
  )

  // Show bundle used by the create-similar hydrator (GET /member/invoices/42).
  page.route(
    (url) => url.pathname.endsWith(`/member/invoices/${SOURCE_ID}`),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: {
            id: SOURCE_ID,
            number: '555',
            client_id: 10,
            client: { id: 10, first_name: 'John', last_name: 'Client' },
            title: 'E2E Source Invoice',
            payment_term_id: 2,
            user_id: 7,
            discount_type: 2,
            discount_value: 50,
            show_discount: true,
            show_client_message_block: true,
            client_message: 'Thanks for your business!',
            show_contract_block: true,
            contract_disclaimer: 'Standard terms apply.',
            items: [
              {
                id: 9001,
                title: 'Exterior Painting',
                description: 'Power wash and paint the exterior.',
                quantity: 2,
                unit_price: 300,
                service_date: '2026-08-01',
                visit_id: 55,
                attachments: [
                  {
                    id: 1,
                    url: 'https://example.com/attachment.jpg',
                    name: 'attachment.jpg',
                  },
                ],
              },
              {
                id: 9002,
                title: 'Interior Trim',
                description: '',
                quantity: 1,
                unit_price: 200,
              },
            ],
          },
        }),
      })
    },
  )

  // Suggested next invoice number (native fetch).
  page.route(
    (url) => url.pathname.endsWith('/member/next-number'),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({ data: { next_number: '1001' } }),
      })
    },
  )

  // Work settings: payment terms catalog + default term.
  page.route(
    (url) => url.pathname.endsWith('/member/settings/work'),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: {
            invoices: {
              payment_terms: [
                { id: 1, name: 'Upon receipt', number_of_days: 0, is_system: 1 },
                { id: 2, name: 'Net 30', number_of_days: 30, is_system: 0 },
              ],
              default_residential_term_id: 1,
            },
          },
        }),
      })
    },
  )

  // Tax catalog (empty list is valid).
  page.route(
    (url) => url.pathname.endsWith('/member/settings/taxes'),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({ data: { list: [] } }),
      })
    },
  )

  page.route(
    (url) => url.pathname.endsWith('/member/clients/list'),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          clients: [{ id: 11, first_name: 'Jane', last_name: 'Client' }],
        }),
      })
    },
  )

  page.route(
    (url) => url.pathname.endsWith('/member/users/list'),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: [{ id: 7, name: 'Alice Seller', email: 'alice@example.com' }],
        }),
      })
    },
  )

  page.route(
    (url) => url.pathname.endsWith('/member/products-and-services/list'),
    (route) => {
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
    },
  )

  page.route(
    (url) => url.pathname.endsWith('/member/settings/products-and-services'),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({ data: { show_costs: true } }),
      })
    },
  )

  page.route(
    (url) => url.pathname.endsWith('/member/custom-fields/module/invoice'),
    (route) => {
      route.fulfill({ status: 200, body: JSON.stringify({ data: [] }) })
    },
  )
}

test.describe('Create similar invoice (allowlist clone)', () => {
  test('clones only products, discount, client message and contract', async ({
    authenticatedPage: page,
  }) => {
    invoiceCreateSimilarMocks(page)
    await page.goto(`/invoices/${SOURCE_ID}`)

    // Details page loaded; open the More menu.
    const moreButton = page.getByRole('button', { name: 'More', exact: true })
    await expect(moreButton).toBeVisible({ timeout: 15_000 })
    await moreButton.click()
    await page.getByRole('button', { name: 'Create Similar Invoice' }).click()

    // Navigating to Add Invoice with the source query param.
    await expect(page).toHaveURL(/\/invoices\/new\?source_invoice_id=42/)

    // Allowlist: product lines are cloned (qty + price preserved).
    await expect(page.getByText('Exterior Painting')).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.getByText('Interior Trim')).toBeVisible()
    await expect(
      page.locator('.rounded-lg.border').filter({ hasText: 'Exterior Painting' }),
    ).toContainText('2')
    await expect(
      page.locator('.rounded-lg.border').filter({ hasText: 'Exterior Painting' }),
    ).toContainText('×')

    // Allowlist: discount type + amount are cloned.
    await expect(page.locator('#invoice-discount')).toHaveValue('50')

    // Allowlist: client message and contract (with their toggles) are cloned.
    await expect(page.locator('#invoice-client-message')).toHaveValue(
      'Thanks for your business!',
    )
    await expect(page.locator('#invoice-contract')).toHaveValue(
      'Standard terms apply.',
    )

    // Everything else resets to new-invoice defaults.
    await expect(page.locator('#invoice-client')).toHaveText('Select a client')
    await expect(page.getByText('John Client')).toHaveCount(0)
    await expect(page.locator('#invoice-subject')).toHaveValue('')
    await expect(page.locator('#invoice-number')).toHaveValue('1001')
    await expect(page.locator('#invoice-salesperson')).toContainText(
      'Select salesperson',
    )
    await expect(page.locator('#invoice-payment-terms')).toContainText(
      'Upon receipt',
    )
    await expect(page.locator('#invoice-payment-terms')).not.toContainText(
      'Net 30',
    )
  })
})
