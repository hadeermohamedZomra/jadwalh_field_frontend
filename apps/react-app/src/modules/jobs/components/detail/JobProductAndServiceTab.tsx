import { useCallback, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import type { IntlShape } from "react-intl";
import { HiOutlineEllipsisHorizontal } from "react-icons/hi2";
import {
  DeleteConfirmationModal,
  DropdownMenu,
  SyncfusionButton,
} from "@jadwalh-field/ui";
import { FiPlus } from "react-icons/fi";
import type { JobProductLineItem } from "@/modules/jobs/types";
import {
  useCreateProductService,
  useUpdateProductService,
  useInfiniteGetProductsAndServices,
  useDeleteProductService,
  globalService,
} from "@/services/global-service";
import { useGetProductsAndServicesSettings } from "@/services/product-service";
import {
  AddProductServiceModal,
} from "@/modules/settings/components/productsServices/AddProductServiceModal";
import {
  AddServiceProductModal,
  type AddServiceProductInitialData,
} from "@/modules/requests/components/productService/AddServiceProductModal";
import type {
  AddServiceProductCreateDraft,
  AddServiceProductSavePayload,
  productServiceFormData,
} from "@/modules/requests/components/types";
import type { ProductServiceSettingsPayload } from "@/modules/settings/components/productsServices/types";
import {
  createdProductToLineItemPayload,
  lineDraftToSettingsProductPayload,
} from "@/modules/requests/components/productService/productFlowMappings";
import { resolvePrivateLineItemType } from "@/utils/private-line-item-type";
import { getProfileData } from "@/store/profile.slice";
import { getProfileCurrencyCode } from "@/utils/profile-currency";
import {
  getProductServiceItemFromMutationResponse,
  useCreateProductService as useCreateSettingsProductService,
} from "@/services/product-service";
import { productServiceShowToModalInitial } from "./jobLineToModalInitial";
import { ProductServiceTabSkeleton } from "./productServiceSkeleton";
import { type ModuleType } from "@/services/moduleType";

type LineItemDeleteImageContext = {
  editingLineId: number | null;
  modalInitial: AddServiceProductInitialData | null;
};

function hadLineProductImageInModalInitial(
  initial: AddServiceProductInitialData | null | undefined,
): boolean {
  return (initial?.attachments ?? []).some((a) => {
    const u = typeof a?.url === "string" ? a.url.trim() : "";
    return u.length > 0;
  });
}

function savePayloadStillHasProductLineImage(
  data: AddServiceProductSavePayload,
): boolean {
  if (data.imageFile?.file instanceof File) return true;
  const imgUrl =
    typeof data.imageFile?.url === "string"
      ? data.imageFile.url.trim()
      : "";
  if (imgUrl.length > 0) return true;
  return (data.attachments ?? []).some((a) => {
    if (a.file instanceof File) return true;
    const u = typeof a?.url === "string" ? a.url.trim() : "";
    return u.length > 0;
  });
}

function isTruthyRemoveImageFlag(v: unknown): boolean {
  if (v === true || v === 1) return true;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "1" || s === "true" || s === "yes";
  }
  return false;
}

/**
 * `delete_image` / `remove_image`: 1 when removing the line image, or replacing it
 * (edit had a server image and save includes a new `File` upload).
 */
function resolveDeleteImageFlag(
  data: AddServiceProductSavePayload,
  ctx: LineItemDeleteImageContext,
): 0 | 1 {
  const removeProductImage = (
    data as AddServiceProductSavePayload & { removeProductImage?: boolean }
  ).removeProductImage;
  const explicit =
    isTruthyRemoveImageFlag(data.remove_image) ||
    isTruthyRemoveImageFlag(removeProductImage);
  const editing = (ctx.editingLineId ?? 0) > 0;
  const inferred =
    editing &&
    hadLineProductImageInModalInitial(ctx.modalInitial) &&
    !savePayloadStillHasProductLineImage(data);
  const replacingLineImage =
    editing &&
    hadLineProductImageInModalInitial(ctx.modalInitial) &&
    data.imageFile?.file instanceof File;
  return explicit || inferred || replacingLineImage ? 1 : 0;
}

