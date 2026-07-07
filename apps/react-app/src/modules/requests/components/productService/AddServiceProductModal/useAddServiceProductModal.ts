import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
} from "react";
import { useIntl } from "react-intl";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import type { FilteringEventArgs } from "@syncfusion/ej2-dropdowns";
import {
  setFormErrorsFromBackendDetailed,
  getBackendErrorMessage,
} from "@/utils/form-errors";
import { coalesceUnitPriceFromApi } from "@/utils/coalesce-unit-price";
import { useGetProductServices } from "@/services/product-service";
import type { ProductServiceItemMapped } from "@/modules/settings/components/productsServices/mappers";
import { resolvePrivateLineItemType } from "@/utils/private-line-item-type";
import type { UploadedFile } from "@/components/shared";
import type {
  ProductServiceFormValues,
  AddServiceProductSavePayload,
} from "../../types";
import type { AddServiceProductModalProps } from "./types";
import {
  DEFAULT_MARKUP_PERCENT,
  DEFAULT_VALUES,
} from "./constants";
import {
  hasPresentSharedPricingValues,
  initialDataHydrationKey,
  isUnitPriceOnlyPricing,
  markupFromCostAndUnitPrice,
  resolveDescriptionForSave,
  resolveDerivedPricingField,
  resolveProductModalApiFieldPath,
  toSharedPricingNumber,
  unitCostFromPriceAndMarkup,
  unitPriceFromCostAndMarkup,
} from "./utils";
import {
  formatBoundedNumericError,
  formatLineItemQtyError,
  formatLineTotalQtyZeroError,
  validateLineTotalWithQty,
  validateMarkupPercent,
  validateQty,
  validateUnitCostField,
  validateUnitPrice,
} from "./lineItemBoundedNumericValidation";

