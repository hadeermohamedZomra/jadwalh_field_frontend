import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { productService } from "@/app/services/product-public-service";
import { useGetProfileData } from "@/app/services/public-profile-service";
import { formatCurrency } from "@/app/utils/format-currency";
import { formatAmountWithProfileCurrency } from "@/app/utils/profile-currency";
import type { ProductServiceItemMapped } from "@/app/services/product-public-service";
import type { HydratedBuilderQuestion } from "@/app/modules/form-builder-shared/form-builder-hydrate";
import type {
  PublicProductSelection,
} from "./public-form-values";

interface ProductQuestionSettings {
  show_prices: boolean;
  show_free: boolean;
}

export interface PublicProductsFieldProps {
  question: HydratedBuilderQuestion;
  value: PublicProductSelection[];
  onChange: (value: PublicProductSelection[]) => void;
}

function extractProductId(product: unknown): number | null {
  const record =
    product && typeof product === "object"
      ? (product as Record<string, unknown>)
      : {};
  const candidate =
    record.product_id ??
    record.product_and_service_id ??
    record.productId ??
    record.id;
  const numericId = Number(candidate);
  return Number.isFinite(numericId) && numericId > 0 ? numericId : null;
}

function normalizeSettings(settings: unknown): ProductQuestionSettings {
  const record =
    settings && typeof settings === "object" && !Array.isArray(settings)
      ? (settings as Record<string, unknown>)
      : {};
  return {
    show_prices: record.show_prices !== false,
    show_free:
      record.show_free !== false && record.show_leo_as_free !== 0 && record.show_leo_as_free !== false,
  };
}

function clampQuantity(value: number, min: number, max: number): number {
  return Math.min(Math.max(Math.round(value), min), max);
}

function resolvedUnitPrice(
  resolved?: ProductServiceItemMapped | null,
  product?: unknown,
): number {
  const record =
    product && typeof product === "object"
      ? (product as Record<string, unknown>)
      : {};
  return (
    Number(resolved?.unit_price ?? record.unit_price ?? 0) || 0
  );
}

function quantityConfig(resolved?: ProductServiceItemMapped | null): {
  allowsQuantitySelection: boolean;
  min: number;
  max: number;
} {
  const allowsQuantitySelection = resolved?.allow_quantity_selection === true;
  const min = allowsQuantitySelection
    ? Math.max(1, Math.round(Number(resolved?.min_quantity) || 1))
    : 1;
  const max = allowsQuantitySelection
    ? Math.max(min, Math.round(Number(resolved?.max_quantity) || min))
    : min;
  return { allowsQuantitySelection, min, max };
}

function productDisplayName(
  intl: ReturnType<typeof useIntl>,
  resolved?: ProductServiceItemMapped | null,
  fallback?: { title?: string; name?: string; product_name?: string },
): string {
  const name = String(
    resolved?.name ||
      fallback?.title ||
      fallback?.name ||
      fallback?.product_name ||
      "",
  ).trim();
  return (
    name ||
    intl.formatMessage({
      id: "settings.requestsBookings.productsServices.unnamed",
    })
  );
}

function productDisplayDescription(
  resolved?: ProductServiceItemMapped | null,
  fallback?: { description?: string },
): string {
  return String(resolved?.description ?? fallback?.description ?? "").trim();
}