function formatMoneyAmount(intl: IntlShape, value: number) {
  return intl.formatNumber(value, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function moneyWithCurrency(intl: IntlShape, value: number, currency: string) {
  return `${formatMoneyAmount(intl, value)} ${currency}`;
}

/**
 * Prefer API `total`; if it looks like a mistaken unit price when qty &gt; 1, use qty × unit price.
 */
function resolveLineTotal(line: JobProductLineItem): number {
  const q = Math.max(0, line.quantity);
  const unit = line.unitPrice;
  const subtotal = q * unit;
  const t = line.total;
  if (q > 1 && t > 0 && unit > 0) {
    const looksLikeUnitRepeated = Math.abs(t - unit) < 0.005;
    const subtotalOk = Math.abs(t - subtotal) < 0.005;
    if (looksLikeUnitRepeated && !subtotalOk) return subtotal;
  }
  if (t > 0) return t;
  if (subtotal > 0) return subtotal;
  return t;
}

function ProductLineCard({
  line,
  onEdit,
  onDelete,
}: {
  line: JobProductLineItem;
  onEdit: (line: JobProductLineItem) => void;
  onDelete: (id: number) => void;
}) {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const profileData = useSelector(getProfileData);
  const currency = getProfileCurrencyCode(profileData?.currency ?? "", intl.locale);
  const costStr = moneyWithCurrency(intl, line.unitCost, currency);
  const priceStr = moneyWithCurrency(intl, line.unitPrice, currency);
  const totalAmount = resolveLineTotal(line);
  const totalStr = moneyWithCurrency(intl, totalAmount, currency);

  return (
    <div className="hover:bg-gray-50 transition-colors rounded-sm border border-[#E5E7EB] bg-white p-3 shadow-sm flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="min-w-0 text-[14px] font-semibold leading-snug text-[#111827]">
              <span className="break-words text-[#111827]">{line.name}</span>
              <span className="ms-1 whitespace-nowrap font-normal text-[12px] text-[#374151]">
                x{line.quantity}
              </span>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-start gap-2">
          <span className="text-[12px] font-medium tabular-nums text-[#374151]">
            {totalStr}
          </span>
          <DropdownMenu
            isRTL={isRTL}
            width={180}
            trigger={
              <button
                type="button"
                className="cursor-pointer h-5 w-5 hover:bg-gray-200 rounded-lg inline-flex items-center justify-center"
                aria-label={intl.formatMessage({
                  id: "jobs.detail.scheduleRowMenu",
                })}
              >
                <HiOutlineEllipsisHorizontal className="h-4 w-4 text-[#0D2B46]" />
              </button>
            }
          >
            {(close) => (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  className="w-full px-4 py-2 text-start text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => {
                    onEdit(line);
                    close();
                  }}
                >
                  {intl.formatMessage({ id: "edit" })}
                </button>
                <button
                  type="button"
                  className="w-full px-4 py-2 text-start text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => {
                    onDelete(line.id);
                    close();
                  }}
                >
                  {intl.formatMessage({ id: "remove" })}
                </button>
              </div>
            )}
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[12px] leading-snug text-[#374151]">
          <span className="font-normal text-xs text-[#374151]">
            {intl.formatMessage({ id: "jobs.detail.productLineCost" })}
          </span>{" "}
          <span className="tabular-nums  font-medium text-xs">{costStr}</span>
        </p>
        <p className="text-[12px] leading-snug text-[#374151]">
          <span className="font-normal text-xs text-[#374151]">
            {intl.formatMessage({ id: "jobs.detail.productLinePrice" })}
          </span>{" "}
          <span className="tabular-nums font-medium text-xs">{priceStr}</span>
        </p>
      </div>
    </div>
  );
}

