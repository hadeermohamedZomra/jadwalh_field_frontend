import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { getBrowserTimezone } from "@jadwalh-field/utils";
import {
    DndContext,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    SortableContext,
    arrayMove,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
    FiChevronLeft,
    FiChevronRight,
    FiInfo,
    FiPlus,
    FiTrash2,
    FiX,
} from "react-icons/fi";
import { RxDragHandleDots2 } from "react-icons/rx";
import {
    MultiSelectChipCombobox,
    SyncfusionButton,
    SyncfusionDatePicker,
    SyncfusionInput,
    SyncfusionSelect,
    SyncfusionSwitch,
    type MultiSelectChipComboboxChip,
} from "@jadwalh-field/ui";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import {
    durationToMinutes,
    type ProductServiceItemMapped,
} from "@/modules/settings/components/productsServices/mappers";
import {
    buildServiceDurationSelectOptions,
    serviceDurationLabelAr,
    serviceDurationLabelEn,
} from "@/modules/settings/components/productsServices/serviceDurationOptions";
import { useGetProductServices } from "@/services/product-service";
import { useGetProfileData } from "@/services/client-service";
import { useGetAllTeamMembers } from "@/services/team-service";
import type { ProfileCurrencyValue } from "@/services/types";
import {
    formatAmountWithProfileCurrency,
    resolveProfileCurrencyDisplay,
} from "@/utils/profile-currency";
import { FormBuilderProductPickerModal } from "./FormBuilderProductPickerModal";
import {
    type FormBuilderBookableUser,
    userFromRaw,
} from "./form-builder-action-question-shared";
import { FormQuestionType } from "./form-question-type-enum";

interface ProductQuestionSettings {
    show_prices: boolean;
    show_free: boolean;
}

interface LiveProductSelection {
    selected: boolean;
    quantity: number;
}

interface BookingTimeSlot {
    id: string;
    startHour: number;
    durationMinutes: number;
}

interface AssessmentBookingSettings {
    duration_minutes: number;
    price: number;
    show_free: boolean;
}

export interface FormBuilderActionQuestionEditorProps {
    type: string;
    settings?: unknown;
    products?: ProductServiceItem[];
    bookableUsers?: FormBuilderBookableUser[];
    displayMode: "idle" | "focusIn" | "focusOut" | "live";
    required?: boolean;
    onProductsChange?: (products: ProductServiceItem[]) => void;
    onBookableUsersChange?: (users: FormBuilderBookableUser[]) => void;
    onSettingsChange?: (settings: unknown) => void;
}

function extractProductId(product: ProductServiceItem): number | null {
    const candidate = product.productId ?? product.id;
    const numericId = Number(candidate);
    return Number.isFinite(numericId) && numericId > 0 ? numericId : null;
}

function buildBuilderProductStub(
    productId: number,
    fallback?: Partial<ProductServiceItem> | null,
): ProductServiceItem {
    return {
        id:
            fallback?.id ??
            `builder_product_${productId}_${Math.random().toString(36).slice(2, 7)}`,
        productId,
        title: String(fallback?.title ?? fallback?.name ?? "").trim(),
        description: String(fallback?.description ?? "").trim(),
        qty: Number(fallback?.qty ?? 1) || 1,
        unitPrice: Number(fallback?.unitPrice ?? 0) || 0,
        item_type: fallback?.item_type,
        attachments: fallback?.attachments ?? [],
        service_duration: fallback?.service_duration ?? null,
    };
}

function normalizeSettingsObject(settings: unknown): Record<string, unknown> {
    return settings && typeof settings === "object" && !Array.isArray(settings)
        ? { ...(settings as Record<string, unknown>) }
        : {};
}

function normalizeProductQuestionSettings(
    settings: unknown,
): ProductQuestionSettings {
    const record = normalizeSettingsObject(settings);
    return {
        show_prices: record.show_prices !== false,
        show_free: record.show_free !== false,
    };
}

