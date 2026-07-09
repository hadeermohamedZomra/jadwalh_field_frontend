import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { Link } from "react-router-dom";
import {
  Modal,
  SyncfusionButton,
  SyncfusionInput,
  SyncfusionSelect,
  SyncfusionSwitch,
  SyncfusionCheckbox,
  FormLabel,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import { FileUpload, type UploadedFile } from "@/components/shared/FileUpload";
import { useAppSelector } from "@/store/hooks";
import type {
  ProductServiceSettingsFormValues,
  ProductServiceSettingsPayload,
  ItemType,
  ItemTypeApiValue,
} from "./types";
import { durationToMinutes, type ProductServiceItemMapped } from "./mappers";
import { AddProductServiceModalSkeleton } from "./AddProductServiceModalSkeleton";
import {
  buildServiceDurationSelectOptions,
  DEFAULT_SERVICE_DURATION_MINUTES,
} from "./serviceDurationOptions";
import {
  hasPresentSharedPricingValues,
  isUnitPriceOnlyPricing,
  markupFromCostAndUnitPrice,
  resolveDerivedPricingField,
  toSharedPricingNumber,
  unitCostFromPriceAndMarkup,
  unitPriceFromCostAndMarkup,
} from "@/modules/requests/components/productService/AddServiceProductModal/utils";

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const DEFAULT_VALUES: ProductServiceSettingsFormValues = {
  item_type: "",
  name: "",
  description: "",
  cost: 0,
  markup: 0,
  unit_price: 0,
  is_exempt_from_tax: false,
  is_online_booking_enabled: false,
  booking_type: "job",
  service_duration: DEFAULT_SERVICE_DURATION_MINUTES,
  allow_quantity_selection: false,
  min_quantity: 1,
  max_quantity: 1,
};

export interface AddProductServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: ProductServiceSettingsPayload) => void;
  /** When set, modal is in edit mode. */
  editingId?: number | null;
  /** Item data from show endpoint (parent fetches when editingId is set). */
  initialData?: ProductServiceItemMapped | null;
  /** Prefill values for cross-module create flows; does not switch the modal into edit mode. */
  prefillData?: Partial<ProductServiceSettingsFormValues> | null;
  /** True while show request is in progress (edit mode). */
  editLoading?: boolean;
  /** True when show request failed (edit mode). */
  editError?: boolean;
  /** API validation errors (e.g. from 422). Keys match form field names for direct setError. */
  apiErrors?: Record<string, string[]> | null;
  /** When false, cost and markup fields are hidden; unit price is edited directly. */
  showCosts?: boolean;
  /** True while create/update API request is in progress. */
  savePending?: boolean;
}