function ProductLineList({
  lines,
  onEditLine,
  onDeleteLine,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
}: {
  lines: JobProductLineItem[];
  onEditLine: (line: JobProductLineItem) => void;
  onDeleteLine: (id: number) => void;
  fetchNextPage?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
}) {
  const intl = useIntl();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !fetchNextPage || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void fetchNextPage();
      },
      { rootMargin: "100px", threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  if (!lines.length) {
    return (
      <div
        className="flex min-h-0 h-full text-center items-center justify-center flex-col gap-3"
        aria-busy="true"
      >
        <p className="w-full py-8 text-center text-sm text-foreground">
          {intl.formatMessage({ id: "jobs.detail.scheduleEmpty" })}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {lines.map((line) => (
        <ProductLineCard
          key={line.id}
          line={line}
          onEdit={onEditLine}
          onDelete={onDeleteLine}
        />
      ))}
      {hasNextPage ? (
        <div ref={loadMoreRef} className="h-4 w-full shrink-0" aria-hidden />
      ) : null}
      {isFetchingNextPage ? (
        <p className="py-2 text-center text-xs text-gray-500">
          {intl.formatMessage({ id: "jobs.loadingMore" })}
        </p>
      ) : null}
    </div>
  );
}

export function JobProductServiceList({
  lines,
  onEditLine,
  onDeleteLine,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
}: {
  lines: JobProductLineItem[];
  onEditLine: (line: JobProductLineItem) => void;
  onDeleteLine: (id: number) => void;
  fetchNextPage?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
}) {
  const intl = useIntl();
  return lines.length > 0 ? (
    <ProductLineList
      lines={lines}
      onEditLine={onEditLine}
      onDeleteLine={onDeleteLine}
      fetchNextPage={fetchNextPage}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
    />
  ) : (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-6 py-12 text-center">
      <p className="text-sm text-[#6B7280]">
      {intl.formatMessage({ id: "jobs.detail.productsServicesEmpty" })}
    </p>
    </div>
  );
}

/**
 * Products / Services tab — Figma-aligned cards (name, qty × unit, total, attachments).
 * List: `GET .../member/line-items?module=...&module_id=...`.
 */
export function JobProductAndServiceTab({
  jobId,
  moduleType,
}: {
  jobId: string;
  moduleType: ModuleType;
}) {
  const intl = useIntl();
  const queryClient = useQueryClient();
  const { data: productsServicesSettings } = useGetProductsAndServicesSettings();
  const showCosts = productsServicesSettings?.show_costs ?? true;
  const [isAddProductServiceModalOpen, setIsAddProductServiceModalOpen] =
    useState(false);
  const [productModalInitial, setProductModalInitial] =
    useState<AddServiceProductInitialData | null>(null);
  /** Line-item id for PUT `.../line-items/:id` (not catalog `product_id`). */
  const [editingLineItemId, setEditingLineItemId] = useState<number | null>(
    null,
  );
  const [isDeleteConfirmationModalOpen, setIsDeleteConfirmationModalOpen] =
    useState(false);
  const [deletedProductServiceId, setDeletedProductServiceId] = useState<
    number | null
  >(null);
  const [productModalBackendError, setProductModalBackendError] =
    useState<unknown>(null);
  const [pendingCreatedProductFlow, setPendingCreatedProductFlow] = useState<{
    draft: AddServiceProductCreateDraft;
    editingLineItemId: number | null;
  } | null>(null);
  const [isCreateCatalogProductModalOpen, setIsCreateCatalogProductModalOpen] =
    useState(false);
  const [createCatalogProductApiErrors, setCreateCatalogProductApiErrors] =
    useState<Record<string, string[]> | null>(null);
  const createCatalogProductPayloadRef =
    useRef<ProductServiceSettingsPayload | null>(null);
  /** Snapshot when opening edit — stable for `delete_image` even if `productModalInitial` is cleared before save resolves. */
  const lineModalSnapshotForDeleteImageRef =
    useRef<AddServiceProductInitialData | null>(null);

  const {
    data: pagesData,
    isPending,
    isError,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteGetProductsAndServices(moduleType, jobId);

  const lines = pagesData?.pages.flatMap((p) => p.items) ?? [];

  const buildJobViewLineItemPayload = (
    data: AddServiceProductSavePayload,
    deleteImageCtx: LineItemDeleteImageContext,
  ) => {
    const qty = Number(data.qty) || 0;
    const unitPrice = Number(data.unitPrice) || 0;
    const unitCost = Number(data.unitCost) || 0;
    const markup = Number(data.markupPercent) || 0;
    const normalizedProductId = Number(data.productId);
    const hasCatalogProduct =
      Number.isFinite(normalizedProductId) && normalizedProductId > 0;
    const isPrivate =
      data.is_private === true &&
      typeof data.name === "string" &&
      data.name.trim().length > 0;

    return {
      title: data.title?.trim() ?? "",
      description: data.description?.trim() ?? "",
      quantity: qty,
      unit_cost: unitCost,
      markup,
      unit_price: unitPrice,
      total: qty * unitPrice,
      module: moduleType,
      module_id: jobId,
      delete_image: resolveDeleteImageFlag(data, deleteImageCtx),
      image: data.imageFile,
      // Job-view popup requirement: always send real JSON null when not using a catalog product.
      product_id: isPrivate ? null : hasCatalogProduct ? normalizedProductId : null,
      ...(isPrivate
        ? {
            name: data.name?.trim() ?? "",
            is_private: true,
            item_type: resolvePrivateLineItemType(data.item_type, 1),
          }
        : {}),
    };
  };

  const buildPayloadAsFormData = (
    data: AddServiceProductSavePayload,
    deleteImageCtx: LineItemDeleteImageContext,
  ) => {
    const payload = buildJobViewLineItemPayload(data, deleteImageCtx);
    const formData = new FormData();
    formData.append("title", payload.title);
    formData.append("description", payload.description);
    formData.append("quantity", String(payload.quantity));
    formData.append("unit_cost", String(payload.unit_cost));
    formData.append("markup", String(payload.markup));
    formData.append("unit_price", String(payload.unit_price));
    formData.append("total", String(payload.total));
    formData.append("module", payload.module);
    formData.append("module_id", payload.module_id);
    formData.append(
      "delete_image",
      payload.delete_image === 1 ? "1" : "0",
    );
    if(payload.product_id) {
      formData.append("product_id", String(payload.product_id));
    }
    if(payload.is_private) {
      formData.append("name", payload.name ?? "");
      // Multipart must send "1" (same as productLineSerialization); "true" is ignored by the API.
      formData.append("is_private", "1");
      formData.append("item_type", String(payload.item_type));
    }
    if (payload.image?.file) {
      formData.append("image", payload.image.file);
    }
    return formData;

  };

  const createProductServiceMutation = useCreateProductService(
    () => {
      setProductModalBackendError(null);
      setIsAddProductServiceModalOpen(false);
      setProductModalInitial(null);
      lineModalSnapshotForDeleteImageRef.current = null;
      setEditingLineItemId(null);
    },
    (err) => setProductModalBackendError(err),
  );
  const updateProductServiceMutation = useUpdateProductService(
    () => {
      setProductModalBackendError(null);
      setIsAddProductServiceModalOpen(false);
      setProductModalInitial(null);
      lineModalSnapshotForDeleteImageRef.current = null;
      setEditingLineItemId(null);
    },
    (err) => setProductModalBackendError(err),
  );
  const createCatalogProductMutation = useCreateSettingsProductService(
    (data) => {
      const created = getProductServiceItemFromMutationResponse(data);
      const pendingFlow = pendingCreatedProductFlow;
      const savedSettingsPayload = createCatalogProductPayloadRef.current;
      if (!created || !pendingFlow) {
        toast.error(intl.formatMessage({ id: "productsServices.errorLoading" }));
        return;
      }
      const nextLinePayload = createdProductToLineItemPayload(created, {
        ...pendingFlow.draft,
        title:
          savedSettingsPayload?.name?.trim() ||
          pendingFlow.draft.title.trim() ||
          pendingFlow.draft.name.trim(),
        name:
          savedSettingsPayload?.name?.trim() || pendingFlow.draft.name.trim(),
        description:
          savedSettingsPayload?.description ?? pendingFlow.draft.description,
        unitPrice:
          savedSettingsPayload?.unit_price ?? pendingFlow.draft.unitPrice,
        unitCost: savedSettingsPayload?.cost ?? pendingFlow.draft.unitCost,
        markupPercent:
          savedSettingsPayload?.markup ?? pendingFlow.draft.markupPercent,
      });
      if (pendingFlow.editingLineItemId != null && pendingFlow.editingLineItemId > 0) {
        setEditingLineItemId(pendingFlow.editingLineItemId);
        handleUpdate(nextLinePayload);
      } else {
        handleAddNew(nextLinePayload);
      }
      setCreateCatalogProductApiErrors(null);
      setPendingCreatedProductFlow(null);
      setIsCreateCatalogProductModalOpen(false);
      createCatalogProductPayloadRef.current = null;
    },
    (err: any) => {
      const errors = err?.response?.data?.errors;
      if (errors && typeof errors === "object") {
        setCreateCatalogProductApiErrors(errors);
      }
    },
  );
  const deleteProductServiceMutation = useDeleteProductService(
    moduleType,
    jobId,
    () => {
      setIsDeleteConfirmationModalOpen(false);
      setDeletedProductServiceId(null);
    },
  );

  const handleDelete = (id: number) => {
    deleteProductServiceMutation.mutate(id);
    setIsDeleteConfirmationModalOpen(false);
    setDeletedProductServiceId(null);
  };

  const openEditLineFromShowEndpoint = useCallback(
    async (line: JobProductLineItem) => {
      try {
        const row = await queryClient.fetchQuery({
          queryKey: ["productAndService", "view", moduleType, jobId, line.id],
          queryFn: () =>
            globalService.showProductsAndService(line.id, moduleType, jobId),
        });
        setProductModalBackendError(null);
        setEditingLineItemId(line.id);
        const initial: AddServiceProductInitialData = {
          ...productServiceShowToModalInitial(row),
          lineId: String(line.id),
        };
        setProductModalInitial(initial);
        lineModalSnapshotForDeleteImageRef.current = {
          ...initial,
          attachments: (initial.attachments ?? []).map((a) => ({ ...a })),
        };
        setIsAddProductServiceModalOpen(true);
      } catch {
        toast.error(
          intl.formatMessage({ id: "jobs.detail.productsServicesError" }),
        );
      }
    },
    [queryClient, moduleType, jobId, intl],
  );

  const handleAddNew = (data: AddServiceProductSavePayload) => {
    const formData = buildPayloadAsFormData(data, {
      editingLineId: null,
      modalInitial: null,
    });
    createProductServiceMutation.mutate(formData as unknown as productServiceFormData);
  };

  const handleUpdate = (data: AddServiceProductSavePayload) => {
    const lineId = editingLineItemId ?? 0;
    if (lineId <= 0) return;
    const formData = buildPayloadAsFormData(data, {
      editingLineId: lineId,
      modalInitial:
        lineModalSnapshotForDeleteImageRef.current ?? productModalInitial,
    });
    updateProductServiceMutation.mutate({
      productId: lineId,
      payload: formData as unknown as productServiceFormData,
    });
  };

  const handleStartCreateCatalogProduct = (draft: AddServiceProductCreateDraft) => {
    setCreateCatalogProductApiErrors(null);
    setPendingCreatedProductFlow({
      draft,
      editingLineItemId,
    });
    setIsCreateCatalogProductModalOpen(true);
  };

  const handleCreateCatalogProductSave = (
    payload: ProductServiceSettingsPayload,
  ) => {
    createCatalogProductPayloadRef.current = payload;
    setCreateCatalogProductApiErrors(null);
    createCatalogProductMutation.mutate(payload);
  };

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="shrink-0">
        <SyncfusionButton
          variant="primary"
          type="button"
          onClick={() => {
            setProductModalBackendError(null);
            setProductModalInitial(null);
            lineModalSnapshotForDeleteImageRef.current = null;
            setEditingLineItemId(null);
            setIsAddProductServiceModalOpen(true);
          }}
          className="inline-flex! items-center! gap-1.5! rounded-lg! px-3! py-1.5! text-[13px]! font-medium!"
          style={{
            backgroundColor: "#000000",
            color: "#fff",
            border: "none",
            width: "fit-content",
          }}
        >
          <span className="flex items-center gap-[8px]">
          <FiPlus className="h-[18px] w-[18px] shrink-0 text-current" />            <span className="whitespace-nowrap">
              {intl.formatMessage({ id: "jobs.detail.addNew" })}
            </span>
          </span>
        </SyncfusionButton>
      </div>
      {(isPending || isLoading) && <ProductServiceTabSkeleton />}
      {!isPending && !isLoading && !isError && (
        <JobProductServiceList
          lines={lines}
          onEditLine={(line) => {
            void openEditLineFromShowEndpoint(line);
          }}
          onDeleteLine={(id) => {
            setDeletedProductServiceId(id);
            setIsDeleteConfirmationModalOpen(true);
          }}
          fetchNextPage={() => {
            void fetchNextPage();
          }}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
        />
      )}

      <AddServiceProductModal
        isOpen={isAddProductServiceModalOpen}
        showCosts={showCosts}
        initialData={productModalInitial}
        closeModalOnSave={false}
        backendError={productModalBackendError ?? undefined}
        onClearBackendError={() => setProductModalBackendError(null)}
        onClose={() => {
          setIsAddProductServiceModalOpen(false);
          setProductModalInitial(null);
          lineModalSnapshotForDeleteImageRef.current = null;
          setEditingLineItemId(null);
          setProductModalBackendError(null);
        }}
        onCreateNewProduct={handleStartCreateCatalogProduct}
        onSave={(data: AddServiceProductSavePayload) =>
          (editingLineItemId ?? 0) > 0 ? handleUpdate(data) : handleAddNew(data)
        }
      />
      <AddProductServiceModal
        isOpen={isCreateCatalogProductModalOpen}
        onClose={() => {
          if (createCatalogProductMutation.isPending) return;
          setIsCreateCatalogProductModalOpen(false);
          setCreateCatalogProductApiErrors(null);
          setPendingCreatedProductFlow(null);
          createCatalogProductPayloadRef.current = null;
        }}
        onSave={handleCreateCatalogProductSave}
        prefillData={
          pendingCreatedProductFlow
            ? lineDraftToSettingsProductPayload(pendingCreatedProductFlow.draft)
            : null
        }
        apiErrors={createCatalogProductApiErrors}
        showCosts={showCosts}
        savePending={createCatalogProductMutation.isPending}
      />

      <DeleteConfirmationModal
        isOpen={isDeleteConfirmationModalOpen}
        title={intl.formatMessage({
          id: "jobs.detail.deleteProductServiceTitle",
        })}
        message={intl.formatMessage({
          id: "jobs.detail.deleteProductServiceMessage",
        })}
        onClose={() => setIsDeleteConfirmationModalOpen(false)}
        onConfirm={() => handleDelete(deletedProductServiceId ?? 0)}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteTag.yes",
        })}
      />
    </div>
  );
}
