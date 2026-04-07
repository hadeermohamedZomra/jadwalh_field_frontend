import {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
  useId,
} from "react";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import {
  Modal,
  SyncfusionInput,
  FieldErrorMessage,
  FormLabel,
  SyncfusionComboBox,
} from "@jadwalh-field/ui";
import type {
  ChangeEventArgs,
  FilteringEventArgs,
} from "@syncfusion/ej2-dropdowns";
import { ErrorMessage } from "@hookform/error-message";
import {
  setFormErrorsFromBackendDetailed,
  getBackendErrorMessage,
} from "@/utils/form-errors";
import type { Path } from "react-hook-form";
import { coalesceUnitPriceFromApi } from "@/utils/coalesce-unit-price";
import { useGetProductServices } from "@/services/product-service";
import type { ProductServiceItemMapped } from "@/modules/settings/components/productsServices/mappers";
import { FileUpload, type UploadedFile } from "@/components/shared";
import type {
  ProductServiceFormValues,
  AddServiceProductSavePayload,
  ProductAttachment,
} from "../types";

const MAX_IMAGES = 1;
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
/** Numeric default for markup when deriving cost from price (avoid `string` from form value typing). */
const DEFAULT_MARKUP_PERCENT = 100;

/** Map catalog product image into a single FileUpload row (URL-only, no `file` until user replaces). */
function catalogImageToUploadedFile(
  item: ProductServiceItemMapped,
): UploadedFile | null {
  const img = item.image_file;
  if (!img?.url?.trim()) return null;
  const url = img.url.trim();
  let name = img.name?.trim();
  if (!name) {
    try {
      const u = new URL(url);
      const seg = u.pathname.split("/").filter(Boolean).pop();
      name = seg || "image";
    } catch {
      name = url.split("/").pop() ?? "image";
    }
  }
  const size =
    typeof img.size === "number"
      ? img.size
      : typeof img.size === "string"
        ? img.size
        : 0;
  return {
    id: `catalog-${item.id}`,
    url,
    name,
    size,
  };
}

const DEFAULT_VALUES: ProductServiceFormValues = {
  productId: 0,
  description: "",
  qty: 0,
  unitPrice: 0,
  unitCost: undefined,
  markupPercent: DEFAULT_MARKUP_PERCENT,
  attachments: "",
};

/** Value-based key so unstable `initialData` object identity from parents does not re-run hydration. */
function initialDataHydrationKey(
  data: AddServiceProductInitialData | null | undefined,
): string {
  if (data == null) return "new";
  const att = (data.attachments ?? [])
    .map((a) => `${a.url ?? ""}\0${a.name ?? ""}`)
    .join("\x1e");
  return [
    data.productId ?? "",
    data.title,
    data.description,
    data.qty,
    data.unitPrice,
    data.unitCost ?? "",
    data.markupPercent ?? "",
    att,
  ].join("\x1f");
}

function resolveProductModalApiFieldPath(
  apiKey: string,
): Path<ProductServiceFormValues> | undefined {
  if (apiKey === "attachments" || /^attachments\.\d+$/.test(apiKey)) {
    return "attachments";
  }
  return undefined;
}

/** unitPrice = unitCost × (1 + markup/100) → derive cost for display when only price is known. */
function unitCostFromPriceAndMarkup(
  unitPrice: number,
  markupPercent: number,
): number {
  const m = 1 + markupPercent / 100;
  if (
    !Number.isFinite(unitPrice) ||
    unitPrice <= 0 ||
    !Number.isFinite(m) ||
    m <= 0
  )
    return 0;
  return Math.round((unitPrice / m) * 100) / 100;
}

/** Initial values when opening the modal for editing an existing item */
export interface AddServiceProductInitialData {
  /** Catalog id from products-and-services (preferred for restoring the dropdown). */
  productId?: number;
  title: string;
  description: string;
  qty: number;
  unitPrice: number;
  unitCost?: number;
  markupPercent?: number;
  /** Existing attachments to show in the modal (url/name; file when re-editing with new file). */
  attachments?: ProductAttachment[];
}

export interface AddServiceProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: AddServiceProductSavePayload) => void;
  /** When provided, form is pre-filled (edit mode) */
  initialData?: AddServiceProductInitialData | null;
  /** Server validation for this line item (same pattern as request NoteModal). */
  backendError?: unknown;
  onClearBackendError?: () => void;
  /**
   * When false, the modal stays open after Save; the parent should close on successful API/mutation.
   * Default true: calls `onClose()` after `onSave` (e.g. AddRequestForm adds a local line and closes).
   */
  closeModalOnSave?: boolean;
}