export function AddProductServiceModal({
  isOpen,
  onClose,
  onSave,
  editingId,
  initialData,
  prefillData,
  editLoading = false,
  editError = false,
  apiErrors,
  showCosts = true,
  savePending = false,
}: AddProductServiceModalProps) {
  const costsVisible = Boolean(showCosts);
  const { formatMessage, locale } = useIntl();
  const descriptionFieldId = useId();
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [markupPercentValue, setMarkupPercentValue] = useState(0);
  const pricingUsesExistingRulesRef = useRef(true);
  const pricingEditSequenceRef = useRef(2);
  const lastEditedPricingFieldRef = useRef<"cost" | "markup" | "unitPrice" | null>(
    null,
  );
  const pricingEditOrderRef = useRef({
    cost: 1,
    markup: 2,
    unit_price: 0,
  });
  /** True when the item was opened with a backend image URL (used to detect deletion at submit). */
  const hadInitialImage = useRef(false);
  const enums = useAppSelector((state) => state.enumsData.enums);

  // ── Uncontrolled textarea for description ──────────────────────────────────
  // Syncfusion DialogComponent (portal to body) can interfere with React's
  // controlled-input reconciliation, causing the textarea value to reset on
  // sibling re-renders.  Using an uncontrolled textarea with defaultValue +
  // native input listener avoids this entirely.
  const descriptionTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const descriptionDefaultValueRef = useRef("");
  const [descriptionTextareaRevision, setDescriptionTextareaRevision] =
    useState(0);

  const effectiveInitialData = initialData;
  const isEditMode = !!editingId || !!initialData;
  const isLoadingEdit = !!editingId && editLoading;
  const isShowError = !!editingId && editError;
  /** Prevents the reset useEffect from re-running after the form has been populated for this modal session. */
  const formPopulated = useRef(false);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    getValues,
    setError,
    clearErrors,
    trigger,
    formState: { errors },
    reset,
  } = useForm<ProductServiceSettingsFormValues>({
    defaultValues: DEFAULT_VALUES,
    // Show min/max (and other) validation while typing; max still needs trigger when min changes.
    mode: "onChange",
    reValidateMode: "onChange",
    shouldFocusError: true,
  });

  const cost = watch("cost");
  const is_online_booking_enabled = watch("is_online_booking_enabled");
  const allow_quantity_selection = watch("allow_quantity_selection");
  const min_quantity = watch("min_quantity");

  const durationOptions = useMemo(
    () => buildServiceDurationSelectOptions(locale),
    [locale],
  );

  // Apply API validation errors to form (keys match field names)
  useEffect(() => {
    if (!apiErrors || !isOpen) return;
    Object.entries(apiErrors).forEach(([field, messages]) => {
      const message = Array.isArray(messages) ? messages[0] : String(messages);
      if (message)
        setError(field as keyof ProductServiceSettingsFormValues, {
          type: "server",
          message,
        });
    });
  }, [apiErrors, isOpen, setError]);

  // Reset form when modal opens/closes.
  // Uses formPopulated ref to ensure the form is only populated ONCE per modal
  // session. Without this guard, TanStack Query background refetches (e.g. on
  // window focus after the file-picker closes) produce a new data reference for
  // effectiveInitialData, which would re-trigger the effect and wipe user edits.
  useEffect(() => {
    if (!isOpen) {
      reset(DEFAULT_VALUES);
      setUploadedFiles([]);
      setMarkupPercentValue(0);
      pricingEditOrderRef.current = { cost: 1, markup: 2, unit_price: 0 };
      pricingEditSequenceRef.current = 2;
      pricingUsesExistingRulesRef.current = true;
      lastEditedPricingFieldRef.current = null;
      hadInitialImage.current = false;
      formPopulated.current = false;
      descriptionDefaultValueRef.current = "";
      return;
    }

    // Already populated for this modal session — skip
    if (formPopulated.current) return;

    if (effectiveInitialData) {
      // Edit mode: server data arrived — populate form once
      formPopulated.current = true;
      const { image_file, ...formValues } = effectiveInitialData;
      descriptionDefaultValueRef.current = formValues.description ?? "";
      reset(formValues);
      pricingUsesExistingRulesRef.current = hasPresentSharedPricingValues({
        cost: toSharedPricingNumber(formValues.cost),
        markup: toSharedPricingNumber(formValues.markup),
        unitPrice: toSharedPricingNumber(formValues.unit_price),
      });
      lastEditedPricingFieldRef.current = null;
      setMarkupPercentValue(Math.round((Number(formValues.markup) || 0) * 100) / 100);
      pricingEditOrderRef.current = { cost: 1, markup: 2, unit_price: 0 };
      pricingEditSequenceRef.current = 2;
      if (image_file?.url) {
        hadInitialImage.current = true;
        setUploadedFiles([
          {
            id: "initial",
            url: image_file.url,
            name: image_file.name ?? "image.jpg",
            size: image_file.size ?? 0,
            // no file property — this is a URL-only entry from the backend
          },
        ]);
      } else {
        hadInitialImage.current = false;
        setUploadedFiles([]);
      }
      setDescriptionTextareaRevision((n) => n + 1);
    } else if (!isEditMode) {
      // Create mode: set defaults once (skip when in edit mode waiting for data)
      formPopulated.current = true;
      const nextPrefill = prefillData ?? {};
      descriptionDefaultValueRef.current = nextPrefill.description ?? "";
      reset({
        ...DEFAULT_VALUES,
        service_duration: DEFAULT_SERVICE_DURATION_MINUTES,
        ...nextPrefill,
      });
      pricingUsesExistingRulesRef.current = hasPresentSharedPricingValues({
        cost: toSharedPricingNumber(nextPrefill.cost ?? DEFAULT_VALUES.cost),
        markup: toSharedPricingNumber(nextPrefill.markup ?? DEFAULT_VALUES.markup),
        unitPrice: toSharedPricingNumber(
          nextPrefill.unit_price ?? DEFAULT_VALUES.unit_price,
        ),
      });
      lastEditedPricingFieldRef.current = null;
      setUploadedFiles([]);
      setMarkupPercentValue(
        Math.round((Number(nextPrefill.markup ?? 0) || 0) * 100) / 100,
      );
      pricingEditOrderRef.current = { cost: 1, markup: 2, unit_price: 0 };
      pricingEditSequenceRef.current = 2;
      hadInitialImage.current = false;
      setDescriptionTextareaRevision((n) => n + 1);
    }
  }, [isOpen, reset, effectiveInitialData, isEditMode, prefillData]);

  // Sync uncontrolled textarea → react-hook-form via native input event
  useLayoutEffect(() => {
    if (!isOpen) return;
    const ta = descriptionTextareaRef.current;
    if (!ta) return;
    const onNativeInput = () => {
      setValue("description", ta.value, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: false,
      });
    };
    ta.addEventListener("input", onNativeInput);
    return () => ta.removeEventListener("input", onNativeInput);
  }, [descriptionTextareaRevision, isOpen, setValue]);

  /** MUI pattern: footer `mousedown` default prevented so a focused field does not swallow the button `click`. */
  useEffect(() => {
    if (!isOpen || isLoadingEdit || isShowError) return;
    const root =
      ".e-dialog.add-product-service-settings-modal .e-footer-content";
    const preventMouseDown = (e: MouseEvent) => {
      e.preventDefault();
    };
    let detach: (() => void) | undefined;
    const attach = () => {
      detach?.();
      const footer = document.querySelector(root);
      if (!footer) return;
      const btns = footer.querySelectorAll<HTMLElement>(".e-btn");
      btns.forEach((b) => b.addEventListener("mousedown", preventMouseDown));
      detach = () =>
        btns.forEach((b) =>
          b.removeEventListener("mousedown", preventMouseDown),
        );
    };
    const timerIds = [0, 50, 150].map((ms) => window.setTimeout(attach, ms));
    return () => {
      timerIds.forEach(clearTimeout);
      detach?.();
    };
  }, [isOpen, isLoadingEdit, isShowError]);

  /** Format number on blur: remove leading zeros, clamp to range, round to 2 decimals */
  const formatNumericOnBlur = (
    value: number | string | undefined,
    opts: { min?: number; max?: number; decimals?: number } = {},
  ): number => {
    const { min = 0, max = 9999, decimals = 2 } = opts;
    let num = Number(value);
    if (Number.isNaN(num)) num = min;
    num = Math.max(min, Math.min(max, num));
    return decimals > 0
      ? Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals)
      : Math.round(num);
  };

  /** Cost / unit price blur: round to 2 decimals only; do not clamp max (validation shows if out of range). */
  const formatPriceFieldOnBlur = (
    value: number | string | undefined,
  ): number => {
    const num = Number(value);
    if (Number.isNaN(num)) return 0;
    return Math.round(num * 100) / 100;
  };

  /** Markup % live input: clamp percentage to [-100, 999] per spec (blur still normalizes decimals). */
  const clampSpecRange = (raw: number): number => {
    if (Number.isNaN(raw)) return 0;
    return Math.max(-100, Math.min(999, raw));
  };

  const markPricingFieldEdited = (
    field: "cost" | "markup" | "unit_price",
  ) => {
    lastEditedPricingFieldRef.current =
      field === "unit_price" ? "unitPrice" : field;
    pricingEditSequenceRef.current += 1;
    pricingEditOrderRef.current[field] = pricingEditSequenceRef.current;
  };

  const setDerivedPricingField = (
    derivedField: "cost" | "markup" | "unit_price",
  ) => {
    if (derivedField === "unit_price") {
      pricingEditOrderRef.current = { cost: 1, markup: 2, unit_price: 0 };
      return;
    }
    if (derivedField === "cost") {
      pricingEditOrderRef.current = { cost: 0, markup: 1, unit_price: 2 };
      return;
    }
    pricingEditOrderRef.current = { cost: 1, markup: 0, unit_price: 2 };
  };

  const syncPricingFields = (
    nextValues: Partial<Record<"cost" | "markup" | "unit_price", number>>,
    editedField: "cost" | "markup" | "unit_price",
    shouldValidate = false,
  ) => {
    markPricingFieldEdited(editedField);

    let nextCost =
      nextValues.cost != null ? Number(nextValues.cost) || 0 : Number(getValues("cost")) || 0;
    let nextMarkupPct =
      nextValues.markup != null
        ? clampSpecRange(Number(nextValues.markup) || 0)
        : clampSpecRange(Number(getValues("markup")) || 0);
    let nextUnitPrice =
      nextValues.unit_price != null
        ? Number(nextValues.unit_price) || 0
        : Number(getValues("unit_price")) || 0;

    const derivedField = resolveDerivedPricingField({
      values: {
        cost: toSharedPricingNumber(nextCost),
        markup: toSharedPricingNumber(nextMarkupPct),
        unitPrice: toSharedPricingNumber(nextUnitPrice),
      },
      editedField: lastEditedPricingFieldRef.current,
      useExistingValueRules: pricingUsesExistingRulesRef.current,
      editOrder: {
        cost: pricingEditOrderRef.current.cost,
        markup: pricingEditOrderRef.current.markup,
        unitPrice: pricingEditOrderRef.current.unit_price,
      },
    });

    if (derivedField === "unitPrice") {
      nextUnitPrice = unitPriceFromCostAndMarkup(nextCost, nextMarkupPct);
    } else if (derivedField === "markup") {
      nextMarkupPct = clampSpecRange(
        markupFromCostAndUnitPrice(nextCost, nextUnitPrice),
      );
    } else {
      nextCost = unitCostFromPriceAndMarkup(nextUnitPrice, nextMarkupPct);
    }

    setMarkupPercentValue(nextMarkupPct);
    setValue("cost", nextCost, {
      shouldDirty: true,
      shouldValidate: shouldValidate && editedField === "cost",
    });
    setValue("markup", nextMarkupPct, {
      shouldDirty: true,
      shouldValidate: shouldValidate && editedField === "markup",
    });
    setValue("unit_price", nextUnitPrice, {
      shouldDirty: true,
      shouldValidate: shouldValidate && editedField === "unit_price",
    });
  };

  const applyPricingFromCost = (
    nextCost: number,
    nextMarkupPct: number,
    shouldValidate = false,
  ) => {
    setDerivedPricingField("unit_price");
    syncPricingFields(
      { cost: nextCost, markup: clampSpecRange(nextMarkupPct) },
      "cost",
      shouldValidate,
    );
  };

  const applyPricingFromMarkupPercent = (
    nextMarkupPct: number,
    currentCost: number,
  ) => {
    setDerivedPricingField("unit_price");
    syncPricingFields(
      { cost: currentCost, markup: clampSpecRange(nextMarkupPct) },
      "markup",
    );
  };

  const applyPricingFromUnitPrice = (
    nextUnitPrice: number,
    currentCost: number,
    shouldValidate = false,
  ) => {
    setDerivedPricingField("markup");
    syncPricingFields(
      { cost: currentCost, unit_price: nextUnitPrice },
      "unit_price",
      shouldValidate,
    );
  };

  /** Map form / Syncfusion value to API 1 | 2; null if unset or unknown. */
  const normalizeItemTypeForPayload = (raw: unknown): ItemTypeApiValue | null => {
    const v =
      typeof raw === "object" && raw !== null && "value" in (raw as object)
        ? (raw as { value?: string }).value
        : raw;
    if (typeof v === "number" && (v === 1 || v === 2)) return v as ItemTypeApiValue;
    const s = typeof v === "string" ? v.toLowerCase().trim() : "";
    if (s === "product" || s === "1") return 1;
    if (s === "service" || s === "2") return 2;
    return null;
  };

  const handleSave = (data: ProductServiceSettingsFormValues) => {
    // Read description directly from the uncontrolled textarea DOM node to
    // guarantee we capture the latest value (native input listener may not
    // have fired yet if submit was triggered while the textarea was focused).
    const descFromDom = descriptionTextareaRef.current?.value;
    const resolvedDesc = descFromDom ?? data.description ?? "";

    const withDesc = { ...data, description: resolvedDesc };
    const normalized = withDesc.allow_quantity_selection
      ? {
          ...withDesc,
          min_quantity: formatNumericOnBlur(withDesc.min_quantity, {
            min: 1,
            max: 9999,
            decimals: 0,
          }),
          max_quantity: formatNumericOnBlur(withDesc.max_quantity, {
            min: 1,
            max: 9999,
            decimals: 0,
          }),
        }
      : withDesc;

    if (
      normalized.allow_quantity_selection &&
      normalized.max_quantity <= normalized.min_quantity
    ) {
      setError("max_quantity", {
        type: "manual",
        message: formatMessage({
          id: "productsServices.validation.maxQuantityGreaterThanMin",
        }),
      });
      return;
    }

    const resolvedItemType = normalizeItemTypeForPayload(normalized.item_type);
    if (resolvedItemType == null) {
      setError("item_type", {
        type: "manual",
        message: formatMessage({
          id: "productsServices.validation.itemTypeRequired",
        }),
      });
      return;
    }

    const payload: ProductServiceSettingsPayload = {
      ...normalized,
      item_type: resolvedItemType,
    };

    if (isEditMode) {
      const firstFile = uploadedFiles[0];
      const hasNewFile = firstFile?.file instanceof File;

      if (hasNewFile) {
        // Case: user removed the old image and uploaded a new one
        payload.imageFile = { file: firstFile!.file!, url: firstFile!.url };
      } else if (hadInitialImage.current && uploadedFiles.length === 0) {
        // Case: user removed the image without replacing it
        payload.remove_image = true;
      }
      // Default: URL image unchanged — do not send any image key
    } else {
      // Create mode: only send if a new file was selected
      const firstFile = uploadedFiles[0];
      if (firstFile?.file instanceof File) {
        payload.imageFile = { file: firstFile.file, url: firstFile.url };
      }
    }

    onSave(payload);
  };

  const syncDomAndSubmit = () => {
    if (savePending) return;

    const dlg = document.querySelector(
      ".e-dialog.add-product-service-settings-modal",
    );

    if (allow_quantity_selection) {
      const minEl = dlg?.querySelector("#ps-min-qty");
      const maxEl = dlg?.querySelector("#ps-max-qty");
      if (minEl instanceof HTMLInputElement) {
        const raw = minEl.value;
        const parsed = raw === "" || raw == null ? 1 : Math.round(Number(raw));
        setValue(
          "min_quantity",
          formatNumericOnBlur(parsed, {
            min: 1,
            max: 9999,
            decimals: 0,
          }),
          { shouldDirty: true, shouldValidate: false },
        );
      }
      if (maxEl instanceof HTMLInputElement) {
        const raw = maxEl.value;
        const parsed = raw === "" || raw == null ? 1 : Math.round(Number(raw));
        setValue(
          "max_quantity",
          formatNumericOnBlur(parsed, {
            min: 1,
            max: 9999,
            decimals: 0,
          }),
          { shouldDirty: true, shouldValidate: false },
        );
      }
    }

    // Syncfusion TextBox can keep the typed value in the DOM without firing
    // `change` into react-hook-form until blur; sync before submit (same idea
    // as min/max quantity and the description textarea).
    const syncPriceInputToField = (selector: string): number | null => {
      const el = dlg?.querySelector(selector);
      if (!(el instanceof HTMLInputElement)) return null;
      const raw = el.value;
      if (raw === "" || raw == null) {
        return 0;
      }
      const parsed = Number(raw);
      return formatPriceFieldOnBlur(Number.isNaN(parsed) ? 0 : parsed);
    };

    const activeFieldId =
      document.activeElement instanceof HTMLElement
        ? document.activeElement.id
        : "";
    const nextCost =
      syncPriceInputToField("#ps-cost") ?? (Number(getValues("cost")) || 0);
    const nextUnitPrice =
      syncPriceInputToField("#ps-unit-price") ??
      (Number(getValues("unit_price")) || 0);

    if (costsVisible) {
      const markupEl = dlg?.querySelector("#ps-markup");
      const rawMarkupPct =
        markupEl instanceof HTMLInputElement
          ? markupEl.value
          : String(markupPercentValue);
      const parsedMarkupPct =
        rawMarkupPct === "" || rawMarkupPct == null ? 0 : Number(rawMarkupPct);
      const normalizedMarkupPct = formatNumericOnBlur(
        Number.isNaN(parsedMarkupPct) ? 0 : parsedMarkupPct,
        {
          min: -100,
          max: 999,
          decimals: 2,
        },
      );

      if (
        isUnitPriceOnlyPricing({
          cost: nextCost,
          markup: normalizedMarkupPct,
          unitPrice: nextUnitPrice,
        })
      ) {
        setMarkupPercentValue(0);
        setValue("cost", 0, { shouldDirty: true, shouldValidate: false });
        setValue("markup", 0, { shouldDirty: true, shouldValidate: false });
        setValue("unit_price", nextUnitPrice, {
          shouldDirty: true,
          shouldValidate: false,
        });
      } else if (activeFieldId === "ps-unit-price") {
        setValue("cost", nextCost, { shouldDirty: true, shouldValidate: false });
        applyPricingFromUnitPrice(nextUnitPrice, nextCost);
      } else if (activeFieldId === "ps-markup") {
        setValue("cost", nextCost, { shouldDirty: true, shouldValidate: false });
        applyPricingFromMarkupPercent(normalizedMarkupPct, nextCost);
      } else {
        applyPricingFromCost(nextCost, normalizedMarkupPct);
      }
    } else {
      setValue("unit_price", nextUnitPrice, {
        shouldDirty: true,
        shouldValidate: false,
      });
    }

    const ae = document.activeElement;
    if (ae instanceof HTMLElement) ae.blur();
    window.setTimeout(() => {
      handleSubmit(handleSave)();
    }, 0);
  };

  const handleFilesChange = (next: UploadedFile[]) => {
    setUploadedFiles(next);
  };

  const itemTypeOptions =
    Array.isArray(enums?.item_type_enum) && enums.item_type_enum.length > 0
      ? enums.item_type_enum.map((e: { label: string; value: string }) => ({
          value: (Number(e.value) === 1 ? "product" : "service") as ItemType,
          text: e.label,
        }))
      : [
          {
            value: "product" as ItemType,
            text: formatMessage({ id: "productsServices.itemTypeProduct" }),
          },
          {
            value: "service" as ItemType,
            text: formatMessage({ id: "productsServices.itemTypeService" }),
          },
        ];

  const bookServiceAsOptions = [
    {
      value: "job",
      text: formatMessage({ id: "productsServices.bookServiceAsJob" }),
    },
    {
      value: "assessment",
      text: formatMessage({ id: "productsServices.bookServiceAsAssessment" }),
    },
  ];

  const loadingLabel = formatMessage({ id: "loading" });
  const primaryFooterButtonContent = savePending
    ? `<span class="add-product-service-submit-spinner" role="status" aria-label="${escapeXmlAttr(loadingLabel)}"></span>`
    : formatMessage({
        id: isEditMode
          ? "productsServices.update"
          : "productsServices.create",
      });

  return (
    <>
      <style>{`
        @keyframes add-product-service-submit-spin {
          to {
            transform: rotate(360deg);
          }
        }
        .e-dialog.add-product-service-settings-modal .add-product-service-submit-spinner {
          display: inline-block;
          width: 18px;
          height: 18px;
          border: 2px solid rgba(255, 255, 255, 0.35);
          border-top-color: #ffffff;
          border-radius: 50%;
          vertical-align: middle;
          animation: add-product-service-submit-spin 0.75s linear infinite;
        }
      `}</style>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({
        id: isEditMode
          ? "productsServices.modalTitle.edit"
          : "productsServices.modalTitle.add",
      })}
      maxWidth="564px"
      className="add-product-service-settings-modal"
      contentClassName="!p-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      closeButtonLabel={formatMessage({ id: "productsServices.close" })}
      footer={
        isLoadingEdit || isShowError ? (
          <SyncfusionButton
            type="button"
            variant="outline"
            disabled={savePending}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (savePending) return;
              onClose();
            }}
          >
            {formatMessage({ id: "productsServices.cancel" })}
          </SyncfusionButton>
        ) : undefined
      }
      buttons={
        !isLoadingEdit && !isShowError
          ? [
              {
                click: () => {
                  if (savePending) return;
                  onClose();
                },
                buttonModel: {
                  content: formatMessage({ id: "productsServices.cancel" }),
                  disabled: savePending,
                },
              },
              {
                click: () => syncDomAndSubmit(),
                buttonModel: {
                  isPrimary: true,
                  content: primaryFooterButtonContent,
                  disabled: savePending,
                },
              },
            ]
          : undefined
      }
    >
      {isLoadingEdit ? (
        <div className="px-4 py-1" role="status" aria-busy="true">
          <span className="sr-only">{formatMessage({ id: "loading" })}</span>
          <AddProductServiceModalSkeleton />
        </div>
      ) : isShowError ? (
        <div className="flex items-center justify-center px-4 py-12 text-sm text-red-600">
          {formatMessage({ id: "productsServices.errorLoading" })}
        </div>
      ) : (
        <div className="light-slim-scrollbar flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-y-contain scroll-smooth px-4 pb-4 pt-1 max-h-[calc(var(--app-viewport-height,100vh)-10rem)]">
          {/* Item Type Dropdown */}
          <div>
            <Controller
              name="item_type"
              control={control}
              rules={{
                required: formatMessage({
                  id: "productsServices.validation.itemTypeRequired",
                }),
              }}
              render={({ field }) => (
                <SyncfusionSelect
                  id="ps-item-type"
                  repositionPopupOnOpen
                  expandPopupToContentWidth={false}
                  label={formatMessage({
                    id: "productsServices.itemType",
                  })}
                  placeholder={formatMessage({
                    id: "productsServices.itemTypePlaceholder",
                  })}
                  value={field.value || undefined}
                  dataSource={itemTypeOptions}
                  fields={{ text: "text", value: "value" }}
                  error={!!errors.item_type}
                  change={(e: any) => {
                    const raw = e?.value;
                    const value =
                      typeof raw === "object" && raw !== null && "value" in raw
                        ? (raw as { value: string }).value
                        : raw;
                    field.onChange((value ?? "") as ItemType);
                  }}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="item_type"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          {/* Name */}
          <div>
            <Controller
              name="name"
              control={control}
              rules={{
                required: formatMessage({
                  id: "productsServices.validation.nameRequired",
                }),
                maxLength: {
                  value: 100,
                  message: formatMessage({
                    id: "validation.maxLength100",
                  }),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="ps-name"
                  label={formatMessage({
                    id: "productsServices.name",
                  })}
                  placeholder={formatMessage({
                    id: "productsServices.namePlaceholder",
                  })}
                  value={field.value}
                  error={!!errors.name}
                  maxLength={100}
                  change={(e: { value?: string }) => {
                    field.onChange((e as { value?: string })?.value ?? "");
                  }}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="name"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>
          <div>
            <FormLabel htmlFor={descriptionFieldId}>
              {formatMessage({
                id: "productsServices.description",
              })}
            </FormLabel>
            <Controller
              name="description"
              control={control}
              rules={{
                maxLength: {
                  value: 500,
                  message: formatMessage({
                    id: "validation.maxLength50",
                  }),
                },
              }}
              render={({ field }) => {
                const { ref: fieldRef, onBlur, name } = field;
                return (
                  <div
                    className={`mt-1 overflow-hidden rounded-lg border bg-white shadow-sm ${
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
                      onFocus={() => clearErrors("description")}
                      rows={3}
                      maxLength={500}
                      placeholder={formatMessage({
                        id: "productsServices.descriptionPlaceholder",
                      })}
                      aria-invalid={!!errors.description}
                      className="min-h-[72px] w-full resize-none border-0 bg-transparent px-3 py-2.5 text-sm text-(--color-text-primary) outline-none focus:ring-0"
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

          {/* Image Upload */}
          <FileUpload
            title={formatMessage({ id: "productsServices.uploadImage" })}
            browseLabel={formatMessage({ id: "productsServices.uploadImage" })}
            dropLabel={formatMessage({ id: "productsServices.orDropFiles" })}
            maxFilesReachedMessage={formatMessage({
              id: "productsServices.imageMaxFilesReached",
            })}
            fileTooLargeMessage={formatMessage({
              id: "productsServices.imageMaxSize",
            })}
            maxFiles={1}
            maxFileSize={2 * 1024 * 1024}
            allowedTypes={["image"]}
            imageExtensionOnly
            value={uploadedFiles}
            onChange={handleFilesChange}
            hideBrowseWhenFull
          />

          {/* Pricing Section */}
          <div>
            <hr className="border-[#E5E7EB] mb-4" />
            <div className="mb-2 text-[18px] font-medium text-[#111827]">
              {formatMessage({ id: "productsServices.pricing" })}
            </div>
            <div
              className={
                costsVisible
                  ? "grid grid-cols-3 gap-2"
                  : "grid grid-cols-1 gap-2"
              }
            >
              {costsVisible && (
                <>
                  {/* Cost */}
                  <div>
                    <Controller
                      name="cost"
                      control={control}
                      rules={{
                        validate: (val) => {
                          const n = Number(val);
                          if (Number.isNaN(n)) {
                            return formatMessage({
                              id: "productsServices.validation.costBetween0And9999",
                            });
                          }
                          if (n < 0 || n > 9999) {
                            return formatMessage({
                              id: "productsServices.validation.costBetween0And9999",
                            });
                          }
                          return true;
                        },
                      }}
                      render={({ field }) => (
                        <SyncfusionInput
                          id="ps-cost"
                          type="number"
                          label={formatMessage({
                            id: "productsServices.cost",
                          })}
                          value={
                            field.value === 0 ? "0.00" : String(field.value)
                          }
                          error={!!errors.cost}
                          input={(e: { value?: string }) => {
                            const v = (e as { value?: string })?.value;
                            const parsed = v === "" || v == null ? 0 : Number(v);
                            applyPricingFromCost(
                              Number.isNaN(parsed) ? 0 : parsed,
                              markupPercentValue,
                            );
                          }}
                          change={(e: { value?: string }) => {
                            const v = (e as { value?: string })?.value;
                            const parsed =
                              v === "" || v == null ? 0 : Number(v);
                            applyPricingFromCost(
                              Number.isNaN(parsed) ? 0 : parsed,
                              markupPercentValue,
                            );
                          }}
                          htmlAttributes={
                            {
                              min: "0",
                              step: "0.01",
                              onBlur: (e: Event) => {
                                const raw = (e.target as HTMLInputElement)?.value;
                                const nextCost = formatPriceFieldOnBlur(
                                  raw === "" || raw == null ? field.value : raw,
                                );
                                applyPricingFromCost(
                                  nextCost,
                                  markupPercentValue,
                                  true,
                                );
                                field.onBlur();
                                void trigger(["cost", "unit_price"]);
                              },
                            } as unknown as Record<string, string>
                          }
                        />
                      )}
                    />
                    <ErrorMessage
                      errors={errors}
                      name="cost"
                      render={({ message }) => (
                        <FieldErrorMessage message={message} className="mt-1" />
                      )}
                    />
                  </div>
                  {/* Markup (%) - form stores the percentage value sent to the API. */}
                  <Controller
                    name="markup"
                    control={control}
                    render={({ field }) => {
                      const c = Number(cost) || 0;
                      return (
                        <SyncfusionInput
                          id="ps-markup"
                          type="number"
                          label={formatMessage({
                            id: "productsServices.markupPercent",
                          })}
                          value={
                            markupPercentValue === 0
                              ? "0"
                              : String(Math.round(markupPercentValue * 100) / 100)
                          }
                          input={(e: { value?: string }) => {
                            const v = (e as { value?: string })?.value;
                            const pct = v === "" || v == null ? 0 : Number(v);
                            applyPricingFromMarkupPercent(
                              Number.isNaN(pct) ? 0 : pct,
                              c,
                            );
                          }}
                          change={(e: { value?: string }) => {
                            const v = (e as { value?: string })?.value;
                            const pct = v === "" || v == null ? 0 : Number(v);
                            applyPricingFromMarkupPercent(
                              Number.isNaN(pct) ? 0 : pct,
                              c,
                            );
                          }}
                          htmlAttributes={
                            {
                              min: "-100",
                              max: "999",
                              step: "0.01",
                              onBlur: () => {
                                const normalizedPct = formatNumericOnBlur(
                                  markupPercentValue,
                                  {
                                  min: -100,
                                  max: 999,
                                  decimals: 2,
                                  },
                                );
                                applyPricingFromMarkupPercent(
                                  normalizedPct,
                                  c,
                                );
                                field.onBlur();
                              },
                            } as unknown as Record<string, string>
                          }
                        />
                      );
                    }}
                  />
                </>
              )}
              {/* Unit Price */}
              <div>
                <Controller
                  name="unit_price"
                  control={control}
                  rules={{
                    validate: (val) => {
                      const n = Number(val);
                      if (Number.isNaN(n)) {
                        return formatMessage({
                          id: "productsServices.validation.unitPriceBetween0And9999",
                        });
                      }
                      if (n < 0 || n > 9999) {
                        return formatMessage({
                          id: "productsServices.validation.unitPriceBetween0And9999",
                        });
                      }
                      return true;
                    },
                  }}
                  render={({ field }) => (
                    <SyncfusionInput
                      id="ps-unit-price"
                      type="number"
                      label={formatMessage({
                        id: "productsServices.unitPrice",
                      })}
                      value={field.value === 0 ? "0.00" : String(field.value)}
                      error={!!errors.unit_price}
                      input={(e: { value?: string }) => {
                        const v = (e as { value?: string })?.value;
                        const nextUnitPrice =
                          v === "" || v == null ? 0 : Number(v);
                        applyPricingFromUnitPrice(
                          Number.isNaN(nextUnitPrice) ? 0 : nextUnitPrice,
                          Number(cost) || 0,
                        );
                      }}
                      change={(e: { value?: string }) => {
                        const v = (e as { value?: string })?.value;
                        const nextUnitPrice =
                          v === "" || v == null ? 0 : Number(v);
                        applyPricingFromUnitPrice(
                          Number.isNaN(nextUnitPrice) ? 0 : nextUnitPrice,
                          Number(cost) || 0,
                        );
                      }}
                      htmlAttributes={
                        {
                          min: "0",
                          step: "0.01",
                          onBlur: (e: Event) => {
                            const raw = (e.target as HTMLInputElement)?.value;
                            const nextUnitPrice = formatPriceFieldOnBlur(
                              raw === "" || raw == null ? field.value : raw,
                            );
                            applyPricingFromUnitPrice(
                              nextUnitPrice,
                              Number(cost) || 0,
                              true,
                            );
                            field.onBlur();
                            void trigger(["unit_price", "cost", "markup"]);
                          },
                        } as unknown as Record<string, string>
                      }
                    />
                  )}
                />
                <ErrorMessage
                  errors={errors}
                  name="unit_price"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>
            </div>
          </div>

          {/* Exempt from Tax */}
          <Controller
            name="is_exempt_from_tax"
            control={control}
            render={({ field }) => (
              <SyncfusionCheckbox
                id="ps-exempt-tax"
                label={formatMessage({
                  id: "productsServices.exemptFromTax",
                })}
                checked={field.value}
                change={(checked) => field.onChange(checked)}
              />
            )}
          />

          <hr className="border-[#E5E7EB]" />

          {/* Online Booking Toggle */}
          <div>
            <div className="flex touch-manipulation items-center gap-3">
              <Controller
                name="is_online_booking_enabled"
                control={control}
                render={({ field }) => (
                  <SyncfusionSwitch
                    id="ps-online-booking"
                    checked={field.value}
                    change={() => field.onChange(!field.value)}
                  />
                )}
              />
              <label
                htmlFor="ps-online-booking"
                className="text-sm font-medium text-(--color-text-primary) cursor-pointer"
              >
                {formatMessage({
                  id: "productsServices.onlineBooking",
                })}
              </label>
            </div>
            <p className="mt-1 text-xs text-(--color-text-muted)">
              {formatMessage({
                id: "productsServices.onlineBookingDescriptionPrefix",
              })}{" "}
              <Link
                to="/settings/location-services"
                className="text-[#4F46E5] hover:underline"
              >
                {formatMessage({
                  id: "productsServices.onlineBookingDescriptionLink",
                })}
              </Link>
            </p>
          </div>

          {/* Online Booking Settings - visible only when toggle is ON */}
          {is_online_booking_enabled && (
            <div className="flex flex-col gap-4 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4">
              {/* Book service as */}
              <Controller
                name="booking_type"
                control={control}
                render={({ field }) => (
                  <SyncfusionSelect
                    id="ps-book-service-as"
                    repositionPopupOnOpen
                    expandPopupToContentWidth={false}
                    label={formatMessage({
                      id: "productsServices.bookServiceAs",
                    })}
                    placeholder=""
                    value={field.value || undefined}
                    dataSource={bookServiceAsOptions}
                    fields={{ text: "text", value: "value" }}
                    change={(e: any) => {
                      const raw = e?.value;
                      const v =
                        typeof raw === "object" &&
                        raw !== null &&
                        "value" in raw
                          ? (raw as { value: string }).value
                          : raw;
                      field.onChange(v ?? "job");
                    }}
                  />
                )}
              />

              {/* Service duration */}
              <Controller
                name="service_duration"
                control={control}
                render={({ field }) => (
                  <SyncfusionSelect
                    id="ps-service-duration"
                    repositionPopupOnOpen
                    expandPopupToContentWidth={false}
                    label={formatMessage({
                      id: "productsServices.serviceDuration",
                    })}
                    placeholder=""
                    value={
                      field.value == null || field.value === ""
                        ? undefined
                        : String(durationToMinutes(String(field.value)))
                    }
                    dataSource={durationOptions}
                    fields={{ text: "text", value: "value" }}
                    change={(e: any) => {
                      const raw = e?.value;
                      const v =
                        typeof raw === "object" &&
                        raw !== null &&
                        "value" in raw
                          ? (raw as { value: string }).value
                          : raw;
                      field.onChange(v ?? DEFAULT_SERVICE_DURATION_MINUTES);
                    }}
                  />
                )}
              />

              {/* Allow customer to select quantity */}
              <div>
                <Controller
                  name="allow_quantity_selection"
                  control={control}
                  render={({ field }) => (
                    <SyncfusionCheckbox
                      id="ps-allow-quantity"
                      label={formatMessage({
                        id: "productsServices.allowQuantity",
                      })}
                      checked={field.value}
                      change={(checked) => field.onChange(checked)}
                    />
                  )}
                />
                <p className="mt-1 text-xs text-(--color-text-muted)">
                  {formatMessage({
                    id: "productsServices.allowQuantityDescription",
                  })}
                </p>
              </div>

              {/* Min/Max Quantity - visible only when allow_quantity_selection is ON */}
              {allow_quantity_selection && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Controller
                      name="min_quantity"
                      control={control}
                      rules={{
                        required: formatMessage({
                          id: "productsServices.validation.minQuantityRequired",
                        }),
                        min: {
                          value: 1,
                          message: formatMessage({
                            id: "productsServices.validation.minQuantityRequired",
                          }),
                        },
                        max: {
                          value: 9999,
                          message: formatMessage({
                            id: "productsServices.validation.quantityBetween1And9999",
                          }),
                        },
                      }}
                      render={({ field }) => (
                        <SyncfusionInput
                          id="ps-min-qty"
                          type="number"
                          label={formatMessage({
                            id: "productsServices.minQuantity",
                          })}
                          value={String(field.value)}
                          error={!!errors.min_quantity}
                          change={(e: { value?: string }) => {
                            const v = (e as { value?: string })?.value;
                            field.onChange(
                              v === "" || v == null ? 1 : Math.round(Number(v)),
                            );
                            window.setTimeout(() => {
                              void trigger(["min_quantity", "max_quantity"]);
                            }, 0);
                          }}
                          htmlAttributes={
                            {
                              min: "1",
                              max: "9999",
                              step: "1",
                              onBlur: (e: Event) => {
                                const raw = (e.target as HTMLInputElement)
                                  ?.value;
                                queueMicrotask(() => {
                                  const parsed =
                                    raw === "" || raw == null
                                      ? 1
                                      : Math.round(Number(raw));
                                  field.onChange(
                                    formatNumericOnBlur(parsed, {
                                      min: 1,
                                      max: 9999,
                                      decimals: 0,
                                    }),
                                  );
                                  field.onBlur();
                                  void trigger([
                                    "min_quantity",
                                    "max_quantity",
                                  ]);
                                });
                              },
                            } as unknown as Record<string, string>
                          }
                        />
                      )}
                    />
                    <ErrorMessage
                      errors={errors}
                      name="min_quantity"
                      render={({ message }) => (
                        <FieldErrorMessage message={message} className="mt-1" />
                      )}
                    />
                  </div>
                  <div>
                    <Controller
                      name="max_quantity"
                      control={control}
                      rules={{
                        required: formatMessage({
                          id: "productsServices.validation.maxQuantityRequired",
                        }),
                        validate: {
                          gtMin: (val) => {
                            const max = Math.round(Number(val));
                            const minVal =
                              Math.round(Number(getValues("min_quantity"))) ||
                              1;
                            if (!Number.isFinite(max) || max <= minVal) {
                              return formatMessage({
                                id: "productsServices.validation.maxQuantityGreaterThanMin",
                              });
                            }
                            return true;
                          },
                          range: (val) => {
                            const max = Math.round(Number(val));
                            if (
                              !Number.isFinite(max) ||
                              max < 1 ||
                              max > 9999
                            ) {
                              return formatMessage({
                                id: "productsServices.validation.quantityBetween1And9999",
                              });
                            }
                            return true;
                          },
                        },
                      }}
                      render={({ field }) => (
                        <SyncfusionInput
                          id="ps-max-qty"
                          type="number"
                          label={formatMessage({
                            id: "productsServices.maxQuantity",
                          })}
                          value={String(field.value)}
                          error={!!errors.max_quantity}
                          change={(e: { value?: string }) => {
                            const v = (e as { value?: string })?.value;
                            const num =
                              v === "" || v == null ? 1 : Math.round(Number(v));
                            field.onChange(num);
                            window.setTimeout(() => {
                              void trigger(["min_quantity", "max_quantity"]);
                            }, 0);
                          }}
                          htmlAttributes={
                            {
                              min: String(
                                Math.min((Number(min_quantity) || 1) + 1, 9999),
                              ),
                              max: "9999",
                              step: "1",
                              onBlur: (e: Event) => {
                                const raw = (e.target as HTMLInputElement)
                                  ?.value;
                                queueMicrotask(() => {
                                  const parsed =
                                    raw === "" || raw == null
                                      ? 1
                                      : Math.round(Number(raw));
                                  const formatted = formatNumericOnBlur(
                                    parsed,
                                    {
                                      min: 1,
                                      max: 9999,
                                      decimals: 0,
                                    },
                                  );
                                  field.onChange(formatted);
                                  field.onBlur();
                                  void trigger("max_quantity");
                                });
                              },
                            } as unknown as Record<string, string>
                          }
                        />
                      )}
                    />
                    <ErrorMessage
                      errors={errors}
                      name="max_quantity"
                      render={({ message }) => (
                        <FieldErrorMessage message={message} className="mt-1" />
                      )}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
    </>
  );
}