function clampQuantity(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function monthStart(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function sameDay(a: Date, b: Date): boolean {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

function buildMonthGrid(date: Date): Date[] {
    const firstDay = monthStart(date);
    const gridStart = addDays(firstDay, -firstDay.getDay());
    return Array.from({ length: 35 }, (_, index) => addDays(gridStart, index));
}

function buildBookingPreviewSlots(): BookingTimeSlot[] {
    return Array.from({ length: 8 }, (_, index) => ({
        id: `slot-${index + 9}`,
        startHour: index + 9,
        durationMinutes: 60,
    }));
}

function productQuantityConfig(resolved?: ProductServiceItemMapped | null): {
    allowsQuantitySelection: boolean;
    min: number;
    max: number;
} {
    const allowsQuantitySelection = Boolean(resolved?.allow_quantity_selection);
    const min = allowsQuantitySelection
        ? Math.max(1, Math.round(Number(resolved?.min_quantity) || 1))
        : 1;
    const configuredMax = Math.round(Number(resolved?.max_quantity) || 0);
    const max = allowsQuantitySelection
        ? configuredMax > min
            ? configuredMax
            : Math.max(min, 99)
        : 1;
    return { allowsQuantitySelection, min, max };
}

function normalizeAssessmentBookingSettings(
    settings: unknown,
): AssessmentBookingSettings {
    const record = normalizeSettingsObject(settings);
    const durationMinutes = Number(record.duration_minutes);
    const price = Number(record.price);
    return {
        duration_minutes:
            Number.isFinite(durationMinutes) && durationMinutes > 0
                ? durationMinutes
                : 60,
        price: Number.isFinite(price) && price >= 0 ? price : 0,
        show_free: record.show_free === true,
    };
}

function mergeQuestionSettings(
    settings: unknown,
    patch: Record<string, unknown>,
): Record<string, unknown> {
    return {
        ...normalizeSettingsObject(settings),
        ...patch,
    };
}

function formatDurationLabel(locale: string, minutes: number): string {
    return locale.toLowerCase().startsWith("ar")
        ? serviceDurationLabelAr(minutes)
        : serviceDurationLabelEn(minutes);
}

function formatPriceLabel(
    intl: ReturnType<typeof useIntl>,
    price: number,
    showFree: boolean,
    currency?: ProfileCurrencyValue,
): string {
    if (price === 0 && showFree) {
        return intl.formatMessage({
            id: "settings.requestsBookings.productsServices.free",
        });
    }
    return formatAmountWithProfileCurrency(price, intl, currency);
}

function resolvedUnitPrice(
    resolved?: ProductServiceItemMapped | null,
    fallback?: ProductServiceItem,
): number {
    return Number(resolved?.unit_price ?? fallback?.unitPrice ?? 0) || 0;
}

function productDisplayName(
    intl: ReturnType<typeof useIntl>,
    resolved?: ProductServiceItemMapped | null,
    fallback?: ProductServiceItem,
): string {
    const name = String(
        resolved?.name ?? fallback?.title ?? fallback?.name ?? "",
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
    fallback?: ProductServiceItem,
): string {
    return String(resolved?.description ?? fallback?.description ?? "").trim();
}

function productDisplayDuration(
    locale: string,
    resolved?: ProductServiceItemMapped | null,
    fallback?: ProductServiceItem,
): string | null {
    const rawDuration =
        resolved?.service_duration ?? fallback?.service_duration ?? null;
    if (rawDuration == null || String(rawDuration).trim() === "") return null;
    const minutes = durationToMinutes(String(rawDuration));
    return formatDurationLabel(locale, minutes);
}

function catalogItemToBuilderProductStub(
    item: ProductServiceItemMapped,
): Partial<ProductServiceItem> {
    return {
        productId: item.id,
        item_type: item.item_type === "product" ? 1 : 2,
        title: item.name,
        name: item.name,
        description: item.description,
        qty: 1,
        unitPrice: Number(item.unit_price) || 0,
        service_duration: item.service_duration,
    };
}

export function FormBuilderActionQuestionEditor({
    type,
    settings,
    products = [],
    bookableUsers = [],
    displayMode,
    required = false,
    onProductsChange,
    onBookableUsersChange,
    onSettingsChange,
}: FormBuilderActionQuestionEditorProps) {
    if (type === FormQuestionType.ProductsServices) {
        return (
            <ProductsServicesBuilderControl
                settings={settings}
                products={products}
                displayMode={displayMode}
                required={required}
                onProductsChange={onProductsChange}
                onSettingsChange={onSettingsChange}
            />
        );
    }

    if (
        type === FormQuestionType.JobBooking ||
        type === FormQuestionType.AssessmentBooking
    ) {
        return (
            <BookingBuilderControl
                type={type}
                settings={settings}
                bookableUsers={bookableUsers}
                displayMode={displayMode}
                onBookableUsersChange={onBookableUsersChange}
                onSettingsChange={onSettingsChange}
            />
        );
    }

    return null;
}

function ProductsServicesBuilderControl({
    settings,
    products,
    displayMode,
    required,
    onProductsChange,
    onSettingsChange,
}: {
    settings?: unknown;
    products: ProductServiceItem[];
    displayMode: "idle" | "focusIn" | "focusOut" | "live";
    required: boolean;
    onProductsChange?: (products: ProductServiceItem[]) => void;
    onSettingsChange?: (settings: unknown) => void;
}) {
    const intl = useIntl();
    const editable = displayMode === "focusIn" && !!onProductsChange;
    const productSettings = normalizeProductQuestionSettings(settings);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [liveSelections, setLiveSelections] = useState<
        Record<string, LiveProductSelection>
    >({});
    const { data: profileData } = useGetProfileData();
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 6 },
        }),
    );

    const selectedProductIds = useMemo(
        () =>
            products
                .map(extractProductId)
                .filter((value): value is number => value != null),
        [products],
    );

    const { data: catalogProducts = [] } = useGetProductServices(undefined, {
        enabled: selectedProductIds.length > 0,
    });

    const resolvedCatalogProducts = useMemo(
        () =>
            catalogProducts.filter((item) =>
                selectedProductIds.includes(item.id),
            ),
        [catalogProducts, selectedProductIds],
    );

    const resolvedById = useMemo(() => {
        const map = new Map<number, ProductServiceItemMapped>();
        for (const item of resolvedCatalogProducts) {
            map.set(item.id, item);
        }
        return map;
    }, [resolvedCatalogProducts]);

    useEffect(() => {
        if (displayMode !== "live") return;
        setLiveSelections((prev) => {
            const next: Record<string, LiveProductSelection> = {};
            for (const product of products) {
                const productId = extractProductId(product);
                const resolved =
                    productId != null ? resolvedById.get(productId) : undefined;
                const { min, max } = productQuantityConfig(resolved);
                const previous = prev[product.id];
                const sourceQuantity = Number(
                    previous?.quantity ?? product.qty ?? min,
                );
                next[product.id] = {
                    selected: previous?.selected ?? false,
                    quantity: clampQuantity(
                        Number.isFinite(sourceQuantity) ? sourceQuantity : min,
                        min,
                        max,
                    ),
                };
            }
            return next;
        });
    }, [displayMode, products, resolvedById]);

    const handleSelectionConfirm = (nextSelectedIds: number[]) => {
        if (!onProductsChange) return;
        const previousById = new Map<number, ProductServiceItem>();
        for (const product of products) {
            const productId = extractProductId(product);
            if (productId != null) {
                previousById.set(productId, product);
            }
        }
        onProductsChange(
            nextSelectedIds.map((productId) =>
                buildBuilderProductStub(
                    productId,
                    previousById.get(productId) ??
                        (resolvedById.has(productId)
                            ? catalogItemToBuilderProductStub(
                                  resolvedById.get(productId)!,
                              )
                            : null),
                ),
            ),
        );
    };

    const handleDragEnd = ({
        active,
        over,
    }: {
        active: { id: string | number };
        over: { id: string | number } | null;
    }) => {
        if (!editable || !over || active.id === over.id) return;
        const oldIndex = products.findIndex(
            (product) => product.id === active.id,
        );
        const newIndex = products.findIndex(
            (product) => product.id === over.id,
        );
        if (oldIndex === -1 || newIndex === -1) return;
        onProductsChange?.(arrayMove(products, oldIndex, newIndex));
    };

    const selectedLiveProducts = products.filter(
        (product) => liveSelections[product.id]?.selected,
    );
    const hasLiveSelections = selectedLiveProducts.length > 0;
    const liveTotal = selectedLiveProducts.reduce((sum, product) => {
        const productId = extractProductId(product);
        const resolved =
            productId != null ? resolvedById.get(productId) : undefined;
        const selection = liveSelections[product.id];
        const quantity =
            selection?.quantity ?? Math.max(1, Number(product.qty) || 1);
        return sum + resolvedUnitPrice(resolved, product) * quantity;
    }, 0);

    const updateLiveSelection = (
        product: ProductServiceItem,
        patch: Partial<LiveProductSelection>,
    ) => {
        const productId = extractProductId(product);
        const resolved =
            productId != null ? resolvedById.get(productId) : undefined;
        const { min, max } = productQuantityConfig(resolved);
        setLiveSelections((prev) => {
            const current = prev[product.id] ?? {
                selected: false,
                quantity: clampQuantity(
                    Number(product.qty ?? min) || min,
                    min,
                    max,
                ),
            };
            const nextQuantity = clampQuantity(
                Number(patch.quantity ?? current.quantity) || min,
                min,
                max,
            );
            return {
                ...prev,
                [product.id]: {
                    selected: patch.selected ?? current.selected,
                    quantity: nextQuantity,
                },
            };
        });
    };

    if (displayMode === "live" && products.length > 0) {
        const totalLabel = formatAmountWithProfileCurrency(
            liveTotal,
            intl,
            profileData?.currency,
        );

        return (
            <div
                className={`grid grid-cols-1 items-start gap-4 ${
                    productSettings.show_prices
                        ? "@lg:grid-cols-[minmax(0,1fr)_240px]"
                        : ""
                }`}>
                <div className="rounded-xl bg-white p-0">
                    <div className="flex flex-col gap-3">
                        {products.map((product) => {
                            const productId = extractProductId(product);
                            const resolved =
                                productId != null
                                    ? resolvedById.get(productId)
                                    : undefined;
                            const { allowsQuantitySelection, min, max } =
                                productQuantityConfig(resolved);
                            const selection = liveSelections[product.id] ?? {
                                selected: false,
                                quantity: clampQuantity(
                                    Number(product.qty ?? min) || min,
                                    min,
                                    max,
                                ),
                            };
                            const unitPrice = resolvedUnitPrice(
                                resolved,
                                product,
                            );
                            const previewLinePrice =
                                unitPrice * selection.quantity;
                            const unitPriceLabel = formatPriceLabel(
                                intl,
                                previewLinePrice,
                                productSettings.show_free,
                                profileData?.currency,
                            );
                            const durationLabel = productDisplayDuration(
                                intl.locale,
                                resolved,
                                product,
                            );

                            return (
                                <div
                                    key={product.id}
                                    className={`rounded-xl border px-3 py-3 transition ${
                                        selection.selected
                                            ? "border-[#D5DCE5] bg-[#FBFCFD]"
                                            : "border-[#E5E7EB] bg-[#F9FAFB] opacity-70"
                                    }`}>
                                    <div className="flex items-start gap-3">
                                        <input
                                            type="checkbox"
                                            checked={selection.selected}
                                            onChange={() =>
                                                updateLiveSelection(product, {
                                                    selected:
                                                        !selection.selected,
                                                })
                                            }
                                            aria-label={productDisplayName(
                                                intl,
                                                resolved,
                                                product,
                                            )}
                                            className="mt-1 h-4 w-4 rounded border-[#4F46E5] accent-[#4F46E5] focus:ring-2 focus:ring-[#C7D2FE] focus:ring-offset-0"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-[#111827]">
                                                        {productDisplayName(
                                                            intl,
                                                            resolved,
                                                            product,
                                                        )}
                                                    </p>
                                                    {productDisplayDescription(
                                                        resolved,
                                                        product,
                                                    ) ? (
                                                        <p className="mt-1 text-sm text-[#6B7280]">
                                                            {productDisplayDescription(
                                                                resolved,
                                                                product,
                                                            )}
                                                        </p>
                                                    ) : null}
                                                    {durationLabel ? (
                                                        <p className="mt-1 text-xs font-medium text-[#6B7280]">
                                                            {durationLabel}
                                                        </p>
                                                    ) : null}
                                                </div>
                                                {productSettings.show_prices ? (
                                                    <span className="shrink-0 text-sm font-semibold text-[#4F46E5]">
                                                        {unitPriceLabel}
                                                    </span>
                                                ) : null}
                                            </div>

                                            {selection.selected &&
                                            allowsQuantitySelection ? (
                                                <div className="mt-3 flex flex-wrap items-center gap-3">
                                                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#D5DCE5] bg-white">
                                                        {selection.quantity <=
                                                        min ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    updateLiveSelection(
                                                                        product,
                                                                        {
                                                                            selected: false,
                                                                        },
                                                                    )
                                                                }
                                                                aria-label={intl.formatMessage(
                                                                    {
                                                                        id: "settings.requestsBookings.deleteQuestion",
                                                                    },
                                                                )}
                                                                className="flex h-8 w-8 items-center justify-center text-red-500 hover:bg-red-50">
                                                                <FiTrash2
                                                                    size={14}
                                                                />
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    updateLiveSelection(
                                                                        product,
                                                                        {
                                                                            quantity:
                                                                                selection.quantity -
                                                                                1,
                                                                        },
                                                                    )
                                                                }
                                                                aria-label={intl.formatMessage(
                                                                    {
                                                                        id: "settings.requestsBookings.productsServices.quantityDecrease",
                                                                    },
                                                                )}
                                                                className="flex h-8 w-8 items-center justify-center text-sm font-semibold text-[#374151] hover:bg-[#F9FAFB]">
                                                                -
                                                            </button>
                                                        )}
                                                        <span className="flex h-8 min-w-[44px] items-center justify-center border-x border-[#E5E7EB] px-3 text-sm font-semibold text-[#111827]">
                                                            {selection.quantity}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                updateLiveSelection(
                                                                    product,
                                                                    {
                                                                        quantity:
                                                                            selection.quantity +
                                                                            1,
                                                                    },
                                                                )
                                                            }
                                                            disabled={
                                                                selection.quantity >=
                                                                max
                                                            }
                                                            aria-label={intl.formatMessage(
                                                                {
                                                                    id: "settings.requestsBookings.productsServices.quantityIncrease",
                                                                },
                                                            )}
                                                            className="flex h-8 w-8 items-center justify-center text-sm font-semibold text-[#374151] disabled:cursor-not-allowed disabled:opacity-40">
                                                            +
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {required && !hasLiveSelections ? (
                        <p className="mt-4 text-sm font-medium text-[#B42318]">
                            {intl.formatMessage({
                                id: "settings.requestsBookings.productsServices.emptyRequired",
                            })}
                        </p>
                    ) : null}
                </div>

                {productSettings.show_prices ? (
                    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
                        <>
                            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                                {intl.formatMessage({
                                    id: "settings.requestsBookings.productsServices.totalLabel",
                                })}
                            </p>
                            <p className="mt-2 whitespace-nowrap text-3xl font-semibold text-[#4F46E5]">
                                {totalLabel}
                            </p>
                        </>
                    </div>
                ) : null}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            {products.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-white px-4 py-5 text-center">
                    {editable ? (
                        <p className="mb-3 text-sm text-[#6B7280]">
                            {intl.formatMessage({
                                id: "settings.requestsBookings.productsServices.empty",
                            })}
                        </p>
                    ) : (
                        <div className="mb-3">
                            <p className="text-sm font-semibold text-[#111827]">
                                {intl.formatMessage({
                                    id: "settings.requestsBookings.productsServices.emptyTitle",
                                })}
                            </p>
                            <p className="mt-1 text-sm text-[#374151]">
                                {intl.formatMessage({
                                    id: "settings.requestsBookings.productsServices.emptyRequired",
                                })}
                            </p>
                        </div>
                    )}
                    {editable ? (
                        <SyncfusionButton
                            type="button"
                            variant="outline"
                            onClick={() => setPickerOpen(true)}>
                            <span className="flex items-center gap-2">
                                <FiPlus size={16} />
                                {intl.formatMessage({
                                    id: "settings.requestsBookings.productsServices.addServices",
                                })}
                            </span>
                        </SyncfusionButton>
                    ) : null}
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}>
                        <SortableContext
                            items={products.map((product) => product.id)}
                            strategy={verticalListSortingStrategy}>
                            <div className="flex flex-col gap-2">
                                {products.map((product) => {
                                    const productId = extractProductId(product);
                                    const resolvedProduct =
                                        productId != null
                                            ? resolvedById.get(productId)
                                            : undefined;
                                    return (
                                        <SortableSelectedProductRow
                                            key={product.id}
                                            item={product}
                                            resolvedProduct={resolvedProduct}
                                            showPrices={
                                                productSettings.show_prices
                                            }
                                            showFree={productSettings.show_free}
                                            currency={profileData?.currency}
                                            editable={editable}
                                            onDelete={() =>
                                                onProductsChange?.(
                                                    products.filter(
                                                        (candidate) =>
                                                            candidate.id !==
                                                            product.id,
                                                    ),
                                                )
                                            }
                                        />
                                    );
                                })}
                            </div>
                        </SortableContext>
                    </DndContext>

                    {editable ? (
                        <button
                            type="button"
                            onClick={() => setPickerOpen(true)}
                            className="inline-flex w-fit items-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer">
                            <FiPlus size={16} />
                            {intl.formatMessage({
                                id: "settings.requestsBookings.productsServices.addServices",
                            })}
                        </button>
                    ) : null}
                </div>
            )}
            <FormBuilderProductPickerModal
                isOpen={pickerOpen}
                onClose={() => setPickerOpen(false)}
                selectedIds={selectedProductIds}
                showFree={productSettings.show_free}
                currency={profileData?.currency}
                onConfirm={(nextSelectedIds) => {
                    handleSelectionConfirm(nextSelectedIds);
                    setPickerOpen(false);
                }}
            />
        </div>
    );
}

function SortableSelectedProductRow({
    item,
    resolvedProduct,
    showPrices,
    showFree,
    currency,
    editable,
    onDelete,
}: {
    item: ProductServiceItem;
    resolvedProduct?: ProductServiceItemMapped;
    showPrices: boolean;
    showFree: boolean;
    currency?: ProfileCurrencyValue;
    editable: boolean;
    onDelete: () => void;
}) {
    const intl = useIntl();
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: item.id,
        disabled: !editable,
    });

    const durationLabel = productDisplayDuration(
        intl.locale,
        resolvedProduct,
        item,
    );
    const priceLabel = showPrices
        ? formatPriceLabel(
              intl,
              Number(resolvedProduct?.unit_price ?? item.unitPrice ?? 0) || 0,
              showFree,
              currency,
          )
        : null;
    const metaParts = [durationLabel, priceLabel].filter(Boolean);

    return (
        <div
            ref={setNodeRef}
            style={{
                transform: CSS.Translate.toString(transform),
                transition,
            }}
            className={`rounded-lg border border-[#E5E7EB] bg-white px-3 py-3 ${
                isDragging ? "opacity-50" : ""
            }`}>
            <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#111827]">
                    {productDisplayName(intl, resolvedProduct, item)}
                </p>
                {productDisplayDescription(resolvedProduct, item) ? (
                    <p className="mt-1 text-sm text-[#6B7280]">
                        {productDisplayDescription(resolvedProduct, item)}
                    </p>
                ) : null}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                    {metaParts.length > 0 ? (
                        <span className="block text-sm text-[#374151] wrap-break-word">
                            {metaParts.join(" • ")}
                        </span>
                    ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    {editable ? (
                        <button
                            type="button"
                            onClick={onDelete}
                            className="flex h-8 w-8 items-center justify-center rounded-full text-red-500 hover:bg-red-50"
                            aria-label={intl.formatMessage({
                                id: "settings.requestsBookings.deleteQuestion",
                            })}>
                            <FiX size={16} />
                        </button>
                    ) : null}
                    {editable ? (
                        <button
                            type="button"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#6B7280] cursor-grab active:cursor-grabbing"
                            aria-label={intl.formatMessage({
                                id: "settings.requestsBookings.reorderQuestion",
                            })}
                            {...attributes}
                            {...listeners}>
                            <RxDragHandleDots2 size={18} />
                        </button>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

function BookingBuilderControl({
    type,
    settings,
    bookableUsers,
    displayMode,
    onBookableUsersChange,
    onSettingsChange,
}: {
    type: string;
    settings?: unknown;
    bookableUsers: FormBuilderBookableUser[];
    displayMode: "idle" | "focusIn" | "focusOut" | "live";
    onBookableUsersChange?: (users: FormBuilderBookableUser[]) => void;
    onSettingsChange?: (settings: unknown) => void;
}) {
    const intl = useIntl();
    const isRTL = intl.locale.toLowerCase().startsWith("ar");
    const editable = displayMode === "focusIn";
    const teamEditable = editable && !!onBookableUsersChange;
    const showBuilderSummary = !editable && displayMode !== "live";
    const isLive = displayMode === "live";
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const today = useMemo(() => startOfDay(new Date()), []);
    const [selectedDate, setSelectedDate] = useState<Date>(today);
    const [visibleMonth, setVisibleMonth] = useState<Date>(() =>
        monthStart(today),
    );
    const [selectedSlotId, setSelectedSlotId] = useState<string>("slot-9");
    const { data: usersRaw = [] } = useGetAllTeamMembers({
        enabled: teamEditable || bookableUsers.length > 0,
        showVerifiedOnly: true,
    });
    const { data: profileData } = useGetProfileData();

    const allUsers = useMemo(
        () =>
            usersRaw
                .map(userFromRaw)
                .filter(Boolean) as FormBuilderBookableUser[],
        [usersRaw],
    );
    const usersById = useMemo(
        () => new Map(allUsers.map((user) => [user.id, user])),
        [allUsers],
    );
    const resolvedBookableUsers = useMemo(
        () =>
            bookableUsers.map((user) => {
                const resolved = usersById.get(user.id);
                return resolved ? { ...user, ...resolved } : user;
            }),
        [bookableUsers, usersById],
    );
    const selectedIds = useMemo(
        () => new Set(bookableUsers.map((user) => user.id)),
        [bookableUsers],
    );
    const chips: MultiSelectChipComboboxChip[] = resolvedBookableUsers.map(
        (user) => ({
            id: user.id,
            label: user.name,
        }),
    );
    const assessmentSettings = normalizeAssessmentBookingSettings(settings);
    const durationOptions = useMemo(
        () => buildServiceDurationSelectOptions(intl.locale),
        [intl.locale],
    );
    const bookingSlots = useMemo(() => buildBookingPreviewSlots(), []);
    const tenantTimezone =
        profileData?.regional_settings?.timezone?.trim() ?? "";
    const resolvedTimezone = useMemo(
        () => getBrowserTimezone(tenantTimezone || "Africa/Cairo"),
        [tenantTimezone],
    );
    const timezonePreviewOptions = useMemo(() => {
        const fallbackZones = [
            "Africa/Cairo",
            "Asia/Riyadh",
            "Europe/London",
            "America/New_York",
        ];
        const uniqueZones = Array.from(
            new Set([resolvedTimezone, ...fallbackZones]),
        );
        return uniqueZones.map((zone) => ({ text: zone, value: zone }));
    }, [resolvedTimezone]);
    const [selectedPreviewTimezone, setSelectedPreviewTimezone] =
        useState<string>(resolvedTimezone);
    const activePreviewTimezone = selectedPreviewTimezone || resolvedTimezone;

    useEffect(() => {
        setSelectedPreviewTimezone(resolvedTimezone);
    }, [resolvedTimezone]);
    const monthDays = useMemo(
        () => buildMonthGrid(visibleMonth),
        [visibleMonth],
    );
    const weekDays = useMemo(() => {
        const sunday = new Date(2026, 7, 2);
        return Array.from({ length: 7 }, (_, index) =>
            intl.formatDate(addDays(sunday, index), {
                weekday: "short",
                timeZone: activePreviewTimezone,
            }),
        );
    }, [activePreviewTimezone, intl]);
    const selectedDateLabel = useMemo(
        () =>
            intl.formatDate(selectedDate, {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
                timeZone: activePreviewTimezone,
            }),
        [activePreviewTimezone, intl, selectedDate],
    );
    const infoNote = intl.formatMessage({
        id: "settings.requestsBookings.booking.infoNote",
    });

    const visibleUsers = (query: string) => {
        const normalizedQuery = query.trim().toLowerCase();
        return allUsers.filter((user) => {
            if (selectedIds.has(user.id)) return false;
            if (!normalizedQuery) return true;
            return `${user.name} ${user.email ?? ""}`
                .toLowerCase()
                .includes(normalizedQuery);
        });
    };

    const updateAssessmentSettings = (
        patch: Partial<AssessmentBookingSettings>,
    ) => {
        onSettingsChange?.(
            mergeQuestionSettings(settings, {
                ...assessmentSettings,
                ...patch,
            }),
        );
    };

    if (type === FormQuestionType.JobBooking && isLive) {
        return (
            <div className="grid grid-cols-1 gap-4 @lg:grid-cols-[minmax(0,1.1fr)_minmax(240px,0.9fr)]">
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#FBFCFD] p-3">
                        <div className="mb-3 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() =>
                                    setVisibleMonth(
                                        new Date(
                                            visibleMonth.getFullYear(),
                                            visibleMonth.getMonth() - 1,
                                            1,
                                        ),
                                    )
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5] transition hover:border-[#4F46E5] hover:bg-[#E0E7FF]"
                                aria-label={intl.formatMessage({
                                    id: "settings.requestsBookings.booking.previousMonth",
                                })}>
                                {isRTL ? (
                                    <FiChevronRight size={16} />
                                ) : (
                                    <FiChevronLeft size={16} />
                                )}
                            </button>
                            <p className="text-sm font-semibold text-[#111827]">
                                {intl.formatDate(visibleMonth, {
                                    month: "long",
                                    year: "numeric",
                                    timeZone: activePreviewTimezone,
                                })}
                            </p>
                            <button
                                type="button"
                                onClick={() =>
                                    setVisibleMonth(
                                        new Date(
                                            visibleMonth.getFullYear(),
                                            visibleMonth.getMonth() + 1,
                                            1,
                                        ),
                                    )
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5] transition hover:border-[#4F46E5] hover:bg-[#E0E7FF]"
                                aria-label={intl.formatMessage({
                                    id: "settings.requestsBookings.booking.nextMonth",
                                })}>
                                {isRTL ? (
                                    <FiChevronLeft size={16} />
                                ) : (
                                    <FiChevronRight size={16} />
                                )}
                            </button>
                        </div>

                        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                            {weekDays.map((dayLabel, index) => (
                                <span
                                    key={`${dayLabel}-${index}`}
                                    className="py-1">
                                    {dayLabel}
                                </span>
                            ))}
                        </div>

                        <div className="mt-2 grid grid-cols-7 gap-1">
                            {monthDays.map((day) => {
                                const inMonth =
                                    day.getMonth() === visibleMonth.getMonth();
                                const isSelected = sameDay(day, selectedDate);
                                const isToday = sameDay(day, today);
                                return (
                                    <button
                                        key={day.toISOString()}
                                        type="button"
                                        onClick={() => {
                                            setSelectedDate(day);
                                            setVisibleMonth(monthStart(day));
                                        }}
                                        className={`flex h-9 items-center justify-center rounded-lg text-sm transition ${
                                            isSelected
                                                ? "bg-[#4F46E5] font-semibold text-white"
                                                : inMonth
                                                  ? "text-[#111827] hover:bg-[#EEF2F6]"
                                                  : "text-[#9CA3AF] hover:bg-[#F3F4F6]"
                                        } ${isToday && !isSelected ? "border border-[#4F46E5]" : ""}`}>
                                        {day.getDate()}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                            {intl.formatMessage({ id: "settings.timezone" })}
                        </p>
                        <div className="mt-1">
                            <SyncfusionSelect
                                dataSource={timezonePreviewOptions}
                                fields={{ text: "text", value: "value" }}
                                value={activePreviewTimezone}
                                change={(args: { value?: string | number }) =>
                                    setSelectedPreviewTimezone(
                                        String(args.value ?? resolvedTimezone),
                                    )
                                }
                                className="w-full"
                                repositionPopupOnOpen
                                closePopupOnParentScroll
                            />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                        {intl.formatMessage({
                            id: "settings.requestsBookings.booking.selectedDateLabel",
                        })}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#111827]">
                        {selectedDateLabel}
                    </p>
                    <p className="mt-2 text-sm text-[#6B7280]">
                        {intl.formatMessage({
                            id: "settings.requestsBookings.booking.estimatedDuration",
                        })}
                    </p>

                    <div className="mt-4 flex max-h-[320px] flex-col gap-2 overflow-y-auto pe-1">
                        {bookingSlots.map((slot) => {
                            const start = new Date(selectedDate);
                            start.setHours(slot.startHour, 0, 0, 0);
                            const end = new Date(start);
                            end.setMinutes(
                                end.getMinutes() + slot.durationMinutes,
                            );
                            const slotLabel = `${intl.formatDate(start, {
                                hour: "numeric",
                                minute: "2-digit",
                                timeZone: activePreviewTimezone,
                            })} - ${intl.formatDate(end, {
                                hour: "numeric",
                                minute: "2-digit",
                                timeZone: activePreviewTimezone,
                            })}`;
                            const selected = slot.id === selectedSlotId;

                            return (
                                <button
                                    key={slot.id}
                                    type="button"
                                    onClick={() => setSelectedSlotId(slot.id)}
                                    className={`rounded-xl border px-4 py-3 text-start text-sm transition ${
                                        selected
                                            ? "border-[#4F46E5] bg-[#EEF2FF] font-semibold text-[#4F46E5]"
                                            : "border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB]"
                                    }`}>
                                    {slotLabel}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            <SyncfusionDatePicker
                disabled
                placeholder={intl.formatMessage({
                    id: "settings.requestsBookings.preview.dateArrivalPlaceholder",
                })}
                className="w-full"
            />

            {type === FormQuestionType.AssessmentBooking ? (
                editable ? (
                    <div className="flex flex-col gap-3">
                        <SyncfusionSelect
                            label={
                                <span>
                                    {intl.formatMessage({
                                        id: "settings.requestsBookings.booking.assessmentDuration",
                                    })}
                                    <span
                                        className="ms-0.5 text-red-500"
                                        aria-hidden>
                                        *
                                    </span>
                                </span>
                            }
                            dataSource={durationOptions}
                            fields={{ text: "text", value: "value" }}
                            value={String(assessmentSettings.duration_minutes)}
                            change={(args: { value?: string | number }) =>
                                updateAssessmentSettings({
                                    duration_minutes:
                                        Number(args.value ?? 60) || 60,
                                })
                            }
                            className="w-full"
                            repositionPopupOnOpen
                            closePopupOnParentScroll
                        />
                        <SyncfusionInput
                            fullWidth
                            type="number"
                            label={intl.formatMessage({
                                id: "settings.requestsBookings.booking.assessmentPriceOptional",
                            })}
                            value={assessmentSettings.price}
                            change={(args: { value?: string | number }) =>
                                updateAssessmentSettings({
                                    price: Math.max(
                                        0,
                                        Number(args.value ?? 0) || 0,
                                    ),
                                })
                            }
                        />
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-[#374151]">
                                {intl.formatMessage(
                                    {
                                        id: "settings.requestsBookings.booking.showFree",
                                    },
                                    {
                                        currency: resolveProfileCurrencyDisplay(
                                            profileData?.currency,
                                            intl.locale,
                                        ),
                                    },
                                )}
                            </span>
                            <SyncfusionSwitch
                                checked={assessmentSettings.show_free}
                                change={() =>
                                    updateAssessmentSettings({
                                        show_free:
                                            !assessmentSettings.show_free,
                                    })
                                }
                            />
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3 text-sm text-[#374151] @sm:grid-cols-2">
                        <div>
                            <span className="block text-xs text-[#6B7280]">
                                {intl.formatMessage({
                                    id: "settings.requestsBookings.booking.assessmentDuration",
                                })}
                            </span>
                            <span className="font-medium">
                                {formatDurationLabel(
                                    intl.locale,
                                    assessmentSettings.duration_minutes,
                                )}
                            </span>
                        </div>
                        <div>
                            <span className="block text-xs text-[#6B7280]">
                                {intl.formatMessage({
                                    id: "settings.requestsBookings.booking.assessmentPrice",
                                })}
                            </span>
                            <span className="font-medium">
                                {formatPriceLabel(
                                    intl,
                                    assessmentSettings.price,
                                    assessmentSettings.show_free,
                                    profileData?.currency,
                                )}
                            </span>
                        </div>
                    </div>
                )
            ) : null}

            {editable ? (
                <>
                    <MultiSelectChipCombobox
                        comboboxId={`booking-users-${type}`}
                        listboxId={`booking-users-list-${type}`}
                        label={intl.formatMessage({
                            id: "settings.requestsBookings.booking.bookableMembers",
                        })}
                        open={open}
                        onOpenChange={setOpen}
                        chips={chips}
                        onRemoveChip={(id, event) => {
                            event.preventDefault();
                            onBookableUsersChange?.(
                                bookableUsers.filter((user) => user.id !== id),
                            );
                        }}
                        removeChipAriaLabel={intl.formatMessage({
                            id: "remove",
                        })}
                        searchValue={search}
                        onSearchChange={setSearch}
                        placeholder={intl.formatMessage({
                            id: "settings.requestsBookings.booking.searchTeamMembers",
                        })}
                        searchInputReadOnly={!teamEditable}
                        dropdownPlacement="inline"
                        renderDropdown={(query) => (
                            <div role="listbox" aria-multiselectable>
                                {bookableUsers.length > 0 ? (
                                    <div className="flex items-center justify-between border-b border-[#E5E7EB] px-3 py-2">
                                        <span className="text-sm font-semibold text-[#111827]">
                                            {intl.formatMessage(
                                                {
                                                    id: "settings.requestsBookings.booking.selectedCount",
                                                },
                                                { count: bookableUsers.length },
                                            )}
                                        </span>
                                        <button
                                            type="button"
                                            className="border-0 bg-transparent text-sm font-medium text-[#15803D] underline cursor-pointer"
                                            onMouseDown={(event) =>
                                                event.preventDefault()
                                            }
                                            onClick={() =>
                                                onBookableUsersChange?.([])
                                            }>
                                            {intl.formatMessage({
                                                id: "settings.requestsBookings.booking.clear",
                                            })}
                                        </button>
                                    </div>
                                ) : null}
                                {visibleUsers(query).map((user) => (
                                    <button
                                        key={user.id}
                                        type="button"
                                        role="option"
                                        aria-selected={false}
                                        className="flex w-full items-center justify-between gap-2 border-0 bg-transparent px-3 py-2 text-start text-sm text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
                                        onMouseDown={(event) =>
                                            event.preventDefault()
                                        }
                                        onClick={() => {
                                            onBookableUsersChange?.([
                                                ...bookableUsers,
                                                user,
                                            ]);
                                            setSearch("");
                                        }}>
                                        <span className="min-w-0 truncate">
                                            {user.name}
                                        </span>
                                    </button>
                                ))}
                                {visibleUsers(query).length === 0 ? (
                                    <div className="px-3 py-3 text-sm text-[#6B7280]">
                                        {intl.formatMessage({
                                            id: "settings.requestsBookings.booking.noMembers",
                                        })}
                                    </div>
                                ) : null}
                            </div>
                        )}
                    />

                    <p className="text-xs leading-relaxed text-[#374151]">
                        {intl.formatMessage({
                            id: "settings.requestsBookings.booking.privateDetails",
                        })}{" "}
                        <a
                            href="/settings/manage-team"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-[#15803D] underline">
                            {intl.formatMessage({
                                id: "settings.requestsBookings.booking.editTeamMembers",
                            })}
                        </a>
                    </p>
                </>
            ) : null}

            {showBuilderSummary ? (
                <div className="text-sm text-[#374151]">
                    <span className="block text-xs text-[#6B7280]">
                        {intl.formatMessage({
                            id: "settings.requestsBookings.booking.bookableMembers",
                        })}
                    </span>
                    <span className="font-medium">
                        {resolvedBookableUsers.length > 0
                            ? resolvedBookableUsers
                                  .map((user) => user.name)
                                  .join(", ")
                            : intl.formatMessage({
                                  id: "settings.requestsBookings.booking.noMembers",
                              })}
                    </span>
                </div>
            ) : null}

            {displayMode !== "live" ? (
                <p className="flex items-start gap-1 text-xs leading-relaxed text-[#374151]">
                    <FiInfo className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{infoNote}</span>
                </p>
            ) : null}
        </div>
    );
}
