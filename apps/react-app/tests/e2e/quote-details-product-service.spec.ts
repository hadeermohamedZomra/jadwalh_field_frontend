import { expect } from '@playwright/test'
import { test } from './fixtures/auth'

const QUOTE_ID = 501;

function quoteDetailsMocks(page: import('@playwright/test').Page) {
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
          features_flags: { clients: true, quotes: true },
          permissions: [
            'quotes.index',
            'quotes.update',
            'clients.service_requests.show',
            'products-and-services.index',
            'products-and-services.store',
          ],
        },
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
    (url) => url.pathname.endsWith(`/member/quotes/view/${QUOTE_ID}`),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: {
            id: QUOTE_ID,
            name: 'E2E Quote',
            quote_number: 'Q-501',
            status_key: 1,
            status_value: 'Draft',
            client_id: 10,
            client: { id: 10, first_name: 'Test', last_name: 'Client' },
            sub_total: 24,
            total: 24,
            discount_value: 0,
            total_tax: 0,
          },
        }),
      })
    },
  )

  page.route(
    (url) =>
      url.pathname.endsWith(`/member/quotes/${QUOTE_ID}`) &&
      !url.pathname.includes('/view/'),
    (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          data: {
            id: QUOTE_ID,
            name: 'E2E Quote',
            quote_number: 'Q-501',
            client_id: 10,
            client: { id: 10, first_name: 'Test', last_name: 'Client' },
            products: [
              {
                id: 9001,
                name: 'Existing Line',
                description: 'Line desc',
                quantity: 2,
                unit_price: 12,
                total: 24,
                is_optional: false,
                is_selected: true,
                sort_order: 0,
              },
            ],
          },
        }),
      })
    },
  )

  let createdLineId = 9100;

  page.route(
    (url) => url.pathname.endsWith('/member/line-items'),
    (route) => {
      const method = route.request().method();
      if (method === 'POST') {
        createdLineId += 1;
        return route.fulfill({
          status: 200,
          body: JSON.stringify({
            data: { id: createdLineId, message: 'Created' },
          }),
        });
      }
      return route.continue();
    },
  );

  page.route(
    (url) => /\/member\/line-items\/\d+$/.test(url.pathname),
    (route) => {
      const method = route.request().method();
      if (method === 'GET') {
        return route.fulfill({
          status: 200,
          body: JSON.stringify({
            data: {
              id: 9001,
              name: 'Existing Line',
              title: 'Existing Line',
              description: 'Line desc',
              quantity: 2,
              unit_price: 12,
              is_optional: false,
              is_selected: true,
            },
          }),
        });
      }
      if (method === 'PUT' || method === 'DELETE') {
        return route.fulfill({
          status: 200,
          body: JSON.stringify({ message: 'OK' }),
        });
      }
      return route.continue();
    },
  );
}

test.describe('Quote details product/service lines', () => {
  test('opens add modal with optional controls and saves a line', async ({
    authenticatedPage: page,
  }) => {
    quoteDetailsMocks(page);
    await page.goto(`/quotes/${QUOTE_ID}`);

    await expect(page.getByText('Existing Line')).toBeVisible({ timeout: 15_000 });

    await page.getByRole('button', { name: /^add$/i }).click();

    const dialog = page.locator('.e-dialog.add-service-product-modal');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(
      dialog.getByText('Mark as optional', { exact: false }),
    ).toBeVisible();

    const nameInput = page.locator('#add-service-name');
    await nameInput.click();
    await nameInput.fill('Catalog Seed Product');

    await dialog.locator('#add-service-qty').fill('1');
    await dialog.getByRole('button', { name: /^save$/i }).click();

    await expect(dialog).toBeHidden({ timeout: 10_000 });
  });

  test('edit menu opens modal with optional controls', async ({
    authenticatedPage: page,
  }) => {
    quoteDetailsMocks(page);
    await page.goto(`/quotes/${QUOTE_ID}`);

    await expect(page.getByText('Existing Line')).toBeVisible({ timeout: 15_000 });

    const lineCard = page
      .locator('.rounded-lg.border')
      .filter({ hasText: 'Existing Line' });
    await lineCard.getByRole('button', { name: 'More options' }).click();
    await page.getByRole('button', { name: /^edit$/i }).last().click();

    const dialog = page.locator('.e-dialog.add-service-product-modal');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(
      dialog.getByText('Selected by default', { exact: false }),
    ).toBeHidden();
    await expect(
      dialog.getByText('Mark as optional', { exact: false }),
    ).toBeVisible();
  });
});
