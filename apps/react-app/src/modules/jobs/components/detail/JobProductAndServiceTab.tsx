import { useCallback, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import type { IntlShape } from "react-intl";
import { HiOutlineEllipsisHorizontal } from "react-icons/hi2";
import {
  AddActionPlusIcon,
  DeleteConfirmationModal,
  DropdownMenu,
  SyncfusionButton,
} from "@jadwalh-field/ui";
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
import {
  getProductServiceItemFromMutationResponse,
  useCreateProductService as useCreateSettingsProductService,
} from "@/services/product-service";
import { productServiceShowToModalInitial } from "./jobLineToModalInitial";
import { ProductServiceTabSkeleton } from "./productServiceSkeleton";
import { resolvePrivateLineItemType } from "@/utils/private-line-item-type";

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

/** POST/PUT `member/line-items`: same snake_case as job/request product rows (`unit_price`, `unit_cost`, `markup`). */
function appendProductLinePricingToFormData(
  formData: FormData,
  data: AddServiceProductSavePayload,
) {
  const up = Number(data.unitPrice);
  const unitPriceStr = Number.isFinite(up) ? String(up) : "0";
  const uc =
    data.unitCost != null && data.unitCost.toString() !== ""
      ? Number(data.unitCost)
      : Number.NaN;
  const mk =
    data.markupPercent != null && data.markupPercent.toString() !== ""
      ? Number(data.markupPercent)
      : Number.NaN;
  formData.append("unit_price", unitPriceStr);
  formData.append("unit_cost", Number.isFinite(uc) ? String(uc) : "0");
  formData.append("markup", Number.isFinite(mk) ? String(mk) : "0");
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
  const currency = intl.formatMessage({ id: "jobs.currencySar" });
  const costStr = moneyWithCurrency(intl, line.unitCost, currency);
  const priceStr = moneyWithCurrency(intl, line.unitPrice, currency);
  const totalAmount = resolveLineTotal(line);
  const totalStr = moneyWithCurrency(intl, totalAmount, currency);

  return (
    <div className="rounded-sm border border-[#E5E7EB] bg-white p-3 shadow-sm flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[13px] font-semibold leading-snug text-gray-900 flex items-start justify-start gap-0.5">
              <span>{line.name}</span>
              <span className="ms-1 font-normal text-[12px] text-[#374151]">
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
                className="cursor-pointer"
                aria-label={intl.formatMessage({
                  id: "jobs.detail.scheduleRowMenu",
                })}
              >
                <HiOutlineEllipsisHorizontal className="h-5 w-5" />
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
          <span className="font-normal text-xs text-gray-700">
            {intl.formatMessage({ id: "jobs.detail.productLineCost" })}
          </span>{" "}
          <span className="tabular-nums  font-medium text-xs">{costStr}</span>
        </p>
        <p className="text-[12px] leading-snug text-[#374151]">
          <span className="font-normal text-xs text-gray-700">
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = scrollRef.current;
    const target = sentinelRef.current;
    if (!root || !target || !fetchNextPage || !hasNextPage) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        if (!hit || isFetchingNextPage) return;
        void fetchNextPage();
      },
      { root, rootMargin: "120px", threshold: 0 },
    );
    obs.observe(target);
    return () => obs.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, lines.length]);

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
    <div
      ref={scrollRef}
      className="max-h-[min(560px,65vh)] min-h-0 overflow-y-auto overscroll-y-contain pr-0.5 touch-pan-y"
      style={{ WebkitOverflowScrolling: "touch" }}
    >
      <div className="flex flex-col gap-3">
        {lines.map((line) => (
          <ProductLineCard
            key={line.id}
            line={line}
            onEdit={onEditLine}
            onDelete={onDeleteLine}
          />
        ))}
        {isFetchingNextPage ? (
          <p className="py-2 text-center text-xs text-gray-500">
            {intl.formatMessage({ id: "jobs.loadingMore" })}
          </p>
        ) : null}
        {hasNextPage ? (
          <div ref={sentinelRef} className="h-2 w-full shrink-0" aria-hidden />
        ) : null}
      </div>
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
    <p
      className="py-8 text-center text-[13px] text-gray-500"
      style={{ textAlign: "center" }}
    >
      {intl.formatMessage({ id: "jobs.detail.productsServicesEmpty" })}
    </p>
  );
}

/**
 * Products / Services tab — Figma-aligned cards (name, qty × unit, total, attachments).
 * Data: GET `.../member/jobs/:jobId/products-services`.
 */