export function AddServiceProductModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  backendError,
  onClearBackendError,
  closeModalOnSave = true,
}: AddServiceProductModalProps) {
  const { formatMessage } = useIntl();
  const descriptionFieldId = useId();
  const descriptionTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  /** Sync mirror — updated on every keystroke; RHF/DOM can lag behind when Save runs with Syncfusion dialog teardown. */
  const descriptionMirrorRef = useRef("");
  const productFilesRef = useRef<UploadedFile[]>([]);
  const [productFiles, setProductFiles] = useState<UploadedFile[]>([]);
  const hadInitialImage = useRef(false);
  /** Avoid re-injecting catalog image after user clears attachment or when catalog refetches. */
  const catalogAttachmentHydratedRef = useRef(false);
  /** Bumps on each open so re-opening the same line still hydrates. */
  const modalSessionIdRef = useRef(0);
  const wasModalOpenRef = useRef(false);
  const lastHydrationCompositeKeyRef = useRef<string | null>(null);
  /**
   * Catalog id for which the form was hydrated (edit) or last fully applied from the picker.
   * When the combo fires `change` again for the same id (re-sync / re-select), skip
   * `applyCatalogItemToForm` so user-edited description/qty/price stay intact.
   */
  const lineHydratedCatalogIdRef = useRef<string | null>(null);
  /** True while completing a successful save — ignores combo teardown `change` events that clear RHF `title` and flash validation. */
  const modalClosingRef = useRef(false);
  /** Latest catalog row id selected in the combo (for Save pointerdown before RHF `title` catches up). */
  const selectedNameValueRef = useRef("");

  const {
    data: catalogList = [],
    isLoading: isCatalogLoading,
    isError: isCatalogError,
  } = useGetProductServices(undefined, {
    enabled: isOpen,
    useCatalogEndpoint: true,
  });

  const {
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    setError,
    clearErrors,
    trigger,
    formState: { errors },
    reset,
  } = useForm<ProductServiceFormValues>({
    defaultValues: DEFAULT_VALUES,
    reValidateMode: "onChange",
  });

  /** Syncfusion dialog Save can close the modal before RHF submit reads state — snapshot on pointer down (capture). */
  const saveClickFormSnapshotRef = useRef<ProductServiceFormValues | null>(
    null,
  );
  const getValuesRef = useRef(getValues);
  getValuesRef.current = getValues;
  const setValueRef = useRef(setValue);
  setValueRef.current = setValue;
  const catalogListRef = useRef(catalogList);
  catalogListRef.current = catalogList;

  /** Run before RHF validation/submit: keep RHF `productId` aligned with combo selection, snapshot description from DOM. */
  const prepareSaveSnapshotFromDom = useCallback(() => {
    const sel = selectedNameValueRef.current.trim();
    const item =
      catalogListRef.current.find((p) => String(p.id) === sel) ??
      catalogListRef.current.find(
        (p) => Number.isFinite(Number(p.id)) && Number(p.id) === Number(sel),
      );
    if (item) {
      setValueRef.current("productId", item.id, { shouldValidate: false });
    }
    const base = getValuesRef.current();
    const ta = descriptionTextareaRef.current;
    const desc =
      ta?.value ??
      descriptionMirrorRef.current ??
      (typeof base.description === "string" ? base.description : "");
    saveClickFormSnapshotRef.current = { ...base, description: desc };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let detached: (() => void) | undefined;
    const t = window.setTimeout(() => {
      const dlg = document.querySelector(".e-dialog.add-service-product-modal");
      if (!dlg) return;
      const footer =
        dlg.querySelector(".e-dlg-footer-content") ??
        dlg.querySelector(".e-footer-content");
      const saveBtn =
        (footer?.querySelector("button.e-primary") as HTMLElement | null) ??
        (footer?.querySelector(".e-btn.e-primary") as HTMLElement | null);
      if (!saveBtn) return;
      const onPointerDownCapture = () => prepareSaveSnapshotFromDom();
      saveBtn.addEventListener("pointerdown", onPointerDownCapture, true);
      detached = () =>
        saveBtn.removeEventListener("pointerdown", onPointerDownCapture, true);
    }, 100);
    return () => {
      window.clearTimeout(t);
      detached?.();
    };
  }, [isOpen, isCatalogLoading, prepareSaveSnapshotFromDom]);

  const comboRows = useMemo(
    () =>
      catalogList.map((item) => ({
        id: String(item.id),
        name: item.name,
        description: item.description?.trim() || undefined,
      })),
    [catalogList],
  );

  const handleCatalogComboFiltering = useCallback(
    (args: FilteringEventArgs) => {
      args.preventDefaultAction = true;
      const q = (args.text ?? "").trim().toLowerCase();
      const filtered = !q
        ? comboRows
        : comboRows.filter(
            (row) =>
              row.name.toLowerCase().includes(q) ||
              (row.description != null &&
                row.description.toLowerCase().includes(q)),
          );
      args.updateData(
        filtered as unknown as Parameters<
          NonNullable<FilteringEventArgs["updateData"]>
        >[0],
      );
    },
    [comboRows],
  );

  const [selectedNameValue, setSelectedNameValue] = useState("");
  selectedNameValueRef.current = selectedNameValue;

  const applyCatalogItemToForm = useCallback(
    (item: (typeof catalogList)[0]) => {
      const desc = item.description ?? "";
      descriptionMirrorRef.current = desc;
      setValue("description", desc);
      const price = coalesceUnitPriceFromApi(item.unit_price);
      setValue("unitPrice", price);
      const defaultQty = item.allow_quantity_selection
        ? Math.max(1, Math.round(Number(item.min_quantity) || 1))
        : 1;
      setValue("qty", defaultQty);

      const apiCost = Number(item.cost);
      const apiMarkup = Number(item.markup);
      if (apiCost > 0) {
        setValue("unitCost", apiCost);
        setValue(
          "markupPercent",
          Number.isFinite(apiMarkup) ? apiMarkup : DEFAULT_MARKUP_PERCENT,
        );
      } else if (price > 0) {
        setValue("markupPercent", DEFAULT_MARKUP_PERCENT);
        setValue(
          "unitCost",
          unitCostFromPriceAndMarkup(price, DEFAULT_MARKUP_PERCENT),
        );
      } else {
        setValue("unitCost", undefined);
        setValue("markupPercent", undefined);
      }
      clearErrors(["qty", "unitPrice"]);
    },
    [setValue, clearErrors],
  );

  const unitPriceDetailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        unitPriceDetailsRef.current &&
        !unitPriceDetailsRef.current.contains(e.target as Node)
      ) {
        unitPriceDetailsRef.current.removeAttribute("open");
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const qty = watch("qty") ?? 0;
  const unitPrice = watch("unitPrice") ?? 0;
  const unitCost = watch("unitCost");
  const markupPercent = watch("markupPercent");
  const total = Number(qty) * Number(unitPrice);

  useEffect(() => {
    const cost = unitCost != null && unitCost !== "" ? Number(unitCost) : NaN;
    const markup =
      markupPercent != null && markupPercent !== ""
        ? Number(markupPercent)
        : NaN;
    if (Number.isNaN(cost) || cost < 0) return;
    const computed =
      Math.round(cost * (1 + (Number.isNaN(markup) ? 0 : markup) / 100) * 100) /
      100;
    setValue("unitPrice", computed, {
      shouldValidate: true,
      shouldDirty: true,
    });
    if (computed > 0) clearErrors("unitPrice");
    void trigger("qty");
  }, [unitCost, markupPercent, setValue, clearErrors, trigger]);

  useEffect(() => {
    productFilesRef.current = productFiles;
  }, [productFiles]);

  useEffect(() => {
    if (!isOpen) {
      /**
       * Do not `reset()` or clear combo/files here. Closing the Syncfusion dialog can run in the same
       * gesture as Save; clearing state in this effect races `handleSubmit` and re-triggers validation
       * on empty fields. Reset only when the modal opens (`isOpen` true) below.
       */
      wasModalOpenRef.current = false;
      lastHydrationCompositeKeyRef.current = null;
      catalogAttachmentHydratedRef.current = false;
      lineHydratedCatalogIdRef.current = null;
      modalClosingRef.current = false;
      saveClickFormSnapshotRef.current = null;
      return;
    }

    const opening = !wasModalOpenRef.current;
    wasModalOpenRef.current = true;
    if (opening) {
      modalSessionIdRef.current += 1;
    }

    const compositeKey = `${modalSessionIdRef.current}\x1e${initialDataHydrationKey(initialData)}`;
    if (lastHydrationCompositeKeyRef.current === compositeKey) {
      return;
    }
    lastHydrationCompositeKeyRef.current = compositeKey;

    if (initialData) {
      modalClosingRef.current = false;
      const price = initialData.unitPrice;
      const atts = initialData.attachments ?? [];
      hadInitialImage.current = atts.length > 0;
      const hasExplicitCost =
        initialData.unitCost != null && Number.isFinite(initialData.unitCost);
      const hasExplicitMarkup =
        initialData.markupPercent != null &&
        Number.isFinite(initialData.markupPercent);
      const descInit = initialData.description ?? "";
      descriptionMirrorRef.current = descInit;
      reset({
        productId: initialData.productId ?? 0,
        description: descInit,
        qty: initialData.qty,
        unitPrice: price,
        unitCost: hasExplicitCost
          ? Number(initialData.unitCost)
          : price > 0
            ? unitCostFromPriceAndMarkup(
                price,
                hasExplicitMarkup
                  ? Number(initialData.markupPercent)
                  : DEFAULT_MARKUP_PERCENT,
              )
            : undefined,
        markupPercent: hasExplicitMarkup
          ? Number(initialData.markupPercent)
          : price > 0
            ? DEFAULT_MARKUP_PERCENT
            : undefined,
        attachments: "",
      });
      const pid =
        initialData.productId != null ? String(initialData.productId) : "";
      setSelectedNameValue(pid);
      lineHydratedCatalogIdRef.current = pid || null;
      setProductFiles(
        atts.map((a, i) => ({
          id: `existing-${i}`,
          url: a.url,
          name: a.name,
          size:
            typeof a.size === "number" || typeof a.size === "string"
              ? a.size
              : a.file instanceof File
                ? a.file.size
                : 0,
          file: a.file,
        })),
      );
    } else {
      modalClosingRef.current = false;
      hadInitialImage.current = false;
      lineHydratedCatalogIdRef.current = null;
      descriptionMirrorRef.current = "";
      reset(DEFAULT_VALUES);
      setProductFiles([]);
      setSelectedNameValue("");
    }
  }, [isOpen, reset, initialData]);

  /** When catalog loads after edit open, bind dropdown to productId or name match. */
  useEffect(() => {
    if (!isOpen || !initialData || catalogList.length === 0) return;
    if (initialData.productId != null) {
      const pid = String(initialData.productId);
      setSelectedNameValue(pid);
      lineHydratedCatalogIdRef.current = pid;
      const row = catalogList.find((p) => String(p.id) === pid);
      if (row) setValue("productId", row.id);
      return;
    }
    if (initialData.title?.trim()) {
      const match = catalogList.find((p) => p.name === initialData.title);
      if (match) {
        const idStr = String(match.id);
        setSelectedNameValue(idStr);
        lineHydratedCatalogIdRef.current = idStr;
        const nid = Number(match.id);
        setValue("productId", Number.isFinite(nid) ? nid : 0);
      }
    }
  }, [isOpen, initialData, catalogList, setValue]);

  /** Edit mode: no saved attachments → show catalog product image in FileUpload once when list loads. */
  useEffect(() => {
    if (!isOpen || !initialData || catalogList.length === 0) return;
    if (catalogAttachmentHydratedRef.current) return;
    const atts = initialData.attachments ?? [];
    if (atts.length > 0) {
      catalogAttachmentHydratedRef.current = true;
      return;
    }
    const pid = initialData.productId;
    const item =
      pid != null
        ? catalogList.find((p) => p.id === pid)
        : initialData.title?.trim()
          ? catalogList.find((p) => p.name === initialData.title)
          : undefined;
    const uploaded = item ? catalogImageToUploadedFile(item) : null;
    if (uploaded) {
      setProductFiles([uploaded]);
      hadInitialImage.current = true;
    }
    catalogAttachmentHydratedRef.current = true;
  }, [isOpen, initialData, catalogList]);

  useEffect(() => {
    return () => {
      productFilesRef.current.forEach((item) => {
        if (item.file != null && item.url?.startsWith?.("blob:")) {
          URL.revokeObjectURL(item.url);
        }
      });
      productFilesRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !backendError) return;
    queueMicrotask(() => {
      const { applied, unmappedMessages } =
        setFormErrorsFromBackendDetailed<ProductServiceFormValues>({
          error: backendError,
          setError,
          skipUnmappedFields: true,
          fieldMap: {
            productId: "productId",
            description: "description",
            qty: "qty",
            unitPrice: "unitPrice",
            quantity: "qty",
            unit_price: "unitPrice",
            unit_Price: "unitPrice",
            product_id: "productId",
            unit_cost: "unitCost",
            mark_up: "markupPercent",
            markup: "markupPercent",
            total: "unitPrice",
            attachments: "attachments",
          },
          fieldKeyResolver: resolveProductModalApiFieldPath,
        });
      unmappedMessages.forEach((msg) => toast.error(msg));
      if (!applied && unmappedMessages.length === 0) {
        const fallbackMessage = getBackendErrorMessage(backendError);
        if (fallbackMessage) toast.error(fallbackMessage);
      }
      onClearBackendError?.();
    });
  }, [isOpen, backendError, onClearBackendError, setError]);

  const handleSave = (submitted: ProductServiceFormValues) => {
    const snap = saveClickFormSnapshotRef.current;
    saveClickFormSnapshotRef.current = null;
    const base = snap ?? submitted;
    const desc =
      descriptionTextareaRef.current?.value ??
      descriptionMirrorRef.current ??
      (typeof base.description === "string" ? base.description : "") ??
      (typeof submitted.description === "string" ? submitted.description : "");
    const data: ProductServiceFormValues = { ...base, description: desc };

    const productId = Number.parseInt(selectedNameValue, 10);
    if (!Number.isFinite(productId) || productId <= 0) {
      setError("productId", {
        type: "validate",
        message: formatMessage({
          id: "addRequest.addServiceProduct.selectFromCatalog",
        }),
      });
      return;
    }

    const q = Number(data.qty);
    const p = Number(data.unitPrice);
    if (!Number.isFinite(q) || q < 0) {
      setError("qty", {
        type: "validate",
        message: formatMessage({
          id: "addRequest.addServiceProduct.validation.qtyMin",
        }),
      });
      return;
    }
    if (!Number.isFinite(p) || p < 0) {
      setError("unitPrice", {
        type: "validate",
        message: formatMessage({
          id: "addRequest.addServiceProduct.validation.unitPriceMin",
        }),
      });
      return;
    }

    const isEditLine = !!initialData;
    const firstFile = productFiles[0];
    const hasNewFile = firstFile?.file instanceof File;
    const hasDisplayableImage = productFiles.some(
      (f) =>
        f.file instanceof File ||
        (typeof f.url === "string" && f.url.trim().length > 0),
    );

    let imageFile: AddServiceProductSavePayload["imageFile"];
    let remove_image: boolean | undefined;

    if (isEditLine) {
      if (hasNewFile && firstFile.file) {
        imageFile = { file: firstFile.file, url: firstFile.url };
        if (hadInitialImage.current) {
          remove_image = true;
        }
      } else if (hadInitialImage.current && !hasDisplayableImage) {
        remove_image = true;
      }
    } else if (hasNewFile && firstFile.file) {
      imageFile = { file: firstFile.file, url: firstFile.url };
    }

    const attachments: AddServiceProductSavePayload["attachments"] =
      productFiles
        .map((f) => ({
          id: f.id,
          url: f.url,
          name: f.name || (f.file?.name ?? "file"),
          size:
            f.file instanceof File
              ? f.file.size
              : typeof f.size === "number" || typeof f.size === "string"
                ? f.size
                : undefined,
          file: f.file,
        }))
        .filter((a) => a.url.length > 0);
    const catalogRow =
      catalogList.find((p) => String(p.id) === String(selectedNameValue)) ??
      catalogList.find(
        (p) =>
          Number.isFinite(Number(p.id)) &&
          Number(p.id) === Number(selectedNameValue),
      );
    let resolvedTitle = data.productId?.toString() || catalogRow?.name?.trim() || "";
    if (
      !resolvedTitle &&
      initialData &&
      String(initialData.productId ?? "") === selectedNameValue
    ) {
      resolvedTitle = initialData.title?.trim() ?? "";
    }
    if (!resolvedTitle.trim()) {
      setError("productId", {
        type: "validate",
        message: formatMessage({
          id: "addRequest.addServiceProduct.selectFromCatalog",
        }),
      });
      return;
    }

    if (closeModalOnSave) {
      modalClosingRef.current = true;
    }
    clearErrors("productId");

    const payload: AddServiceProductSavePayload = {
      productId,
      title: resolvedTitle,
      description: desc,
      qty: Number(data.qty) || 0,
      unitPrice: Number(data.unitPrice) || 0,
      unitCost: data.unitCost != null ? Number(data.unitCost) : undefined,
      markupPercent:
        data.markupPercent != null ? Number(data.markupPercent) : undefined,
      ...(imageFile ? { imageFile } : {}),
      ...(remove_image ? { remove_image: true } : {}),
      attachments: attachments.length > 0 ? attachments : undefined,
    };
    onSave(payload);
    if (closeModalOnSave) {
      onClose();
    }
  };

  const catalogBlocked =
    isCatalogLoading || isCatalogError || catalogList.length === 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: "addRequest.addServiceProduct.modalTitle" })}
      maxWidth="520px"
      className="add-service-product-modal"
      contentClassName="bg-white"
      closeButtonLabel={formatMessage({
        id: "addRequest.addServiceProduct.close",
      })}
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: formatMessage({
              id: "addRequest.addServiceProduct.cancel",
            }),
          },
        },
        {
          click: () => {
            prepareSaveSnapshotFromDom();
            void handleSubmit(handleSave)();
          },
          buttonModel: {
            isPrimary: true,
            content: formatMessage({ id: "addRequest.addServiceProduct.save" }),
          },
        },
      ]}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => e.preventDefault()}
      >
        {isCatalogLoading && (
          <p className="text-sm text-(--color-text-secondary)">
            {formatMessage({
              id: "addRequest.addServiceProduct.catalogLoading",
            })}
          </p>
        )}
        {isCatalogError && (
          <p className="text-sm text-red-600">
            {formatMessage({ id: "addRequest.addServiceProduct.catalogError" })}
          </p>
        )}
        {!isCatalogLoading && !isCatalogError && catalogList.length === 0 && (
          <p className="text-sm text-(--color-text-secondary)">
            {formatMessage({ id: "addRequest.addServiceProduct.catalogEmpty" })}
          </p>
        )}
        <div className="flex flex-col gap-0">
          <Controller
            name="productId"
            control={control}
            rules={{
              /**
               * Validate catalog selection by id, not the `title` string alone — RHF `title` can lag
               * the combo or clear on dialog teardown; `required` on name caused false errors on Save.
               */
              validate: () => {
                if (modalClosingRef.current) return true;
                const sel = selectedNameValueRef.current.trim();
                const pid = Number.parseInt(sel, 10);
                if (!Number.isFinite(pid) || pid <= 0) {
                  return formatMessage({
                    id: "addRequest.addServiceProduct.selectFromCatalog",
                  });
                }
                const list = catalogListRef.current;
                const row =
                  list.find((p) => String(p.id) === sel) ??
                  list.find(
                    (p) =>
                      Number.isFinite(Number(p.id)) && Number(p.id) === pid,
                  );
                if (!row) {
                  return formatMessage({
                    id: "addRequest.addServiceProduct.selectFromCatalog",
                  });
                }
                return true;
              },
            }}
            render={({ field }) => (
              <SyncfusionComboBox
                key={`${initialDataHydrationKey(initialData)}-${comboRows.length}`}
                id="add-service-name"
                label={formatMessage({
                  id: "addRequest.addServiceProduct.name",
                })}
                placeholder={formatMessage({
                  id: "addRequest.addServiceProduct.namePlaceholder",
                })}
                dataSource={comboRows}
                fields={{ value: "id", text: "name" }}
                value={selectedNameValue || null}
                error={!!errors.productId}
                disabled={catalogBlocked}
                zIndex={10_000_000}
                allowFiltering
                allowCustom={false}
                filtering={handleCatalogComboFiltering}
                itemTemplate={(data: {
                  name: string;
                  description?: string;
                }) => (
                  <div className="py-1 text-start">
                    <div className="text-[14px] font-normal leading-5 text-foreground">
                      {data.name}
                    </div>
                    {data.description ? (
                      <div className="mt-0.5 line-clamp-2 text-[12px] font-normal leading-4 text-label">
                        {data.description}
                      </div>
                    ) : null}
                  </div>
                )}
                change={(e: ChangeEventArgs) => {
                  if (modalClosingRef.current) return;
                  const v = e.value;
                  if (v == null || v === "") {
                    setSelectedNameValue("");
                    lineHydratedCatalogIdRef.current = null;
                    field.onChange(0);
                    setProductFiles([]);
                    clearErrors("attachments");
                    return;
                  }
                  // ComboBox sometimes emits `text` (name) as `value` after bind/filter; always resolve to catalog id.
                  const item =
                    catalogList.find((p) => String(p.id) === String(v)) ??
                    catalogList.find(
                      (p) =>
                        Number.isFinite(Number(p.id)) &&
                        Number(p.id) === Number(v),
                    ) ??
                    catalogList.find((p) => p.name === String(v));
                  if (!item) {
                    setSelectedNameValue("");
                    lineHydratedCatalogIdRef.current = null;
                    field.onChange("");
                    setProductFiles([]);
                    clearErrors("attachments");
                    return;
                  }
                  const resolvedId = String(item.id);
                  setSelectedNameValue(resolvedId);
                  field.onChange(item.name);

                  if (lineHydratedCatalogIdRef.current === resolvedId) {
                    return;
                  }

                  // Programmatic value sync must not overwrite line-item fields from edit `initialData`.
                  if (!e.isInteracted) {
                    lineHydratedCatalogIdRef.current = resolvedId;
                    return;
                  }

                  lineHydratedCatalogIdRef.current = resolvedId;
                  applyCatalogItemToForm(item);
                  const uploaded = catalogImageToUploadedFile(item);
                  setProductFiles(uploaded ? [uploaded] : []);
                  clearErrors("attachments");
                }}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="productId"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        <div>
          <FormLabel htmlFor={descriptionFieldId}>
            {formatMessage({ id: "addRequest.addServiceProduct.description" })}
          </FormLabel>
          <Controller
            name="description"
            control={control}
            render={({ field }) => {
              const { ref: fieldRef, onChange, onBlur, name, value } = field;
              return (
                <div
                  className={`overflow-hidden rounded-lg border bg-[#F9FAFB] shadow-sm ${
                    errors.description
                      ? "border-red-400 focus-within:border-red-500"
                      : "border-[#D1D5DB] focus-within:border-[#060606]"
                  }`}
                >
                  <textarea
                    id={descriptionFieldId}
                    name={name}
                    ref={(node) => {
                      descriptionTextareaRef.current = node;
                      fieldRef(node);
                    }}
                    onBlur={onBlur}
                    value={value ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      descriptionMirrorRef.current = v;
                      onChange(v);
                    }}
                    rows={3}
                    maxLength={500}
                    aria-invalid={!!errors.description}
                    className="h-[80px] min-h-[80px] max-h-[80px] w-full shrink-0 resize-none overflow-y-auto [field-sizing:fixed] border-0 bg-transparent px-3 py-3 text-sm text-(--color-text-primary) outline-none focus:ring-0"
                  />
                </div>
              );
            }}
          />
          <ErrorMessage
            errors={errors}
            name="description"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        <div>
          <div className="mb-2 text-sm font-medium text-(--color-text-primary)">
            {formatMessage({ id: "addRequest.addServiceProduct.pricing" })}
          </div>
          <div className="add-service-pricing-grid grid grid-cols-3 gap-2">
            <Controller
              name="qty"
              control={control}
              rules={{
                validate: (value) => {
                  const q = Number(value);
                  if (!Number.isFinite(q) || q < 0) {
                    return formatMessage({
                      id: "addRequest.addServiceProduct.validation.qtyMin",
                    });
                  }
                  return true;
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="add-service-qty"
                  type="number"
                  label={formatMessage({
                    id: "addRequest.addServiceProduct.qty",
                  })}
                  value={field.value === 0 ? "" : String(field.value)}
                  change={(e: { value?: string }) => {
                    const v = (e as { value?: string })?.value;
                    field.onChange(v === "" || v == null ? 0 : Number(v) || 0);
                    clearErrors("qty");
                    void trigger("unitPrice");
                  }}
                  error={!!errors.qty}
                />
              )}
            />
            <div className="relative flex flex-col gap-1">
              <FormLabel htmlFor="add-service-unit-price" className="mb-0!">
                {formatMessage({
                  id: "addRequest.addServiceProduct.unitPrice",
                })}
              </FormLabel>
              <details
                ref={unitPriceDetailsRef}
                className="unit-price-details group"
              >
                <summary
                  className={`box-border flex h-[38px] min-h-[38px] w-full cursor-pointer list-none items-center justify-between gap-2 rounded border bg-[#F9FAFB] px-3 text-left text-sm leading-5 text-label outline-none hover:border-[#9ca3af] focus:bg-[#F9FAFB] [&::-webkit-details-marker]:hidden ${
                    errors.unitPrice || errors.qty
                      ? "border-red-400 focus:border-red-500"
                      : "border-border focus:border-[#060606]"
                  }`}
                >
                  <span className={unitPrice > 0 ? "" : "text-[#9ca3af]"}>
                    {unitPrice > 0 ? String(unitPrice) : "0"}
                  </span>
                  <svg
                    className="shrink-0 w-4 h-4 text-muted transition-transform group-open:rotate-180"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </summary>
                <div className="absolute z-50 mt-1 left-0 right-0 rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-3 shadow-lg">
                  <Controller
                    name="unitCost"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionInput
                        id="add-service-unit-cost"
                        type="number"
                        label={formatMessage({
                          id: "addRequest.addServiceProduct.unitCost",
                        })}
                        value={
                          field.value == null || field.value === ""
                            ? ""
                            : String(field.value)
                        }
                        change={(e: { value?: string }) => {
                          field.onChange(
                            (e as { value?: string })?.value ?? "",
                          );
                          clearErrors("unitPrice");
                        }}
                        error={!!errors.unitCost}
                      />
                    )}
                  />
                  <Controller
                    name="markupPercent"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionInput
                        id="add-service-markup"
                        type="number"
                        label={formatMessage({
                          id: "addRequest.addServiceProduct.markupPercent",
                        })}
                        value={
                          field.value == null || field.value === ""
                            ? ""
                            : String(field.value)
                        }
                        change={(e: { value?: string }) => {
                          field.onChange(
                            (e as { value?: string })?.value ?? "",
                          );
                          clearErrors("unitPrice");
                        }}
                        error={!!errors.markupPercent}
                      />
                    )}
                  />
                  <p className="wrap-break-word text-xs leading-snug text-(--color-text-muted)">
                    {formatMessage({
                      id: "addRequest.addServiceProduct.calculationsDisclaimer",
                    })}
                  </p>
                </div>
              </details>
            </div>
            <div className="flex flex-col gap-1">
              <FormLabel className="mb-0!">
                {formatMessage({ id: "addRequest.addServiceProduct.total" })}
              </FormLabel>
              <div
                className={`flex h-[38px] min-h-[38px] items-center rounded border bg-[#F9FAFB] px-3 text-sm text-(--color-text-primary) ${
                  errors.unitPrice || errors.qty
                    ? "border-red-400"
                    : "border-[#D1D5DB]"
                }`}
              >
                {Number.isNaN(total) ? "\u2014" : total.toFixed(2)}
              </div>
            </div>
          </div>
          <Controller
            name="unitPrice"
            control={control}
            rules={{
              validate: (value) => {
                const p = Number(value);
                if (!Number.isFinite(p) || p < 0) {
                  return formatMessage({
                    id: "addRequest.addServiceProduct.validation.unitPriceMin",
                  });
                }
                return true;
              },
            }}
            render={({ field }) => (
              <input
                type="hidden"
                name={field.name}
                ref={field.ref}
                value={
                  field.value === undefined || field.value === null
                    ? ""
                    : String(field.value)
                }
                onChange={(e) => {
                  const raw = e.target.value;
                  const n = raw === "" ? 0 : Number(raw);
                  field.onChange(Number.isFinite(n) ? n : 0);
                }}
                onBlur={field.onBlur}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="qty"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="unitPrice"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="unitCost"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="markupPercent"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        <Controller name="attachments" control={control} render={() => <></>} />
        <div
          className={
            errors.attachments
              ? "rounded-lg border border-red-400 p-1"
              : undefined
          }
        >
          <FileUpload
            title={formatMessage({
              id: "addRequest.addServiceProduct.attachmentsForProduct",
            })}
            maxFiles={MAX_IMAGES}
            maxFileSize={MAX_FILE_SIZE}
            allowedTypes={["image"]}
            imageExtensionOnly
            value={productFiles}
            onChange={(files) => {
              setProductFiles(files);
              clearErrors("attachments");
            }}
            dropZoneClassName="border-dashed-lg"
            hideBrowseWhenFull
          />
        </div>
        <ErrorMessage
          errors={errors}
          name="attachments"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />
      </form>
    </Modal>
  );
}