export function PublicProductsField({
  question,
  value,
  onChange,
}: PublicProductsFieldProps) {
  const intl = useIntl();
  const settings = normalizeSettings(question.settings);
  const { data: profileData } = useGetProfileData();

  const productIds = useMemo(() => {
    const ids: number[] = [];
    for (const product of question.products) {
      const productId = extractProductId(product);
      if (productId != null) ids.push(productId);
    }
    return ids;
  }, [question.products]);

  const { data: resolvedCatalogProducts = [] } = useQuery({
    queryKey: ["public", "product-resolve", productIds],
    enabled: productIds.length > 0,
    queryFn: async () => {
      const items = await Promise.all(
        productIds.map((productId) =>
          productService.getProductService(productId).catch(() => null),
        ),
      );
      return items.filter(Boolean) as ProductServiceItemMapped[];
    },
  });

  const resolvedById = useMemo(() => {
    const map = new Map<number, ProductServiceItemMapped>();
    for (const item of resolvedCatalogProducts) map.set(item.id, item);
    return map;
  }, [resolvedCatalogProducts]);

  const selectedById = useMemo(() => {
    const map = new Map<number, number>();
    for (const selection of value) map.set(selection.productId, selection.qty);
    return map;
  }, [value]);

  const setSelection = (productId: number, qty: number) => {
    onChange([
      ...value.filter((selection) => selection.productId !== productId),
      { productId, qty },
    ]);
  };

  const toggleProduct = (
    productId: number,
    checked: boolean,
    defaultQty: number,
  ) => {
    if (checked) {
      setSelection(productId, defaultQty);
    } else {
      onChange(value.filter((selection) => selection.productId !== productId));
    }
  };

  const liveTotal = value.reduce((sum, selection) => {
    const resolved = resolvedById.get(selection.productId);
    const product = question.products.find(
      (item) => extractProductId(item) === selection.productId,
    );
    return sum + resolvedUnitPrice(resolved, product) * selection.qty;
  }, 0);

  const totalLabel = settings.show_prices
    ? formatAmountWithProfileCurrency(liveTotal, intl, profileData?.currency)
    : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px]">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3">
          {question.products.map((product) => {
            const productId = extractProductId(product);
            if (productId == null) return null;
            const resolved = resolvedById.get(productId);
            const { allowsQuantitySelection, min, max } = quantityConfig(resolved);
            const qty = selectedById.get(productId) ?? min;
            const selected = selectedById.has(productId);
            const unitPrice = resolvedUnitPrice(resolved, product);
            const unitPriceLabel =
              unitPrice === 0 && settings.show_free
                ? intl.formatMessage({
                    id: "settings.requestsBookings.productsServices.free",
                  })
                : formatCurrency(unitPrice);
            const lineTotalLabel = formatAmountWithProfileCurrency(
              unitPrice * qty,
              intl,
              profileData?.currency,
            );

            return (
              <div
                key={String(productId)}
                className={`rounded-xl border px-3 py-3 transition ${
                  selected
                    ? "border-[#D5DCE5] bg-[#FBFCFD]"
                    : "border-[#E5E7EB] bg-[#F9FAFB] opacity-70"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleProduct(productId, !selected, min)}
                    aria-label={productDisplayName(intl, resolved, {
                      title: String((product as { title?: string }).title ?? ""),
                      name: String((product as { name?: string }).name ?? ""),
                      product_name: String(
                        (product as { product_name?: string }).product_name ?? "",
                      ),
                    })}
                    className="mt-1 h-4 w-4 rounded border-[#4F46E5] accent-[#4F46E5] focus:ring-2 focus:ring-[#C7D2FE] focus:ring-offset-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#111827]">
                          {productDisplayName(intl, resolved, {
                            title: String((product as { title?: string }).title ?? ""),
                            name: String((product as { name?: string }).name ?? ""),
                            product_name: String(
                              (product as { product_name?: string }).product_name ?? "",
                            ),
                          })}
                        </p>
                        {productDisplayDescription(resolved, {
                          description: String(
                            (product as { description?: string }).description ?? "",
                          ),
                        }) ? (
                          <p className="mt-1 text-sm text-[#6B7280]">
                            {productDisplayDescription(resolved, {
                              description: String(
                                (product as { description?: string }).description ?? "",
                              ),
                            })}
                          </p>
                        ) : null}
                      </div>
                      {settings.show_prices ? (
                        <span className="shrink-0 text-sm font-semibold text-[#4F46E5]">
                          {unitPriceLabel}
                        </span>
                      ) : null}
                    </div>

                    {allowsQuantitySelection && selected ? (
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <span className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                          {intl.formatMessage({
                            id: "settings.requestsBookings.productsServices.quantityLabel",
                          })}
                        </span>
                        <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#D5DCE5] bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              setSelection(productId, clampQuantity(qty - 1, min, max))
                            }
                            disabled={qty <= min}
                            aria-label={intl.formatMessage({
                              id: "settings.requestsBookings.productsServices.quantityDecrease",
                            })}
                            className="flex h-8 w-8 items-center justify-center text-sm font-semibold text-[#374151] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            -
                          </button>
                          <span className="flex h-8 min-w-[44px] items-center justify-center border-x border-[#E5E7EB] px-3 text-sm font-semibold text-[#111827]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSelection(productId, clampQuantity(qty + 1, min, max))
                            }
                            disabled={qty >= max}
                            aria-label={intl.formatMessage({
                              id: "settings.requestsBookings.productsServices.quantityIncrease",
                            })}
                            className="flex h-8 w-8 items-center justify-center text-sm font-semibold text-[#374151] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs text-[#6B7280]">
                          {intl.formatMessage(
                            {
                              id: "settings.requestsBookings.productsServices.quantityRange",
                            },
                            { min, max },
                          )}
                        </span>
                      </div>
                    ) : null}

                    {selected && settings.show_prices ? (
                      <p className="mt-2 text-xs text-[#6B7280]">
                        {`${qty} x ${unitPriceLabel} = ${lineTotalLabel}`}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {question.required && value.length === 0 ? (
          <p className="mt-4 text-sm font-medium text-[#B42318]">
            {intl.formatMessage({
              id: "settings.requestsBookings.productsServices.emptyRequired",
            })}
          </p>
        ) : null}
      </div>

      {settings.show_prices ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          {question.required ? (
            <span className="inline-flex rounded-full bg-[#EEF2FF] px-2.5 py-1 text-xs font-semibold text-[#4F46E5]">
              {intl.formatMessage({
                id: "settings.requestsBookings.fieldRequired",
              })}
            </span>
          ) : null}
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
            {intl.formatMessage({
              id: "settings.requestsBookings.productsServices.totalLabel",
            })}
          </p>
          <p className="mt-2 text-3xl font-semibold text-[#4F46E5]">{totalLabel}</p>
        </div>
      ) : null}
    </div>
  );
}