export function JobProductAndServiceTab({
  jobId,
  moduleType,
}: {
  jobId: string;
  moduleType: "client" | "service_request" | "job";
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

  const {
    data: pagesData,
    isPending,
    isError,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteGetProductsAndServices(moduleType, jobId, { perPage: 3 });

  const lines = pagesData?.pages.flatMap((p) => p.items) ?? [];

  const createProductServiceMutation = useCreateProductService(
    () => {
      setProductModalBackendError(null);
      setIsAddProductServiceModalOpen(false);
      setProductModalInitial(null);
      setEditingLineItemId(null);
    },
    (err) => setProductModalBackendError(err),
  );
  const updateProductServiceMutation = useUpdateProductService(
    () => {
      setProductModalBackendError(null);
      setIsAddProductServiceModalOpen(false);
      setProductModalInitial(null);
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
        setProductModalInitial({
          ...productServiceShowToModalInitial(row),
          lineId: String(line.id),
        });
        setIsAddProductServiceModalOpen(true);
      } catch {
        toast.error(
          intl.formatMessage({ id: "jobs.detail.productsServicesError" }),
        );
      }
    },
    [queryClient, moduleType, jobId, intl],
  );

  const appendProductServiceImageFields = (
    formData: FormData,
    data: AddServiceProductSavePayload,
    isUpdate: boolean,
  ) => {
    const imageFile =
      data.imageFile?.file ?? data.attachments?.find((a) => a.file)?.file;
    if (isUpdate && data.remove_image) {
      formData.append("delete_image", "1");
    } else {
      formData.append("delete_image", "0");
    }
    if (imageFile) {
      formData.append("image", imageFile);
    }
  };

  const handleAddNew = (data: AddServiceProductSavePayload) => {
    const formData = new FormData();
    const hasCatalogProduct =
      data.productId != null &&
      Number.isFinite(data.productId) &&
      data.productId > 0;
    if (
      data.productId != null &&
      Number.isFinite(data.productId) &&
      data.productId > 0
    ) {
      formData.append("product_id", data.productId.toString());
    }
    if (
      !hasCatalogProduct &&
      data.is_private &&
      (data.name?.trim() ?? "") !== ""
    ) {
      formData.append("name", data.name!.trim());
      formData.append("is_private", "1");
      formData.append(
        "item_type",
        String(resolvePrivateLineItemType(data.item_type, 1)),
      );
    }
    formData.append("quantity", data.qty.toString());
    appendProductLinePricingToFormData(formData, data);
    formData.append("description", data.description);
    formData.append("title", data.title);
    formData.append("module", moduleType);
    formData.append("module_id", jobId);
    appendProductServiceImageFields(formData, data, false);
    createProductServiceMutation.mutate(
      formData as unknown as productServiceFormData,
    );
  };

  const handleUpdate = (data: AddServiceProductSavePayload) => {
    const formData = new FormData();
    const hasCatalogProduct =
      data.productId != null &&
      Number.isFinite(data.productId) &&
      data.productId > 0;
    if (
      data.productId != null &&
      Number.isFinite(data.productId) &&
      data.productId > 0
    ) {
      formData.append("product_id", data.productId.toString());
    }
    if (
      !hasCatalogProduct &&
      data.is_private &&
      (data.name?.trim() ?? "") !== ""
    ) {
      formData.append("name", data.name!.trim());
      formData.append("is_private", "1");
      formData.append(
        "item_type",
        String(resolvePrivateLineItemType(data.item_type, 1)),
      );
    }
    formData.append("quantity", data.qty.toString());
    appendProductLinePricingToFormData(formData, data);
    formData.append("description", data.description);
    formData.append("title", data.title);
    formData.append("module", moduleType);
    formData.append("module_id", jobId);
    appendProductServiceImageFields(formData, data, true);
    const lineId = editingLineItemId ?? 0;
    if (lineId <= 0) return;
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
            setEditingLineItemId(null);
            setIsAddProductServiceModalOpen(true);
          }}
          className="inline-flex! items-center! gap-1.5! rounded-lg! px-3! py-1.5! text-[13px]! font-medium!"
          style={{
            backgroundColor: "#0A0A0A",
            color: "#fff",
            border: "none",
            width: "fit-content",
          }}
        >
          <span className="flex items-center gap-[8px]">
            <AddActionPlusIcon className="text-white" />
            <span className="whitespace-nowrap">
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
        catalogParams={
          moduleType === "job"
            ? { job_id: jobId }
            : moduleType === "service_request"
              ? { service_request_id: jobId }
              : undefined
        }
        initialData={productModalInitial}
        closeModalOnSave={false}
        backendError={productModalBackendError ?? undefined}
        onClearBackendError={() => setProductModalBackendError(null)}
        onClose={() => {
          setIsAddProductServiceModalOpen(false);
          setProductModalInitial(null);
          setEditingLineItemId(null);
          setProductModalBackendError(null);
        }}
        onCreateNewProduct={handleStartCreateCatalogProduct}
        onSave={(data: AddServiceProductSavePayload) =>
          productModalInitial ? handleUpdate(data) : handleAddNew(data)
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
