import { useCallback, useState } from "react";
import { useIntl } from "react-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import type { IntlShape } from "react-intl";
import {
  HiOutlineEllipsisHorizontal,
  HiMiniPlus,
  HiOutlinePaperClip,
} from "react-icons/hi2";
import {
  DeleteConfirmationModal,
  DropdownMenu,
  SyncfusionButton,
} from "@jadwalh-field/ui";
import type { JobProductLineItem } from "@/modules/jobs/types";
import {
  useCreateProductService,
  useUpdateProductService,
  useGetProductsAndServices,
  useDeleteProductService,
  globalService,
} from "@/services/global-service";
import {
  AddServiceProductModal,
  type AddServiceProductInitialData,
} from "@/modules/requests/components/productService/AddServiceProductModal";
import type {
  AddServiceProductSavePayload,
  productServiceFormData,
} from "@/modules/requests/components/types";
import { productServiceShowToModalInitial } from "./jobLineToModalInitial";
import { ProductServiceTabSkeleton } from "./productServiceSkeleton";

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
    data.unitCost != null && data.unitCost !== ""
      ? Number(data.unitCost)
      : Number.NaN;
  const mk =
    data.markupPercent != null && data.markupPercent !== ""
      ? Number(data.markupPercent)
      : Number.NaN;
  formData.append("unit_price", unitPriceStr);
  formData.append(
    "unit_cost",
    Number.isFinite(uc) ? String(uc) : "0",
  );
  formData.append(
    "markup",
    Number.isFinite(mk) ? String(mk) : "0",
  );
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
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[13px] font-semibold leading-snug text-gray-900">
              <span>{line.name}</span>
              <span className="ms-1 font-normal text-[12px] text-[#9CA3AF]">
                x{line.quantity}
              </span>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-start gap-2">
          <span className="text-[13px] font-bold tabular-nums text-gray-900">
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

      <div>
        <p className="text-[12px] leading-snug text-[#6B7280]">
          <span className="font-medium text-gray-700">
            {intl.formatMessage({ id: "jobs.detail.productLineCost" })}
          </span>{" "}
          <span className="tabular-nums">{costStr}</span>
        </p>
        <p className="text-[12px] leading-snug text-[#6B7280]">
          <span className="font-medium text-gray-700">
            {intl.formatMessage({ id: "jobs.detail.productLinePrice" })}
          </span>{" "}
          <span className="tabular-nums">{priceStr}</span>
        </p>
      </div>

      {line.attachments.length > 0 ? (
        <div className="mt-3 flex flex-col gap-1.5 border-t border-[#F3F4F6] pt-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#9CA3AF]">
            {intl.formatMessage({ id: "jobs.detail.productLineAttachments" })}
          </p>
          <ul className="flex flex-col gap-1.5">
            {line.attachments.map((att) => (
              <li key={att.id}>
                <a
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-1.5 text-[12px] font-medium text-[#5B4CF5] hover:underline"
                >
                  <HiOutlinePaperClip
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden
                  />
                  <span className="min-w-0 truncate">{att.name}</span>
                  {att.size ? (
                    <span className="shrink-0 text-[11px] text-[#9CA3AF]">
                      ({att.size})
                    </span>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ProductLineList({
  lines,
  onEditLine,
  onDeleteLine,
}: {
  lines: JobProductLineItem[];
  onEditLine: (line: JobProductLineItem) => void;
  onDeleteLine: (id: number) => void;
}) {
  const intl = useIntl();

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
    <div className="flex max-h-[min(560px,65vh)] min-h-0 flex-col gap-3 overflow-y-auto pr-0.5">
      {lines.map((line) => (
        <ProductLineCard
          key={line.id}
          line={line}
          onEdit={onEditLine}
          onDelete={onDeleteLine}
        />
      ))}
    </div>
  );
}

export function JobProductServiceList({
  lines,
  onEditLine,
  onDeleteLine,
}: {
  lines: JobProductLineItem[];
  onEditLine: (line: JobProductLineItem) => void;
  onDeleteLine: (id: number) => void;
}) {
  const intl = useIntl();
  return lines.length > 0 ? (
    <ProductLineList
      lines={lines}
      onEditLine={onEditLine}
      onDeleteLine={onDeleteLine}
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

  const {
    data: lines,
    isPending,
    isError,
    isLoading,
  } = useGetProductsAndServices(moduleType, jobId);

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
  const deleteProductServiceMutation = useDeleteProductService(() => {
    setIsDeleteConfirmationModalOpen(false);
    setDeletedProductServiceId(null);
  });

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
    } else {
      formData.append("image", "");
    }
  };

  const handleAddNew = (data: AddServiceProductSavePayload) => {
    const formData = new FormData();
    formData.append("product_id", data.productId.toString());
    formData.append("quantity", data.qty.toString());
    appendProductLinePricingToFormData(formData, data);
    formData.append("description", data.description);
    formData.append("title", data.title);
    formData.append(
      "module",
      moduleType as "client" | "service_request" | "job",
    );
    formData.append("module_id", jobId);
    appendProductServiceImageFields(formData, data, false);
    createProductServiceMutation.mutate(
      formData as unknown as productServiceFormData,
    );
  };

  const handleUpdate = (data: AddServiceProductSavePayload) => {
    const formData = new FormData();
    formData.append("product_id", data.productId.toString());
    formData.append("quantity", data.qty.toString());
    appendProductLinePricingToFormData(formData, data);
    formData.append("description", data.description);
    formData.append("title", data.title);
    formData.append(
      "module",
      moduleType as "client" | "service_request" | "job",
    );
    formData.append("module_id", jobId);
    appendProductServiceImageFields(formData, data, true);
    const lineId = editingLineItemId ?? 0;
    if (lineId <= 0) return;
    updateProductServiceMutation.mutate({
      productId: lineId,
      payload: formData as unknown as productServiceFormData,
    });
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
          <span className="flex items-center gap-2">
            <HiMiniPlus className="h-4 w-4 shrink-0 text-white" aria-hidden />
            <span className="whitespace-nowrap">
              {intl.formatMessage({ id: "jobs.detail.addNew" })}
            </span>
          </span>
        </SyncfusionButton>
      </div>
      {isPending || (isLoading && <ProductServiceTabSkeleton />)}
      {!isPending && !isLoading && !isError && (
        <JobProductServiceList
          lines={lines ?? []}
          onEditLine={(line) => {
            void openEditLineFromShowEndpoint(line);
          }}
          onDeleteLine={(id) => {
            setDeletedProductServiceId(id);
            setIsDeleteConfirmationModalOpen(true);
          }}
        />
      )}

      <AddServiceProductModal
        isOpen={isAddProductServiceModalOpen}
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
        onSave={(data: AddServiceProductSavePayload) =>
          productModalInitial ? handleUpdate(data) : handleAddNew(data)
        }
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
