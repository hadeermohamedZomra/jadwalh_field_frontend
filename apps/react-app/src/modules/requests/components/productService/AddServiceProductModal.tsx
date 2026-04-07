import {
  useEffect,
  useLayoutEffect,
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

/**
 * Key for “should we run `reset()` from `initialData` again in this modal session?”
 * Must NOT include fields the user edits in the modal (description, qty, unitPrice, unitCost,
 * markupPercent): the parent often passes a new `initialData` object each render; if those
 * values were in the key, any parent update would change the key, re-run hydration, and wipe
 * in-progress edits. Line total stays correct because it is `qty × unitPrice` from RHF state only.
 */
function initialDataHydrationKey(
  data: AddServiceProductInitialData | null | undefined,
): string {
  if (data == null) return "new";
  const att = (data.attachments ?? [])
    .map((a) => `${a.url ?? ""}\0${a.name ?? ""}`)
    .join("\x1e");
  const line = (data.lineId ?? "").trim();
  if (line !== "") {
    return `line:${line}\x1f${data.productId ?? ""}\x1f${att}`;
  }
  return [data.productId ?? "", data.title, att].join("\x1f");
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

/** Prefer live textarea `.value` at save (teardown-safe); then modal query if ref is gone. */
function readDescriptionFromLiveDom(textareaRef: {
  current: HTMLTextAreaElement | null;
}): string | undefined {
  const el = textareaRef.current;
  if (el) return el.value;
  const root = document.querySelector(".e-dialog.add-service-product-modal");
  const ta = root?.querySelector<HTMLTextAreaElement>(
    'textarea[name="description"]',
  );
  if (ta) return ta.value;
  return undefined;
}

/** DOM first (see `readDescriptionFromLiveDom`); then mirror/RHF with `??` so `""` is kept. */
function resolveDescriptionForSave(
  textareaRef: { current: HTMLTextAreaElement | null },
  mirrorRef: { current: string },
  ...rfhFallbacks: (string | undefined)[]
): string {
  const dom = readDescriptionFromLiveDom(textareaRef);
  if (dom !== undefined) return dom;
  return (
    mirrorRef.current ??
    rfhFallbacks.reduce<string | undefined>(
      (acc, s) => acc ?? (typeof s === "string" ? s : undefined),
      undefined,
    ) ??
    ""
  );
}

/** Initial values when opening the modal for editing an existing item */
export interface AddServiceProductInitialData {
  /**
   * Stable id for this row (e.g. `ProductServiceItem.id` on request/job forms). Used only to
   * tell hydration apart when catalog product + title match; omit when not available (e.g. some job flows).
   */
  lineId?: string;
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
  /** `defaultValue` for the description textarea; read on mount only (paired with `descriptionTextareaRevision`). */
  const descriptionDefaultValueRef = useRef("");
  /** Bump on each hydration `reset()` so the description field remounts with the right uncontrolled default. */
  const [descriptionTextareaRevision, setDescriptionTextareaRevision] =
    useState(0);
  /** Mirrors the description textarea; used for save fallbacks if the ref is detached during dialog close. */
  const descriptionMirrorRef = useRef("");
  /** RHF `isDirty` can miss some paths; use explicit touches for same-catalog re-apply guards. */
  const descriptionUserTouchedRef = useRef(false);
  const qtyUserTouchedRef = useRef(false);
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
  /**
   * Last catalog product id fully applied to the form (hydration, bind, or combo). Used to ignore
   * redundant applies that would reset description/qty to API defaults while the user is editing.
   */
  const lastAppliedCatalogItemIdRef = useRef<string | null>(null);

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
    formState,
    reset,
  } = useForm<ProductServiceFormValues>({
    defaultValues: DEFAULT_VALUES,
    reValidateMode: "onChange",
  });
  const { errors } = formState;

  /**
   * Parents usually pass a new `initialData` object every render. If the hydration effect
   * depends on `initialData` by reference, it re-runs constantly; combined with Syncfusion
   * combo re-binding, that can `reset()` the form and snap description/qty back to props.
   * This key changes only when the stable identity fields actually change.
   */
  const stableHydrationDataKey = useMemo(
    () => initialDataHydrationKey(initialData),
    [
      initialData == null,
      initialData?.lineId,
      initialData?.productId,
      initialData?.title,
      JSON.stringify(
        (initialData?.attachments ?? []).map((a) => ({
          url: a.url ?? "",
          name: a.name ?? "",
        })),
      ),
    ],
  );

  const editCatalogProductId = initialData?.productId ?? null;
  const editLineTitle = (initialData?.title ?? "").trim();

  /** Snapshot on Save pointerdown so values (esp. description from DOM) survive dialog-close races. */
  const saveClickFormSnapshotRef = useRef<ProductServiceFormValues | null>(
    null,
  );
  const getValuesRef = useRef(getValues);
  getValuesRef.current = getValues;
  const catalogListRef = useRef(catalogList);
  catalogListRef.current = catalogList;

  /** Run on Save pointerdown (capture) and again on Save click before `handleSubmit`. */
  const prepareSaveSnapshotFromDom = useCallback(() => {
    const base = getValuesRef.current();
    const desc = resolveDescriptionForSave(
      descriptionTextareaRef,
      descriptionMirrorRef,
      base.description,
    );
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
      const idStr = String(item.id);
      const catalogDesc = item.description ?? "";
      const catalogDescTrim = catalogDesc.trim();
      const currentDesc = (getValues("description") ?? "").trim();
      const descDiffersFromCatalog = currentDesc !== catalogDescTrim;

      if (
        lastAppliedCatalogItemIdRef.current != null &&
        lastAppliedCatalogItemIdRef.current !== idStr
      ) {
        descriptionUserTouchedRef.current = false;
        qtyUserTouchedRef.current = false;
      }

      const sameHydratedLine = lineHydratedCatalogIdRef.current === idStr;
      const sameAppliedId = lastAppliedCatalogItemIdRef.current === idStr;
      if (
        (sameHydratedLine &&
          (descriptionUserTouchedRef.current || qtyUserTouchedRef.current)) ||
        (sameAppliedId &&
          (descriptionUserTouchedRef.current ||
            qtyUserTouchedRef.current ||
            descDiffersFromCatalog))
      ) {
        lastAppliedCatalogItemIdRef.current = idStr;
        return;
      }

      descriptionMirrorRef.current = catalogDesc;
      setValue("description", catalogDesc);
      queueMicrotask(() => {
        const el = descriptionTextareaRef.current;
        if (el) el.value = catalogDesc;
      });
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
      lastAppliedCatalogItemIdRef.current = idStr;
    },
    [setValue, clearErrors, getValues],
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

  /** Layout flush: hydrate `reset()` and remount uncontrolled description before paint. */
  useLayoutEffect(() => {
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
      lastAppliedCatalogItemIdRef.current = null;
      modalClosingRef.current = false;
      saveClickFormSnapshotRef.current = null;
      return;
    }

    const opening = !wasModalOpenRef.current;
    wasModalOpenRef.current = true;
    if (opening) {
      modalSessionIdRef.current += 1;
    }

    const compositeKey = `${modalSessionIdRef.current}\x1e${stableHydrationDataKey}`;
    if (lastHydrationCompositeKeyRef.current === compositeKey) {
      return;
    }
    lastHydrationCompositeKeyRef.current = compositeKey;

    if (initialData) {
      modalClosingRef.current = false;
      descriptionUserTouchedRef.current = false;
      qtyUserTouchedRef.current = false;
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
      descriptionDefaultValueRef.current = descInit;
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
      lastAppliedCatalogItemIdRef.current = pid || null;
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
      lastAppliedCatalogItemIdRef.current = null;
      descriptionMirrorRef.current = "";
      descriptionDefaultValueRef.current = "";
      descriptionUserTouchedRef.current = false;
      qtyUserTouchedRef.current = false;
      reset(DEFAULT_VALUES);
      setProductFiles([]);
      setSelectedNameValue("");
    }
    setDescriptionTextareaRevision((n) => n + 1);
    // `initialData` intentionally read from closure — deps use `stableHydrationDataKey` so parent
    // re-renders with a new object reference do not re-fire `reset()`.
  }, [isOpen, reset, stableHydrationDataKey]);

  /** Native `input` — reliable inside Syncfusion Dialog where React synthetic events can fail. */
  useLayoutEffect(() => {
    if (!isOpen) return;
    const ta = descriptionTextareaRef.current;
    if (!ta) return;
    const onNativeInput = () => {
      const v = ta.value;
      descriptionMirrorRef.current = v;
      descriptionUserTouchedRef.current = true;
      setValue("description", v, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: false,
      });
    };
    ta.addEventListener("input", onNativeInput);
    return () => ta.removeEventListener("input", onNativeInput);
  }, [descriptionTextareaRevision, isOpen, setValue]);

  /** When catalog loads after edit open, bind dropdown to productId or name match. */
  useEffect(() => {
    if (!isOpen || catalogList.length === 0) return;
    if (editCatalogProductId == null && editLineTitle === "") return;
    if (editCatalogProductId != null) {
      const pid = String(editCatalogProductId);
      setSelectedNameValue(pid);
      lineHydratedCatalogIdRef.current = pid;
      lastAppliedCatalogItemIdRef.current = pid;
      const row = catalogList.find((p) => String(p.id) === pid);
      if (row) setValue("productId", row.id);
      return;
    }
    const match = catalogList.find((p) => p.name === editLineTitle);
    if (match) {
      const idStr = String(match.id);
      setSelectedNameValue(idStr);
      lineHydratedCatalogIdRef.current = idStr;
      lastAppliedCatalogItemIdRef.current = idStr;
      setValue("productId", match.id);
    }
  }, [isOpen, editCatalogProductId, editLineTitle, catalogList, setValue]);

  /** Edit mode: no saved attachments → show catalog product image in FileUpload once when list loads. */
  useEffect(() => {
    if (!isOpen || catalogList.length === 0 || initialData == null) return;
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
        : editLineTitle
          ? catalogList.find((p) => p.name === editLineTitle)
          : undefined;
    const uploaded = item ? catalogImageToUploadedFile(item) : null;
    if (uploaded) {
      setProductFiles([uploaded]);
      hadInitialImage.current = true;
    }
    catalogAttachmentHydratedRef.current = true;
  }, [isOpen, stableHydrationDataKey, catalogList, editLineTitle]);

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
    const desc = resolveDescriptionForSave(
      descriptionTextareaRef,
      descriptionMirrorRef,
      base.description,
      submitted.description,
    );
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
                cssClass="add-service-catalog-combo"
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
                  <div className="min-w-0 max-w-full py-1 text-start">
                    <div className="break-words text-[14px] font-normal leading-5 text-foreground">
                      {data.name}
                    </div>
                    {data.description ? (
                      <div className="mt-0.5 line-clamp-2 break-words text-[12px] font-normal leading-4 text-label">
                        {data.description}
                      </div>
                    ) : null}
                  </div>
                )}
                change={(e: ChangeEventArgs) => {
                  if (modalClosingRef.current) return;
                  const v = e.value;
                  const isUserEvent = (e as { isInteracted?: boolean })
                    .isInteracted;
                  if (v == null || v === "") {
                    const hadSelection =
                      lineHydratedCatalogIdRef.current != null &&
                      selectedNameValueRef.current.trim() !== "";
                    if (isUserEvent === false && hadSelection) {
                      return;
                    }
                    setSelectedNameValue("");
                    lineHydratedCatalogIdRef.current = null;
                    lastAppliedCatalogItemIdRef.current = null;
                    descriptionUserTouchedRef.current = false;
                    qtyUserTouchedRef.current = false;
                    field.onChange("");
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
                    const hadSelection =
                      lineHydratedCatalogIdRef.current != null &&
                      selectedNameValueRef.current.trim() !== "";
                    if (isUserEvent === false && hadSelection) {
                      return;
                    }
                    setSelectedNameValue("");
                    lineHydratedCatalogIdRef.current = null;
                    lastAppliedCatalogItemIdRef.current = null;
                    descriptionUserTouchedRef.current = false;
                    qtyUserTouchedRef.current = false;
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
                  if (!isUserEvent) {
                    lineHydratedCatalogIdRef.current = resolvedId;
                    return;
                  }

                  // Edit line: Syncfusion often re-emits `change` after other fields (e.g. qty) update.
                  // Re-applying the same catalog row would overwrite description with the API default.
                  if (
                    initialData?.productId != null &&
                    resolvedId === String(initialData.productId)
                  ) {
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
              const { ref: fieldRef, onBlur, name } = field;
              return (
                <div
                  className={`overflow-hidden rounded-lg border bg-[#F9FAFB] shadow-sm ${
                    errors.description
                      ? "border-red-400 focus-within:border-red-500"
                      : "border-[#D1D5DB] focus-within:border-[#060606]"
                  }`}
                >
                  <textarea
                    key={descriptionTextareaRevision}
                    id={descriptionFieldId}
                    name={name}
                    ref={(node) => {
                      descriptionTextareaRef.current = node;
                      fieldRef(node);
                    }}
                    onBlur={onBlur}
                    defaultValue={descriptionDefaultValueRef.current}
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
                    const nextQty =
                      v === "" || v == null ? 0 : Number(v) || 0;
                    field.onChange(nextQty);
                    qtyUserTouchedRef.current = true;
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
                <div className="absolute z-50 mt-1 w-[159px] min-w-[159px] max-w-[159px] start-0 box-border rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-3 shadow-lg">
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