export function useAddServiceProductModal({
  isOpen,
  onClose,
  onSave,
  onCreateNewProduct,
  catalogParams,
  initialData,
  backendError,
  onClearBackendError,
  closeModalOnSave = true,
  integerQty = true,
  showQuoteOptionalControls = false,
}: AddServiceProductModalProps) {
  const CREATE_NEW_PRODUCT_ROW_ID = "__create_new_product__";
  const { formatMessage } = useIntl();
  const descriptionFieldId = useId();
  const descriptionTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const descriptionDefaultValueRef = useRef("");
  const [descriptionTextareaRevision, setDescriptionTextareaRevision] =
    useState(0);
  const descriptionMirrorRef = useRef("");
  const descriptionUserTouchedRef = useRef(false);
  const qtyUserTouchedRef = useRef(false);
  const productFilesRef = useRef<UploadedFile[]>([]);
  const [productFiles, setProductFiles] = useState<UploadedFile[]>([]);
  const hadInitialImage = useRef(false);
  const modalSessionIdRef = useRef(0);
  const wasModalOpenRef = useRef(false);
  /** Bumps when the modal opens or the catalog popup closes so the ComboBox remounts (avoids empty list UI after many filter/submit cycles). */
  const [catalogComboRemountKey, setCatalogComboRemountKey] = useState(0);
  const lastHydrationCompositeKeyRef = useRef<string | null>(null);
  const lineHydratedCatalogIdRef = useRef<string | null>(null);
  const modalClosingRef = useRef(false);
  const selectedNameValueRef = useRef("");
  const [typedCatalogName, setTypedCatalogName] = useState("");
  const typedCatalogNameRef = useRef("");
  typedCatalogNameRef.current = typedCatalogName;
  const lastAppliedCatalogItemIdRef = useRef<string | null>(null);
  /** When true, skip overwriting `lineTotal` in the cost/markup sync effect (user edited total). */
  const syncingPricingFromLineTotalRef = useRef(false);
  const pricingUsesExistingRulesRef = useRef(true);
  const pricingEditSequenceRef = useRef(2);
  const lastEditedPricingFieldRef = useRef<"cost" | "markup" | "unitPrice" | null>(
    null,
  );
  const pricingEditOrderRef = useRef({
    unitCost: 1,
    markupPercent: 2,
    unitPrice: 0,
  });

  const {
    data: catalogList = [],
    isLoading: isCatalogLoading,
    isError: isCatalogError,
  } = useGetProductServices(catalogParams, {
    enabled: isOpen,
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

  const stableHydrationDataKey = useMemo(
    () => initialDataHydrationKey(initialData),
    [
      initialData == null,
      initialData?.lineId,
      initialData?.productId,
      initialData?.title,
      initialData?.name,
      JSON.stringify(
        (initialData?.attachments ?? []).map((a) => ({
          url: a.url ?? "",
          name: a.name ?? "",
          size: a.size ?? "",
        })),
      ),
    ],
  );

  const editCatalogProductId = initialData?.productId ?? null;
  const editLineTitle = (initialData?.title ?? initialData?.name ?? "").trim();

  const saveClickFormSnapshotRef = useRef<ProductServiceFormValues | null>(
    null,
  );
  const getValuesRef = useRef(getValues);
  getValuesRef.current = getValues;
  const catalogListRef = useRef<ProductServiceItemMapped[]>(catalogList);
  catalogListRef.current = catalogList;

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

  const filterCatalogRows = useCallback(
    (rawText: string) => {
      const q = rawText.trim().toLowerCase();
      return !q
        ? comboRows
        : comboRows.filter(
            (row) =>
              row.name.toLowerCase().includes(q) ||
              (row.description != null &&
                row.description.toLowerCase().includes(q)),
          );
    },
    [comboRows],
  );

  const handleCatalogComboFiltering = useCallback(
    (args: FilteringEventArgs) => {
      args.preventDefaultAction = true;
      const rawText = args.text ?? "";
      setTypedCatalogName(rawText);
      const filtered = filterCatalogRows(rawText);
      const hasTypedSearch = rawText.trim().length > 0;
      const nextRows =
        hasTypedSearch && filtered.length === 0 && onCreateNewProduct
          ? [
              {
                id: CREATE_NEW_PRODUCT_ROW_ID,
                name: formatMessage({
                  id: "addRequest.addServiceProduct.createNewProduct",
                }),
                description: rawText.trim(),
                isCreateAction: true,
              },
            ]
          : filtered;
      args.updateData(
        nextRows as unknown as Parameters<
          NonNullable<FilteringEventArgs["updateData"]>
        >[0],
      );
    },
    [CREATE_NEW_PRODUCT_ROW_ID, filterCatalogRows, formatMessage, onCreateNewProduct],
  );

  const [selectedNameValue, setSelectedNameValue] = useState("");
  selectedNameValueRef.current = selectedNameValue;

  const resolveTypedCatalogName = useCallback(() => {
    const typed = typedCatalogNameRef.current.trim();
    if (typed.length > 0) return typed;
    const raw = getValuesRef.current().productId;
    return typeof raw === "string" ? raw.trim() : "";
  }, []);

  const setDerivedPricingField = useCallback(
    (derivedField: "unitCost" | "markupPercent" | "unitPrice") => {
      if (derivedField === "unitPrice") {
        pricingEditOrderRef.current = {
          unitCost: 1,
          markupPercent: 2,
          unitPrice: 0,
        };
        return;
      }
      if (derivedField === "unitCost") {
        pricingEditOrderRef.current = {
          unitCost: 0,
          markupPercent: 1,
          unitPrice: 2,
        };
        return;
      }
      pricingEditOrderRef.current = {
        unitCost: 1,
        markupPercent: 0,
        unitPrice: 2,
      };
    },
    [],
  );

  const markPricingFieldEdited = useCallback(
    (field: "unitCost" | "markupPercent" | "unitPrice") => {
      lastEditedPricingFieldRef.current =
        field === "unitCost"
          ? "cost"
          : field === "markupPercent"
            ? "markup"
            : "unitPrice";
      setDerivedPricingField(
        field === "unitPrice"
          ? "markupPercent"
          : field === "markupPercent"
            ? "unitPrice"
            : "unitPrice",
      );
      pricingEditSequenceRef.current += 1;
      pricingEditOrderRef.current[field] = pricingEditSequenceRef.current;
    },
    [setDerivedPricingField],
  );

  const applyCatalogItemToForm = useCallback(
    (
      item: ProductServiceItemMapped,
      options?: { force?: boolean },
    ) => {
      const idStr = String(item.id);
      const catalogDesc = item.description ?? "";
      const catalogDescTrim = catalogDesc.trim();
      const currentDesc = (getValues("description") ?? "").trim();
      const descDiffersFromCatalog = currentDesc !== catalogDescTrim;
      const forceApply = options?.force === true;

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
        !forceApply &&
        (sameHydratedLine &&
          (descriptionUserTouchedRef.current || qtyUserTouchedRef.current)) ||
        (!forceApply &&
          sameAppliedId &&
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
      setValue("qty", 1);

      const apiCost = Number(item.cost);
      const apiMarkup = Number(item.markup);
      const resolvedMarkup =
        item.hasExplicitMarkup && Number.isFinite(apiMarkup)
          ? apiMarkup
          : DEFAULT_MARKUP_PERCENT;
      const resolvedUnitCost = item.hasExplicitCost
        ? Number.isFinite(apiCost)
          ? apiCost
          : 0
        : isUnitPriceOnlyPricing({
              cost: item.hasExplicitCost ? apiCost : 0,
              markup: item.hasExplicitMarkup ? resolvedMarkup : 0,
              unitPrice: price,
            })
          ? 0
          : price > 0
            ? unitCostFromPriceAndMarkup(price, resolvedMarkup)
            : Number.isFinite(apiCost)
              ? apiCost
              : 0;
      if (item.hasExplicitCost && apiCost > 0) {
        setValue("unitCost", apiCost);
        setValue("markupPercent", resolvedMarkup);
      } else if (
        isUnitPriceOnlyPricing({
          cost: item.hasExplicitCost ? apiCost : 0,
          markup: item.hasExplicitMarkup ? resolvedMarkup : 0,
          unitPrice: price,
        })
      ) {
        setValue("unitCost", 0);
        setValue("markupPercent", 0);
      } else if (price > 0) {
        setValue("markupPercent", resolvedMarkup);
        setValue(
          "unitCost",
          unitCostFromPriceAndMarkup(price, resolvedMarkup),
        );
      } else {
        setValue("unitCost", Number.isFinite(apiCost) ? apiCost : 0);
        setValue("markupPercent", resolvedMarkup);
      }
      pricingUsesExistingRulesRef.current = hasPresentSharedPricingValues({
        cost: resolvedUnitCost,
        markup: resolvedMarkup,
        unitPrice: price,
      });
      lastEditedPricingFieldRef.current = null;
      clearErrors(["qty", "unitPrice", "unitCost", "markupPercent", "lineTotal"]);
      pricingEditOrderRef.current = {
        unitCost: 1,
        markupPercent: 2,
        unitPrice: 0,
      };
      pricingEditSequenceRef.current = 2;
      lastAppliedCatalogItemIdRef.current = idStr;
    },
    [setValue, clearErrors, getValues],
  );

  const qty = watch("qty") ?? 0;
  const unitPrice = watch("unitPrice") ?? 0;
  const unitCost = watch("unitCost");
  const markupPercent = watch("markupPercent");
  const applyLineTotalEdit = useCallback(
    (totalValue: number) => {
      syncingPricingFromLineTotalRef.current = true;
      const q = Number(getValues("qty")) || 0;
      const markupRaw = getValues("markupPercent");
      const markupNum =
        markupRaw != null && markupRaw !== "" ? Number(markupRaw) : Number.NaN;
      const markup = Number.isFinite(markupNum) ? markupNum : DEFAULT_MARKUP_PERCENT;
      const t = Math.round(totalValue * 100) / 100;
      const newUnitPrice =
        q > 0 ? Math.round((t / q) * 100) / 100 : 0;
      const denom = 1 + markup / 100;
      const newUnitCost =
        denom !== 0 ? Math.round((newUnitPrice / denom) * 100) / 100 : 0;
      setValue("unitPrice", newUnitPrice, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("unitCost", newUnitCost, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("lineTotal", t, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setDerivedPricingField("unitCost");
      pricingEditSequenceRef.current += 1;
      pricingEditOrderRef.current.unitPrice = pricingEditSequenceRef.current;
      clearErrors(["lineTotal", "unitPrice", "unitCost"]);
      void trigger(["lineTotal", "unitPrice", "unitCost", "qty"]);
      window.setTimeout(() => {
        syncingPricingFromLineTotalRef.current = false;
      }, 0);
    },
    [getValues, setValue, clearErrors, trigger, setDerivedPricingField],
  );

  useEffect(() => {
    const cost = toSharedPricingNumber(unitCost);
    const price = toSharedPricingNumber(unitPrice);
    const markup = toSharedPricingNumber(markupPercent);
    const derivedField = resolveDerivedPricingField({
      values: {
        cost,
        markup,
        unitPrice: price,
      },
      editedField: lastEditedPricingFieldRef.current,
      useExistingValueRules: pricingUsesExistingRulesRef.current,
      editOrder: {
        cost: pricingEditOrderRef.current.unitCost,
        markup: pricingEditOrderRef.current.markupPercent,
        unitPrice: pricingEditOrderRef.current.unitPrice,
      },
    });

    let nextUnitPrice = price ?? 0;
    if (derivedField === "unitPrice" && cost != null && markup != null) {
      nextUnitPrice = unitPriceFromCostAndMarkup(cost, markup);
      if (price == null || Math.abs(nextUnitPrice - price) > 0.005) {
        setValue("unitPrice", nextUnitPrice, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      if (nextUnitPrice > 0) clearErrors("unitPrice");
    } else if (derivedField === "markup" && cost != null && price != null) {
      const nextMarkup = markupFromCostAndUnitPrice(cost, price);
      if (markup == null || Math.abs(nextMarkup - markup) > 0.005) {
        setValue("markupPercent", nextMarkup, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      nextUnitPrice = price;
    } else if (derivedField === "cost" && price != null && markup != null) {
      const nextUnitCost = unitCostFromPriceAndMarkup(price, markup);
      if (cost == null || Math.abs(nextUnitCost - cost) > 0.005) {
        setValue("unitCost", nextUnitCost, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      nextUnitPrice = price;
    }
    const q = Number(qty) || 0;
    if (!syncingPricingFromLineTotalRef.current) {
      setValue(
        "lineTotal",
        Math.round(q * (nextUnitPrice || 0) * 100) / 100,
        { shouldValidate: true, shouldDirty: true },
      );
    }
    void trigger(["qty", "lineTotal"]);
  }, [
    unitCost,
    markupPercent,
    unitPrice,
    qty,
    setValue,
    clearErrors,
    trigger,
    getValues,
  ]);

  useEffect(() => {
    productFilesRef.current = productFiles;
  }, [productFiles]);

  useLayoutEffect(() => {
    if (!isOpen) {
      wasModalOpenRef.current = false;
      lastHydrationCompositeKeyRef.current = null;
      lineHydratedCatalogIdRef.current = null;
      lastAppliedCatalogItemIdRef.current = null;
      modalClosingRef.current = false;
      saveClickFormSnapshotRef.current = null;
      descriptionUserTouchedRef.current = false;
      qtyUserTouchedRef.current = false;
      descriptionMirrorRef.current = "";
      descriptionDefaultValueRef.current = "";
      hadInitialImage.current = false;
      pricingUsesExistingRulesRef.current = true;
      lastEditedPricingFieldRef.current = null;
      reset(DEFAULT_VALUES);
      setProductFiles([]);
      setSelectedNameValue("");
      setTypedCatalogName("");
      return;
    }

    const opening = !wasModalOpenRef.current;
    wasModalOpenRef.current = true;
    if (opening) {
      modalSessionIdRef.current += 1;
      setCatalogComboRemountKey((k) => k + 1);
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
      /** Same notion as save-time “has a line image”: file row or non-empty URL (keeps `hadInitialImage` in sync with `productFiles`). */
      const lineImageAttachments = atts.filter(
        (a) =>
          a != null &&
          (a.file instanceof File ||
            (typeof a.url === "string" && a.url.trim().length > 0)),
      );
      hadInitialImage.current = lineImageAttachments.length > 0;
      const hasExplicitCost =
        initialData.unitCost != null && Number.isFinite(initialData.unitCost);
      const hasExplicitMarkup =
        initialData.markupPercent != null &&
        Number.isFinite(initialData.markupPercent);
      const initialMarkup = hasExplicitMarkup
        ? Number(initialData.markupPercent)
        : DEFAULT_MARKUP_PERCENT;
      const initialCost = hasExplicitCost ? Number(initialData.unitCost) : 0;
      const keepUnitPriceOnly = isUnitPriceOnlyPricing({
        cost: initialCost,
        markup: hasExplicitMarkup ? initialMarkup : 0,
        unitPrice: price,
      });
      const descInit = initialData.description ?? "";
      descriptionMirrorRef.current = descInit;
      descriptionDefaultValueRef.current = descInit;
      reset({
        productId: initialData.productId ?? 0,
        description: descInit,
        qty: integerQty
          ? Math.max(0, Math.round(initialData.qty || 0))
          : initialData.qty,
        unitPrice: price,
        unitCost: hasExplicitCost
          ? Number(initialData.unitCost)
          : keepUnitPriceOnly
            ? 0
            : price > 0
              ? unitCostFromPriceAndMarkup(price, initialMarkup)
              : 0,
        markupPercent: hasExplicitMarkup ? initialMarkup : DEFAULT_MARKUP_PERCENT,
        lineTotal:
          Math.round((initialData.qty || 0) * (price || 0) * 100) / 100,
        attachments: "",
        is_optional: initialData.is_optional === true,
        is_selected: initialData.is_selected === true,
      });
      pricingUsesExistingRulesRef.current = hasPresentSharedPricingValues({
        cost: hasExplicitCost
          ? Number(initialData.unitCost)
          : keepUnitPriceOnly
            ? 0
            : price > 0
              ? unitCostFromPriceAndMarkup(price, initialMarkup)
              : 0,
        markup: hasExplicitMarkup ? initialMarkup : DEFAULT_MARKUP_PERCENT,
        unitPrice: price,
      });
      lastEditedPricingFieldRef.current = null;
      const pid =
        initialData.productId != null ? String(initialData.productId) : "";
      setSelectedNameValue(pid);
      setTypedCatalogName(initialData.title ?? initialData.name ?? "");
      lineHydratedCatalogIdRef.current = pid || null;
      lastAppliedCatalogItemIdRef.current = pid || null;
      setProductFiles(
        lineImageAttachments.map((a, i) => ({
          id: a.id?.trim() ? String(a.id) : `existing-${i}`,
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
      pricingUsesExistingRulesRef.current = hasPresentSharedPricingValues({
        cost: DEFAULT_VALUES.unitCost ?? null,
        markup: DEFAULT_VALUES.markupPercent ?? null,
        unitPrice: DEFAULT_VALUES.unitPrice,
      });
      lastEditedPricingFieldRef.current = null;
      setProductFiles([]);
      setSelectedNameValue("");
      setTypedCatalogName("");
    }
    setDescriptionTextareaRevision((n) => n + 1);
  }, [isOpen, reset, stableHydrationDataKey]);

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

  useEffect(() => {
    if (!isOpen || catalogList.length === 0) return;
    if (editCatalogProductId == null && editLineTitle === "") return;
    if (editCatalogProductId != null) {
      const pid = String(editCatalogProductId);
      const row = catalogList.find((p) => String(p.id) === pid);
      setSelectedNameValue(pid);
      setTypedCatalogName(row?.name ?? editLineTitle);
      lineHydratedCatalogIdRef.current = pid;
      lastAppliedCatalogItemIdRef.current = pid;
      if (row) setValue("productId", row.id);
      return;
    }
    const match = catalogList.find((p) => p.name === editLineTitle);
    if (match) {
      const idStr = String(match.id);
      setSelectedNameValue(idStr);
      setTypedCatalogName(match.name);
      lineHydratedCatalogIdRef.current = idStr;
      lastAppliedCatalogItemIdRef.current = idStr;
      setValue("productId", match.id);
      return;
    }
    setTypedCatalogName(editLineTitle);
  }, [isOpen, editCatalogProductId, editLineTitle, catalogList, setValue]);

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
            total: "lineTotal",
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

  const buildPreparedSubmission = useCallback((
    submitted: ProductServiceFormValues,
  ): {
    productId?: number;
    typedName: string;
    title: string;
    description: string;
    qty: number;
    unitPrice: number;
    unitCost: number;
    markupPercent: number;
    item_type?: 1 | 2;
    attachments?: AddServiceProductSavePayload["attachments"];
    imageFile?: AddServiceProductSavePayload["imageFile"];
    remove_image?: boolean;
  } | null => {
    const snap = saveClickFormSnapshotRef.current;
    saveClickFormSnapshotRef.current = null;
    const base = snap ?? submitted;
    const desc = resolveDescriptionForSave(
      descriptionTextareaRef,
      descriptionMirrorRef,
      base.description,
      submitted.description,
    );
    const data: ProductServiceFormValues = {
      ...getValuesRef.current(),
      ...base,
      description: desc,
    };

    if (desc.length > 500) {
      setError("description", {
        type: "validate",
        message: formatMessage({
          id: "addRequest.addServiceProduct.validation.descriptionMaxLength",
        }),
      });
      return null;
    }

    const productIdRaw = Number.parseInt(selectedNameValueRef.current, 10);
    const productId =
      Number.isFinite(productIdRaw) && productIdRaw > 0 ? productIdRaw : undefined;
    const typedName = resolveTypedCatalogName();

    const q = Number(data.qty);
    const p = Number(data.unitPrice);
    const lt = Number(data.lineTotal);
    const qtyResult = validateQty(q, { integer: integerQty });
    if (qtyResult !== true) {
      setError("qty", {
        type: "validate",
        message: formatLineItemQtyError(qtyResult, formatMessage),
      });
      return null;
    }
    const unitPriceResult = validateUnitPrice(p);
    if (unitPriceResult !== true) {
      setError("unitPrice", {
        type: "validate",
        message: formatBoundedNumericError(
          "unitPrice",
          unitPriceResult,
          formatMessage,
        ),
      });
      return null;
    }

    const lineTotalResult = validateLineTotalWithQty(lt, q);
    if (lineTotalResult !== true) {
      setError("lineTotal", {
        type: "validate",
        message:
          lineTotalResult === "qtyZero"
            ? formatLineTotalQtyZeroError(formatMessage)
            : formatBoundedNumericError(
                "lineTotal",
                lineTotalResult,
                formatMessage,
              ),
      });
      return null;
    }

    const unitCostCheck = validateUnitCostField(data.unitCost);
    if (unitCostCheck !== true) {
      setError("unitCost", {
        type: "validate",
        message: formatBoundedNumericError(
          "unitCost",
          unitCostCheck,
          formatMessage,
        ),
      });
      return null;
    }
    const markupNumForSave =
      data.markupPercent != null && data.markupPercent !== ""
        ? Number(data.markupPercent)
        : DEFAULT_MARKUP_PERCENT;
    const markupFinal = validateMarkupPercent(markupNumForSave);
    if (markupFinal !== true) {
      setError("markupPercent", {
        type: "validate",
        message: formatBoundedNumericError(
          "markupPercent",
          markupFinal,
          formatMessage,
        ),
      });
      return null;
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
        /** Replace: server must drop the previous line image while accepting the new upload. */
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
      catalogList.find((p) => String(p.id) === String(productId ?? "")) ??
      catalogList.find(
        (p) =>
          Number.isFinite(Number(p.id)) &&
          Number(p.id) === Number(productId),
      );
    if (productId == null && typedName.length > 0 && filterCatalogRows(typedName).length > 0) {
      setError("productId", {
        type: "validate",
        message: formatMessage({
          id: "addRequest.addServiceProduct.selectFromCatalog",
        }),
      });
      return null;
    }
    let resolvedTitle = catalogRow?.name?.trim() || typedName;
    if (
      !resolvedTitle &&
      initialData &&
      String(initialData.productId ?? "") === String(productId ?? "")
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
      return null;
    }
    clearErrors("productId");

    const costRaw = data.unitCost;
    const unitCostNum =
      costRaw != null && costRaw !== "" ? Number(costRaw) : 0;

    const item_type =
      productId == null
        ? resolvePrivateLineItemType(catalogRow?.item_type, 1)
        : undefined;

    return {
      ...(productId != null ? { productId } : {}),
      typedName,
      title: resolvedTitle,
      description: desc,
      qty: integerQty
        ? Math.max(0, Math.round(Number(data.qty) || 0))
        : Number(data.qty) || 0,
      unitPrice: Number(data.unitPrice) || 0,
      unitCost: unitCostNum,
      markupPercent: markupNumForSave,
      ...(productId == null ? { item_type } : {}),
      ...(imageFile ? { imageFile } : {}),
      ...(remove_image ? { remove_image: true } : {}),
      attachments: attachments.length > 0 ? attachments : undefined,
    };
  }, [
    catalogList,
    clearErrors,
    filterCatalogRows,
    formatMessage,
    initialData,
    productFiles,
    resolveTypedCatalogName,
    setError,
    integerQty,
  ]);

  const handleSave = (submitted: ProductServiceFormValues) => {
    const prepared = buildPreparedSubmission(submitted);
    if (!prepared) return;

    if (closeModalOnSave) {
      modalClosingRef.current = true;
    }

    const payload: AddServiceProductSavePayload = {
      ...(prepared.productId != null ? { productId: prepared.productId } : {}),
      ...(prepared.productId == null
        ? { name: prepared.typedName || prepared.title, is_private: true }
        : {}),
      title: prepared.title,
      description: prepared.description,
      qty: prepared.qty,
      unitPrice: prepared.unitPrice,
      unitCost: prepared.unitCost,
      markupPercent: prepared.markupPercent,
      ...(prepared.item_type != null ? { item_type: prepared.item_type } : {}),
      ...(prepared.imageFile ? { imageFile: prepared.imageFile } : {}),
      ...(prepared.remove_image ? { remove_image: true } : {}),
      attachments: prepared.attachments,
      ...(showQuoteOptionalControls
        ? {
            is_optional: submitted.is_optional === true,
            is_selected:
              submitted.is_optional === true
                ? submitted.is_selected === true
                : true,
          }
        : {}),
    };
    onSave(payload);
    if (closeModalOnSave) {
      onClose();
    }
  };

  const closeCatalogComboPopupBeforeHandoff = useCallback(() => {
    const activeElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (activeElement?.closest(".add-service-catalog-combo")) {
      activeElement.blur();
    }
    const byWrapper = document.querySelector(
      ".e-control.e-combobox.add-service-catalog-combo",
    ) as (HTMLElement & { ej2_instances?: Array<{ hidePopup?: () => void }> }) | null;
    const byInput = document
      .querySelector("#add-service-name")
      ?.closest(".e-control.e-combobox") as (HTMLElement & {
      ej2_instances?: Array<{ hidePopup?: () => void }>;
    }) | null;
    const comboHost = byWrapper ?? byInput;
    comboHost?.ej2_instances?.[0]?.hidePopup?.();
  }, []);

  const handleCreateNewProductRequest = useCallback(() => {
    if (!onCreateNewProduct) return;
    closeCatalogComboPopupBeforeHandoff();
    prepareSaveSnapshotFromDom();
    const prepared = buildPreparedSubmission(getValuesRef.current());
    if (!prepared) return;
    const draftName = prepared.typedName || prepared.title;
    if (!draftName.trim()) return;
    modalClosingRef.current = true;
    const draft = {
      name: draftName.trim(),
      title: draftName.trim(),
      description: prepared.description,
      qty: prepared.qty,
      unitPrice: prepared.unitPrice,
      unitCost: prepared.unitCost,
      markupPercent: prepared.markupPercent,
      ...(prepared.imageFile ? { imageFile: prepared.imageFile } : {}),
      ...(prepared.remove_image ? { remove_image: true } : {}),
      attachments: prepared.attachments,
      ...(showQuoteOptionalControls
        ? {
            is_optional: getValuesRef.current().is_optional === true,
            is_selected:
              getValuesRef.current().is_optional === true
                ? getValuesRef.current().is_selected === true
                : true,
          }
        : {}),
    };
    /**
     * Close the outer modal first and only open the nested create-product modal
     * after the Syncfusion DialogComponent has fully torn down its overlay,
     * scroll lock, and portaled popups. Opening both in the same render leaves
     * leftover modal/overlay state on body that breaks the catalog ComboBox
     * "click anywhere in the field to open" wiring on the next reopen.
     */
    onClose();
    window.setTimeout(() => {
      onCreateNewProduct(draft);
    }, 250);
  }, [
    buildPreparedSubmission,
    closeCatalogComboPopupBeforeHandoff,
    onClose,
    onCreateNewProduct,
    prepareSaveSnapshotFromDom,
    showQuoteOptionalControls,
  ]);

  const handleSaveRef = useRef(handleSave);
  handleSaveRef.current = handleSave;

  const catalogBlocked =
    isCatalogLoading || isCatalogError;

  const onAfterCatalogComboPopupClose = useCallback(() => {
    queueMicrotask(() => setCatalogComboRemountKey((k) => k + 1));
  }, []);

  const submitSave = useCallback(() => {
    prepareSaveSnapshotFromDom();
    void handleSubmit((data) => handleSaveRef.current(data))();
  }, [prepareSaveSnapshotFromDom, handleSubmit]);

  return {
    formatMessage,
    isOpen,
    onClose,
    closeModalOnSave,
    prepareSaveSnapshotFromDom,
    submitSave,
    catalogBlocked,
    comboRows,
    handleCatalogComboFiltering,
    control,
    errors,
    initialData,
    comboKey: `${catalogComboRemountKey}-${initialDataHydrationKey(initialData)}-${comboRows.length}`,
    onAfterCatalogComboPopupClose,
    selectedNameValue,
    setSelectedNameValue,
    typedCatalogName,
    setTypedCatalogName,
    markPricingFieldEdited,
    modalClosingRef,
    lineHydratedCatalogIdRef,
    selectedNameValueRef,
    catalogListRef,
    descriptionUserTouchedRef,
    qtyUserTouchedRef,
    lastAppliedCatalogItemIdRef,
    applyCatalogItemToForm,
    createNewProductRowId: CREATE_NEW_PRODUCT_ROW_ID,
    onCreateNewProductRequest: handleCreateNewProductRequest,
    clearErrors,
    setProductFiles,
    setValue,
    descriptionFieldId,
    descriptionTextareaRevision,
    descriptionDefaultValueRef,
    descriptionTextareaRef,
    unitPrice,
    applyLineTotalEdit,
    productFiles,
    trigger,
    showQuoteOptionalControls,
    watch,
  };
}
