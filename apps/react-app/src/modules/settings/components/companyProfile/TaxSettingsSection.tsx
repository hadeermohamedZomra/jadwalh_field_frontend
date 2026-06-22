import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  BlackTooltip,
  DeleteConfirmationModal,
  FieldErrorMessage,
  FormLabel,
  Modal,
  SyncfusionButton,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { IoInformationCircle } from "react-icons/io5";
import { useMediaQuery } from "usehooks-ts";
import type {
  CompanyFormData,
  CompanyTaxGroup,
  CompanyTaxRate,
} from "../../types";
import {
  clampTaxRatePercentInput,
  companyTaxFieldErrorsFromBackend,
  findTaxRateForMemberRef,
  formatTaxRatePercentDisplay,
  hasCompanyTaxFieldErrors,
  isTaxRatePercentInRange,
  normalizeTaxRatePercentFloat,
  newTaxClientId,
  parseTaxRatePercentInput,
  resolveTaxGroupMemberClientIds,
  type CompanyTaxFormFieldErrors,
} from "./taxFormNormalize";
import {
  useCreateCompanyTax,
  useDeleteCompanyTax,
  useUpdateCompanyTax,
} from "@/services/settings-service";
import { getBackendErrorMessage } from "@/utils/form-errors";

type CompanyProfileFormData = CompanyFormData;

const EMPTY_TAX_RATES: CompanyTaxRate[] = [];
const EMPTY_TAX_GROUPS: CompanyTaxGroup[] = [];

const TAX_GROUP_MODAL_NAME_INPUT_ID = "tax-group-modal-name";
const TAX_GROUP_MODAL_DESC_INPUT_ID = "tax-group-modal-desc";
const TAX_SINGLE_MODAL_NAME_INPUT_ID = "tax-single-modal-name";
const TAX_SINGLE_MODAL_RATE_INPUT_ID = "tax-single-modal-rate";
const TAX_SINGLE_MODAL_DESC_INPUT_ID = "tax-single-modal-desc";

const TAX_GROUP_MODAL_DIALOG_CLASS = "tax-group-modal-dialog";
const TAX_SINGLE_MODAL_DIALOG_CLASS = "tax-single-modal-dialog";

const MODAL_FOOTER_OUTLINE_BUTTON_CLASS =
  "cursor-pointer inline-flex min-h-[38px] items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-medium text-[#111827] shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50";
const MODAL_FOOTER_PRIMARY_BUTTON_CLASS =
  "cursor-pointer inline-flex min-h-[38px] items-center justify-center rounded-lg border border-black bg-black px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

function readGroupModalFieldsFromDom(container: HTMLElement | null): {
  name: string;
  desc: string;
} {
  if (!container) return { name: "", desc: "" };
  const name =
    container.querySelector<HTMLInputElement>(
      `#${TAX_GROUP_MODAL_NAME_INPUT_ID}`,
    )?.value ?? "";
  const desc =
    container.querySelector<HTMLInputElement>(
      `#${TAX_GROUP_MODAL_DESC_INPUT_ID}`,
    )?.value ?? "";
  return { name, desc };
}

const DEFAULT_SINGLE_TAX_RATE_INPUT = "0.0";

function formatSingleTaxRateInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const clamped = clampTaxRatePercentInput(trimmed);
  return clamped === "0" ? DEFAULT_SINGLE_TAX_RATE_INPUT : clamped;
}

function readSingleModalFieldsFromDom(container: HTMLElement | null): {
  name: string;
  rate: string;
  desc: string;
} {
  if (!container) return { name: "", rate: "", desc: "" };
  const name =
    container.querySelector<HTMLInputElement>(
      `#${TAX_SINGLE_MODAL_NAME_INPUT_ID}`,
    )?.value ?? "";
  const rate =
    container.querySelector<HTMLInputElement>(
      `#${TAX_SINGLE_MODAL_RATE_INPUT_ID}`,
    )?.value ?? "";
  const desc =
    container.querySelector<HTMLInputElement>(
      `#${TAX_SINGLE_MODAL_DESC_INPUT_ID}`,
    )?.value ?? "";
  return { name, rate, desc };
}

function attachModalCloseButtonPointerAction(
  dialogClass: string,
  runAction: () => void,
): () => void {
  const dlg = document.querySelector(`.e-dialog.${dialogClass}`);
  const closeBtn = dlg?.querySelector(
    ".e-dlg-closeicon-btn",
  ) as HTMLElement | null;
  if (!closeBtn) return () => undefined;

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    runAction();
  };
  closeBtn.addEventListener("pointerdown", onPointerDown, true);
  return () => closeBtn.removeEventListener("pointerdown", onPointerDown, true);
}

function areAllSavedTaxRatesValid(rates: CompanyTaxRate[]): boolean {
  if (rates.length === 0) return true;
  return rates.every((r) => {
    const name = r.name?.trim() ?? "";
    const rate = parseTaxRatePercentInput(r.rate_percent);
    return (
      name.length > 0 &&
      name.length <= 100 &&
      isTaxRatePercentInRange(rate)
    );
  });
}

function sumRatesForMembers(
  rates: CompanyTaxRate[],
  memberIds: string[],
): number {
  let sum = 0;
  for (const cid of memberIds) {
    const r = rates.find((x) => x.client_id === cid);
    if (r) {
      const n = parseTaxRatePercentInput(r.rate_percent);
      if (Number.isFinite(n)) sum += n;
    }
  }
  return normalizeTaxRatePercentFloat(sum);
}

function isTaxClientInAnyGroup(
  clientId: string,
  groups: CompanyTaxGroup[],
): boolean {
  return groups.some((g) => g.member_client_ids.includes(clientId));
}

function isDefaultTaxId(
  taxId: number | undefined,
  defaultTaxId: number | null | undefined,
): boolean {
  return (
    taxId != null &&
    defaultTaxId != null &&
    Number(taxId) === Number(defaultTaxId)
  );
}

function blurFocusedElementIn(
  container: HTMLElement | null,
  except?: HTMLElement | null,
): void {
  const active = document.activeElement;
  if (
    container &&
    active instanceof HTMLElement &&
    container.contains(active) &&
    active !== except &&
    !(except instanceof HTMLElement && except.contains(active))
  ) {
    active.blur();
  }
}

/** Blur focused fields inside modal areas; also Syncfusion wrappers that still hold `.e-input-focus`. */
function flushFocusedInputsInContainers(
  containers: Array<HTMLElement | null>,
  except?: HTMLElement | null,
): void {
  for (const container of containers) {
    blurFocusedElementIn(container, except);
    if (!container) continue;
    const syncfusionInput = container.querySelector<HTMLElement>(
      ".syncfusion-input-wrapper .e-input-group.e-input-focus input.e-input, .syncfusion-input-wrapper .e-input-group.e-input-focus textarea",
    );
    if (
      syncfusionInput instanceof HTMLElement &&
      syncfusionInput !== except &&
      !(except instanceof HTMLElement && except.contains(syncfusionInput))
    ) {
      syncfusionInput.blur();
    }
  }
}

function runModalPointerAction(
  syncFromDom: () => void,
  flush: (except?: HTMLElement | null) => void,
  action: () => void | Promise<void>,
  e?: React.PointerEvent<HTMLElement>,
): void {
  if (e != null) {
    if (e.button !== 0) return;
    e.preventDefault();
  }
  syncFromDom();
  flush(e?.currentTarget ?? null);
  runAfterFocusedInputFlush(action);
}

function runAfterFocusedInputFlush(action: () => void | Promise<void>): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      void action();
    });
  });
}

function SectionTitleWithLine({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3">
      <h3 className="m-0 shrink-0 text-sm font-medium text-[#111827]">
        {title}
      </h3>
      <div className="h-[0.5px] min-w-0 flex-1 bg-[#3C3C434A]" aria-hidden />
    </div>
  );
}

function DefaultTaxSectionHeader({
  titleId,
  helperId,
  formatMessage,
}: {
  titleId: string;
  helperId: string;
  formatMessage: ReturnType<typeof useIntl>["formatMessage"];
}) {
  const helperText = formatMessage({ id: helperId });
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium text-[#111827]">
          {formatMessage({ id: titleId })}
        </p>
        <BlackTooltip text={helperText} side="top">
          <IoInformationCircle
            className="h-4 w-4 shrink-0 text-[#6B7280]"
            aria-hidden
          />
        </BlackTooltip>
      </div>
    </div>
  );
}

export function TaxSettingsSection() {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const {
    control,
    clearErrors,
    setValue,
    getValues,
    formState: { errors: formErrors },
  } = useFormContext<CompanyProfileFormData>();

  const createTax = useCreateCompanyTax({ showErrorToast: false });
  const updateTax = useUpdateCompanyTax({ showErrorToast: false });
  const deleteTax = useDeleteCompanyTax();

  const taxApiPending =
    createTax.isPending || updateTax.isPending || deleteTax.isPending;

  const watchRates = useWatch({
    control,
    name: "tax_rates",
    defaultValue: EMPTY_TAX_RATES,
  }) as CompanyTaxRate[];
  const watchGroups = useWatch({
    control,
    name: "tax_groups",
    defaultValue: EMPTY_TAX_GROUPS,
  }) as CompanyTaxGroup[];
  const defaultTaxId = useWatch({
    control,
    name: "default_tax_id",
  }) as number | null | undefined;

  const containerClass = `${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`;

  const [singleModalOpen, setSingleModalOpen] = useState(false);
  const [singleEditIndex, setSingleEditIndex] = useState<number | null>(null);
  const [singleName, setSingleName] = useState("");
  const [singleRate, setSingleRate] = useState(DEFAULT_SINGLE_TAX_RATE_INPUT);
  const [singleDesc, setSingleDesc] = useState("");
  const [singleTouched, setSingleTouched] = useState(false);
  const [singleRateTouched, setSingleRateTouched] = useState(false);
  const [singleServerFieldErrors, setSingleServerFieldErrors] =
    useState<CompanyTaxFormFieldErrors>({});

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupEditIndex, setGroupEditIndex] = useState<number | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([]);
  const [groupTouched, setGroupTouched] = useState(false);
  const [groupMembersTouched, setGroupMembersTouched] = useState(false);
  const [groupSelectOpen, setGroupSelectOpen] = useState(false);
  const [groupServerFieldErrors, setGroupServerFieldErrors] =
    useState<CompanyTaxFormFieldErrors>({});
  const groupSelectRef = useRef<HTMLDivElement>(null);
  const singleModalContentRef = useRef<HTMLDivElement>(null);
  const singleModalFooterRef = useRef<HTMLDivElement>(null);
  const groupModalContentRef = useRef<HTMLDivElement>(null);
  const groupModalFooterRef = useRef<HTMLDivElement>(null);

  const flushSingleModalInputs = useCallback((except?: HTMLElement | null) => {
    flushFocusedInputsInContainers(
      [singleModalContentRef.current, singleModalFooterRef.current],
      except,
    );
  }, []);

  const flushGroupModalInputs = useCallback((except?: HTMLElement | null) => {
    flushFocusedInputsInContainers(
      [groupModalContentRef.current, groupModalFooterRef.current],
      except,
    );
  }, []);

  const syncGroupModalFromDom = useCallback(() => {
    const values = readGroupModalFieldsFromDom(groupModalContentRef.current);
    setGroupName(values.name);
    setGroupDesc(values.desc);
    return values;
  }, []);

  const syncSingleModalFromDom = useCallback(() => {
    const values = readSingleModalFieldsFromDom(singleModalContentRef.current);
    setSingleName(values.name);
    setSingleRate(values.rate);
    setSingleDesc(values.desc);
    return values;
  }, []);

  const runGroupModalPointerAction = useCallback(
    (
      action: () => void | Promise<void>,
      e?: React.PointerEvent<HTMLElement>,
    ) => {
      runModalPointerAction(
        syncGroupModalFromDom,
        flushGroupModalInputs,
        action,
        e,
      );
    },
    [syncGroupModalFromDom, flushGroupModalInputs],
  );

  const runSingleModalPointerAction = useCallback(
    (
      action: () => void | Promise<void>,
      e?: React.PointerEvent<HTMLElement>,
    ) => {
      runModalPointerAction(
        syncSingleModalFromDom,
        flushSingleModalInputs,
        action,
        e,
      );
    },
    [syncSingleModalFromDom, flushSingleModalInputs],
  );

  const requestSingleModalAction = useCallback(
    (action: () => void | Promise<void>) => {
      runSingleModalPointerAction(action);
    },
    [runSingleModalPointerAction],
  );

  const requestGroupModalAction = useCallback(
    (action: () => void | Promise<void>) => {
      runGroupModalPointerAction(action);
    },
    [runGroupModalPointerAction],
  );

  const [deleteSingleIndex, setDeleteSingleIndex] = useState<number | null>(
    null,
  );
  const [deleteGroupIndex, setDeleteGroupIndex] = useState<number | null>(null);

  const groupRateInputId = useId();

  useEffect(() => {
    if (!groupSelectOpen) return;
    const onDown = (e: MouseEvent) => {
      if (
        groupSelectRef.current &&
        !groupSelectRef.current.contains(e.target as Node)
      ) {
        setGroupSelectOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [groupSelectOpen]);

  /** Prefer watched rates; fall back to form store when useWatch is briefly empty (e.g. tab refocus + form reset). */
  const taxRatesForUi = useMemo(() => {
    const watched = watchRates ?? EMPTY_TAX_RATES;
    if (watched.length > 0) return watched;
    return getValues("tax_rates") ?? EMPTY_TAX_RATES;
  }, [watchRates, getValues]);

  useEffect(() => {
    if (!groupModalOpen) return;

    const rates = getValues("tax_rates") ?? EMPTY_TAX_RATES;
    if (rates.length === 0) return;

    if (groupEditIndex != null) {
      const row = getValues(`tax_groups.${groupEditIndex}`);
      if (!row) return;
      const members = resolveTaxGroupMemberClientIds(row, rates);
      setGroupMemberIds(members);
      setGroupName(row.name ?? "");
      setGroupDesc(row.internal_description ?? "");
      return;
    }

    setGroupMemberIds((prev) =>
      prev.filter((cid) => rates.some((r) => r.client_id === cid)),
    );
  }, [groupModalOpen, groupEditIndex, watchRates, watchGroups, getValues]);

  const resetSingleModal = () => {
    setSingleName("");
    setSingleRate(DEFAULT_SINGLE_TAX_RATE_INPUT);
    setSingleDesc("");
    setSingleTouched(false);
    setSingleRateTouched(false);
    setSingleServerFieldErrors({});
    setSingleEditIndex(null);
  };

  const resetGroupModal = () => {
    setGroupName("");
    setGroupDesc("");
    setGroupMemberIds([]);
    setGroupTouched(false);
    setGroupMembersTouched(false);
    setGroupServerFieldErrors({});
    setGroupEditIndex(null);
    setGroupSelectOpen(false);
  };

  const openCreateSingle = useCallback(() => {
    const rates = getValues("tax_rates");
    if (!areAllSavedTaxRatesValid(rates)) {
      toast.error(
        formatMessage({ id: "settings.taxValidationCompleteRatesFirst" }),
      );
      return;
    }
    resetSingleModal();
    setSingleModalOpen(true);
  }, [formatMessage, getValues]);

  const openEditSingle = (index: number) => {
    const row = getValues(`tax_rates.${index}`);
    setSingleEditIndex(index);
    setSingleName(row.name);
    setSingleRate(formatSingleTaxRateInput(row.rate_percent ?? DEFAULT_SINGLE_TAX_RATE_INPUT));
    setSingleDesc(row.internal_description ?? "");
    setSingleTouched(false);
    setSingleRateTouched(false);
    setSingleModalOpen(true);
  };

  const openCreateGroup = useCallback(() => {
    const rates = getValues("tax_rates");
    if (rates.length < 2) return;
    if (!areAllSavedTaxRatesValid(rates)) {
      toast.error(
        formatMessage({ id: "settings.taxValidationCompleteRatesFirst" }),
      );
      return;
    }
    resetGroupModal();
    setGroupModalOpen(true);
  }, [formatMessage, getValues]);

  const openEditGroup = (index: number) => {
    const row = getValues(`tax_groups.${index}`);
    const rates = getValues("tax_rates") ?? EMPTY_TAX_RATES;
    const members = resolveTaxGroupMemberClientIds(row, rates);
    if (
      members.length > 0 &&
      (members.length !== (row.member_client_ids?.length ?? 0) ||
        members.some((id, i) => id !== row.member_client_ids[i]))
    ) {
      setValue(`tax_groups.${index}.member_client_ids`, members, {
        shouldDirty: false,
        shouldTouch: false,
        shouldValidate: false,
      });
    }
    setGroupEditIndex(index);
    setGroupName(row.name ?? "");
    setGroupDesc(row.internal_description ?? "");
    setGroupMemberIds(members);
    setGroupTouched(false);
    setGroupMembersTouched(false);
    setGroupModalOpen(true);
  };

  const closeSingleModal = () => {
    setSingleModalOpen(false);
    resetSingleModal();
  };

  const closeGroupModal = () => {
    setGroupModalOpen(false);
    resetGroupModal();
  };

  const closeSingleModalRef = useRef(closeSingleModal);
  closeSingleModalRef.current = closeSingleModal;
  const closeGroupModalRef = useRef(closeGroupModal);
  closeGroupModalRef.current = closeGroupModal;

  useEffect(() => {
    if (!groupModalOpen) return;
    let detachCloseButton: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      detachCloseButton = attachModalCloseButtonPointerAction(
        TAX_GROUP_MODAL_DIALOG_CLASS,
        () =>
          requestGroupModalAction(() => closeGroupModalRef.current()),
      );
    }, 0);
    return () => {
      window.clearTimeout(timer);
      detachCloseButton?.();
    };
  }, [groupModalOpen, requestGroupModalAction]);

  useEffect(() => {
    if (!singleModalOpen) return;
    let detachCloseButton: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      detachCloseButton = attachModalCloseButtonPointerAction(
        TAX_SINGLE_MODAL_DIALOG_CLASS,
        () =>
          requestSingleModalAction(() => closeSingleModalRef.current()),
      );
    }, 0);
    return () => {
      window.clearTimeout(timer);
      detachCloseButton?.();
    };
  }, [singleModalOpen, requestSingleModalAction]);

  const singleNameError = useMemo(() => {
    if (!singleTouched) return null;
    const t = singleName.trim();
    if (!t)
      return formatMessage({ id: "settings.taxValidationNameRequired" });
    if (t.length > 100)
      return formatMessage({ id: "settings.taxValidationNameMax" });
    return null;
  }, [singleTouched, singleName, formatMessage]);

  const singleRateError = useMemo(() => {
    if (!singleRateTouched) return null;
    const n = parseTaxRatePercentInput(singleRate);
    if (!isTaxRatePercentInRange(n))
      return formatMessage({ id: "settings.taxValidationRateRange" });
    return null;
  }, [singleRateTouched, singleRate, formatMessage]);

  const groupNameError = useMemo(() => {
    if (!groupTouched) return null;
    const t = groupName.trim();
    if (!t)
      return formatMessage({ id: "settings.taxValidationNameRequired" });
    if (t.length > 100)
      return formatMessage({ id: "settings.taxValidationNameMax" });
    return null;
  }, [groupTouched, groupName, formatMessage]);

  const groupMembersError = useMemo(() => {
    if (!groupMembersTouched) return null;
    if (groupMemberIds.length < 2)
      return formatMessage({ id: "settings.taxValidationSelectTwoTaxes" });
    return null;
  }, [groupMembersTouched, groupMemberIds.length, formatMessage]);

  const groupSumError = useMemo(() => {
    if (!groupMembersTouched || groupMemberIds.length < 2) return null;
    const sum = sumRatesForMembers(taxRatesForUi, groupMemberIds);
    if (sum > 100)
      return formatMessage({ id: "settings.taxValidationGroupSumMax" });
    return null;
  }, [groupMembersTouched, groupMemberIds, taxRatesForUi, formatMessage]);

  const groupCombinedRateDisplay = useMemo(() => {
    const sum = sumRatesForMembers(taxRatesForUi, groupMemberIds);
    if (!Number.isFinite(sum)) return formatTaxRatePercentDisplay("0");
    return formatTaxRatePercentDisplay(String(sum));
  }, [taxRatesForUi, groupMemberIds]);

  const resolvedSingleNameError =
    singleServerFieldErrors.name ?? singleNameError;
  const resolvedSingleRateError =
    singleServerFieldErrors.rate ?? singleRateError;
  const resolvedSingleDescError = singleServerFieldErrors.description ?? null;

  const resolvedGroupNameError = groupServerFieldErrors.name ?? groupNameError;
  const resolvedGroupMembersError =
    groupServerFieldErrors.members ?? groupMembersError;
  const resolvedGroupSumError = groupServerFieldErrors.rate ?? groupSumError;
  const resolvedGroupDescError = groupServerFieldErrors.description ?? null;

  const handleSaveSingle = async () => {
    setSingleTouched(true);
    setSingleRateTouched(true);
    setSingleServerFieldErrors({});
    const domFields = readSingleModalFieldsFromDom(singleModalContentRef.current);
    setSingleName(domFields.name);
    setSingleRate(domFields.rate);
    setSingleDesc(domFields.desc);
    const nameOk =
      domFields.name.trim().length > 0 && domFields.name.trim().length <= 100;
    const n = parseTaxRatePercentInput(domFields.rate);
    const rateOk = isTaxRatePercentInRange(n);
    if (!nameOk || !rateOk) return;

    const trimmedName = domFields.name.trim().slice(0, 100);
    const trimmedDesc = domFields.desc.trim().slice(0, 100);
    const rateStr = clampTaxRatePercentInput(domFields.rate);
    const list = getValues("tax_rates");
    const isFirst = list.length === 0;

    try {
      if (singleEditIndex != null) {
        const prev = getValues(`tax_rates.${singleEditIndex}`);
        if (prev.id == null) {
          toast.error(
            formatMessage({ id: "settings.taxApiMissingServerId" }),
          );
          return;
        }
        const isDefault = isDefaultTaxId(prev.id, defaultTaxId);
        const updated = (await updateTax.mutateAsync({
          id: prev.id,
          client_id: prev.client_id,
          name: trimmedName,
          rate_percent: rateStr,
          internal_description: trimmedDesc,
          is_default: isDefault,
        })) as CompanyTaxRate;
        const merged: CompanyTaxRate = {
          ...prev,
          ...updated,
          client_id: prev.client_id,
          is_default: isDefault,
        };
        const next = [...list];
        next[singleEditIndex] = merged;
        setValue("tax_rates", next, {
          shouldDirty: false,
          shouldTouch: false,
          shouldValidate: false,
        });
      } else {
        const client_id = newTaxClientId();
        const row = (await createTax.mutateAsync({
          client_id,
          name: trimmedName,
          rate_percent: rateStr,
          internal_description: trimmedDesc,
          is_default: isFirst,
        })) as CompanyTaxRate;
        const merged: CompanyTaxRate = {
          ...row,
          client_id,
          is_default: isFirst,
        };
        setValue("tax_rates", [...list, merged], {
          shouldDirty: false,
          shouldTouch: false,
          shouldValidate: false,
        });
        if (isFirst && merged.id != null) {
          setValue("default_tax_id", merged.id, {
            shouldDirty: false,
            shouldTouch: false,
          });
        }
      }
      closeSingleModal();
    } catch (error) {
      const fieldErrors = companyTaxFieldErrorsFromBackend(error);
      setSingleServerFieldErrors(fieldErrors);
      if (!hasCompanyTaxFieldErrors(fieldErrors)) {
        toast.error(
          getBackendErrorMessage(error) ||
            formatMessage({ id: "settings.taxApiSaveFailed" }),
        );
      }
    }
  };

  const handleSaveGroup = async () => {
    setGroupTouched(true);
    setGroupMembersTouched(true);
    setGroupServerFieldErrors({});
    const domFields = readGroupModalFieldsFromDom(groupModalContentRef.current);
    setGroupName(domFields.name);
    setGroupDesc(domFields.desc);
    const nameOk =
      domFields.name.trim().length > 0 && domFields.name.trim().length <= 100;
    const membersOk = groupMemberIds.length >= 2;
    const rates = getValues("tax_rates");
    const sum = sumRatesForMembers(rates, groupMemberIds);
    const sumOk = sum <= 100;
    if (!nameOk || !membersOk || !sumOk) return;

    const trimmedName = domFields.name.trim().slice(0, 100);
    const trimmedDesc = domFields.desc.trim().slice(0, 100);
    const tax_rate_ids = groupMemberIds
      .map((cid) => rates.find((tr) => tr.client_id === cid)?.id)
      .filter((x): x is number => typeof x === "number" && !Number.isNaN(x));

    if (tax_rate_ids.length < 2) {
      toast.error(
        formatMessage({ id: "settings.taxValidationSelectTwoTaxes" }),
      );
      return;
    }

    const groups = getValues("tax_groups");

    try {
      if (groupEditIndex != null) {
        const prev = getValues(`tax_groups.${groupEditIndex}`);
        if (prev.id == null) {
          toast.error(
            formatMessage({ id: "settings.taxApiMissingServerId" }),
          );
          return;
        }
        const isDefault = isDefaultTaxId(prev.id, defaultTaxId);
        const updated = (await updateTax.mutateAsync({
          id: prev.id,
          client_id: prev.client_id,
          is_group: true,
          rates,
          name: trimmedName,
          internal_description: trimmedDesc,
          tax_rate_ids,
          is_default: isDefault,
        })) as CompanyTaxGroup;
        const merged: CompanyTaxGroup = {
          ...prev,
          ...updated,
          client_id: prev.client_id,
          member_client_ids: [...groupMemberIds],
          member_tax_ids: tax_rate_ids,
          is_default: isDefault,
        };
        const next = [...groups];
        next[groupEditIndex] = merged;
        setValue("tax_groups", next, {
          shouldDirty: false,
          shouldTouch: false,
          shouldValidate: false,
        });
      } else {
        const client_id = newTaxClientId();
        const row = (await createTax.mutateAsync({
          client_id,
          is_group: true,
          rates,
          name: trimmedName,
          internal_description: trimmedDesc,
          tax_rate_ids,
        })) as CompanyTaxGroup;
        setValue(
          "tax_groups",
          [...groups, {
            ...row,
            client_id,
            member_client_ids: [...groupMemberIds],
            member_tax_ids: tax_rate_ids,
          }],
          {
            shouldDirty: false,
            shouldTouch: false,
            shouldValidate: false,
          },
        );
      }
      closeGroupModal();
    } catch (error) {
      const fieldErrors = companyTaxFieldErrorsFromBackend(error);
      setGroupServerFieldErrors(fieldErrors);
      if (!hasCompanyTaxFieldErrors(fieldErrors)) {
        toast.error(
          getBackendErrorMessage(error) ||
            formatMessage({ id: "settings.taxApiSaveFailed" }),
        );
      }
    }
  };

  const applyDefaultTaxLocally = useCallback(
    (selectedId: number) => {
      setValue("default_tax_id", selectedId, {
        shouldDirty: false,
        shouldTouch: false,
      });
      const rates = getValues("tax_rates") ?? EMPTY_TAX_RATES;
      const groups = getValues("tax_groups") ?? EMPTY_TAX_GROUPS;
      setValue(
        "tax_rates",
        rates.map((r) => ({
          ...r,
          is_default: r.id != null && r.id === selectedId,
        })),
        { shouldDirty: false, shouldTouch: false, shouldValidate: false },
      );
      setValue(
        "tax_groups",
        groups.map((g) => ({
          ...g,
          is_default: g.id != null && g.id === selectedId,
        })),
        { shouldDirty: false, shouldTouch: false, shouldValidate: false },
      );
    },
    [getValues, setValue],
  );

  const handleDefaultRateChange = async (index: number) => {
    const row = getValues(`tax_rates.${index}`);
    if (
      row?.id == null ||
      isDefaultTaxId(row.id, defaultTaxId) ||
      taxApiPending
    ) {
      return;
    }
    try {
      await updateTax.mutateAsync({
        id: row.id,
        client_id: row.client_id,
        name: row.name?.trim() ?? "",
        rate_percent: row.rate_percent ?? "0",
        internal_description: row.internal_description ?? "",
        is_default: true,
      });
      applyDefaultTaxLocally(row.id);
    } catch (error) {
      toast.error(
        getBackendErrorMessage(error) ||
          formatMessage({ id: "settings.taxApiSaveFailed" }),
      );
    }
  };

  const handleDefaultGroupChange = async (groupIndex: number) => {
    const g = getValues(`tax_groups.${groupIndex}`);
    const rates = getValues("tax_rates") ?? EMPTY_TAX_RATES;
    if (
      g?.id == null ||
      isDefaultTaxId(g.id, defaultTaxId) ||
      taxApiPending
    ) {
      return;
    }
    const memberClientIds = resolveTaxGroupMemberClientIds(g, rates);
    const tax_rate_ids = memberClientIds
      .map((cid) => rates.find((tr) => tr.client_id === cid)?.id)
      .filter((x): x is number => typeof x === "number" && !Number.isNaN(x));
    if (tax_rate_ids.length < 2) {
      toast.error(
        formatMessage({ id: "settings.taxValidationSelectTwoTaxes" }),
      );
      return;
    }
    try {
      await updateTax.mutateAsync({
        id: g.id,
        client_id: g.client_id,
        is_group: true,
        rates,
        name: g.name?.trim() ?? "",
        internal_description: g.internal_description ?? "",
        tax_rate_ids,
        is_default: true,
      });
      applyDefaultTaxLocally(g.id);
    } catch (error) {
      toast.error(
        getBackendErrorMessage(error) ||
          formatMessage({ id: "settings.taxApiSaveFailed" }),
      );
    }
  };

  const pickNextDefaultTaxId = (
    rates: CompanyTaxRate[],
    groups: CompanyTaxGroup[],
    excludeId?: number,
  ): number | null => {
    const rate = rates.find((r) => r.id != null && r.id !== excludeId);
    if (rate?.id != null) return rate.id;
    const group = groups.find((g) => g.id != null && g.id !== excludeId);
    if (group?.id != null) return group.id;
    return null;
  };

  const confirmRemoveSingle = async () => {
    if (deleteSingleIndex == null) return;
    const index = deleteSingleIndex;
    const list = getValues("tax_rates");
    const row = list[index];
    const wasDefault = row?.id != null && row.id === getValues("default_tax_id");
    setDeleteSingleIndex(null);
    if (!row) return;
    try {
      if (row.id != null) {
        await deleteTax.mutateAsync(row.id);
      }
      const next = list.filter((_, i) => i !== index);
      if (wasDefault) {
        const groups = getValues("tax_groups");
        setValue("default_tax_id", pickNextDefaultTaxId(next, groups, row.id), {
          shouldDirty: true,
          shouldTouch: true,
        });
      }
      setValue("tax_rates", next, {
        shouldDirty: true,
        shouldTouch: true,
      });
    } catch {
      /* mutation hook surfaces errors */
    }
  };

  const confirmRemoveGroup = async () => {
    if (deleteGroupIndex == null) return;
    const gi = deleteGroupIndex;
    const groups = getValues("tax_groups");
    const g = groups[gi];
    const wasDefault = g?.id != null && g.id === getValues("default_tax_id");
    setDeleteGroupIndex(null);
    if (!g) return;
    try {
      if (g.id != null) {
        await deleteTax.mutateAsync(g.id);
      }
      const next = groups.filter((_, i) => i !== gi);
      if (wasDefault) {
        const rates = getValues("tax_rates");
        setValue("default_tax_id", pickNextDefaultTaxId(rates, next, g.id), {
          shouldDirty: true,
          shouldTouch: true,
        });
      }
      setValue("tax_groups", next, {
        shouldDirty: true,
        shouldTouch: true,
      });
    } catch {
      /* mutation hook surfaces errors */
    }
  };

  const toggleGroupMember = (clientId: string) => {
    setGroupMemberIds((prev) =>
      prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId],
    );
    setGroupMembersTouched(true);
    setGroupServerFieldErrors((prev) => ({ ...prev, members: undefined, rate: undefined }));
  };

  const taxOptionsForMultiSelect = taxRatesForUi;

  const canCreateGroup = taxRatesForUi.length >= 2;

  return (
    <div className={containerClass}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <h2 className="text-lg font-medium text-[#111827] py-[12px]">
          {formatMessage({ id: "settings.taxSettings" })}
        </h2>
        <div className="flex flex-wrap items-center gap-3 pb-3 sm:pb-0">
          <SyncfusionButton
            type="button"
            variant="outline"
            onClick={openCreateSingle}
            className="shrink-0"
          >
            {formatMessage({ id: "settings.taxCreateTaxRate" })}
          </SyncfusionButton>
          <button
            type="button"
            disabled={!canCreateGroup}
            onClick={openCreateGroup}
            title={
              !canCreateGroup
                ? formatMessage({ id: "settings.taxCreateGroupNeedTwo" })
                : undefined
            }
            className={`text-sm font-medium shrink-0 bg-transparent border-0 p-0 cursor-pointer ${
              canCreateGroup
                ? "text-[#111827] hover:underline"
                : "text-[#9CA3AF] cursor-not-allowed"
            }`}
          >
            {formatMessage({ id: "settings.taxCreateTaxGroup" })}
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <div className="min-w-0">
            <Controller
              name="tax_id_name"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  placeholder={formatMessage({
                    id: "settings.taxIdNamePlaceholder",
                  })}
                  label={formatMessage({ id: "settings.taxIdName" })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("tax_id_name")}
                  error={!!formErrors.tax_id_name}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="tax_id_name"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>
          <div className="min-w-0">
            <Controller
              name="tax_id"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  label={formatMessage({ id: "settings.taxIdNumber" })}
                  placeholder={formatMessage({
                    id: "settings.taxIdNumberPlaceholder",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("tax_id")}
                  error={!!formErrors.tax_id}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="tax_id"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>
        </div>
        <p className="text-sm text-[#6B7280] -mt-2">
          {formatMessage({ id: "settings.taxIdInvoiceHelper" })}
        </p>

        <DefaultTaxSectionHeader
          titleId="settings.taxDefaultRate"
          helperId="settings.taxDefaultRateHelper"
          formatMessage={formatMessage}
        />

        {watchRates.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-10 px-4 text-center">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F3F4F6] text-xl font-semibold text-[#9CA3AF]"
              aria-hidden
            >
              %
            </div>
            <p className="text-base font-semibold text-[#111827]">
              {formatMessage({ id: "settings.taxNoRatesTitle" })}
            </p>
            <p className="max-w-md text-sm text-[#6B7280]">
              {formatMessage({ id: "settings.taxNoRatesDescription" })}
            </p>
            <SyncfusionButton
              type="button"
              variant="primary"
              onClick={openCreateSingle}
              className="mt-1"
            >
              {formatMessage({ id: "settings.taxCreateTaxRate" })}
            </SyncfusionButton>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {watchRates.map((r, index) => {
              const inGroup = isTaxClientInAnyGroup(r.client_id, watchGroups);
              return (
                <div
                  key={r.client_id}
                  className="flex flex-col gap-3 rounded-lg border border-[#E5E7EB] p-3 lg:flex-row lg:items-start lg:gap-4"
                >
                  <div className="flex items-start gap-2 lg:shrink-0">
                    <label className="mt-1 flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="default_tax_id"
                        className="h-4 w-4 shrink-0 accent-[#111827]"
                        checked={
                          r.id != null && defaultTaxId != null && defaultTaxId === r.id
                        }
                        onChange={() => {
                          void handleDefaultRateChange(index);
                        }}
                        disabled={taxApiPending || r.id == null}
                        aria-label={formatMessage({
                          id: "settings.taxDefaultRate",
                        })}
                      />
                    </label>
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="text-sm font-semibold text-[#111827] break-words">
                      {r.name ?? ""}
                    </div>
                    <div className="text-sm text-[#374151]">
                      {formatMessage({ id: "settings.taxRatePercent" })}:{" "}
                      {formatTaxRatePercentDisplay(r.rate_percent ?? "0")}
                    </div>
                    {r.internal_description ? (
                      <div className="text-sm text-[#6B7280] break-words">
                        {r.internal_description}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
                    <button
                      type="button"
                      className="text-sm font-medium text-[#111827] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                      onClick={() => openEditSingle(index)}
                    >
                      {formatMessage({ id: "settings.taxEdit" })}
                    </button>
                    <button
                      type="button"
                      disabled={inGroup}
                      title={
                        inGroup
                          ? formatMessage({
                              id: "settings.taxRemoveDisabledInGroup",
                            })
                          : undefined
                      }
                      className={`text-sm font-medium bg-transparent border-0 p-0 ${
                        inGroup
                          ? "text-[#9CA3AF] cursor-not-allowed"
                          : "text-[#111827] hover:underline cursor-pointer"
                      }`}
                      onClick={() => {
                        if (!inGroup) setDeleteSingleIndex(index);
                      }}
                    >
                      {formatMessage({ id: "settings.taxRemove" })}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {watchGroups.length > 0 ? (
          <div className="flex flex-col gap-3">
            <SectionTitleWithLine
              title={formatMessage({ id: "settings.taxGroupSectionTitle" })}
            />
            <div className="flex flex-col gap-3">
              {watchGroups.map((g, gi) => {
                const memberClientIds = resolveTaxGroupMemberClientIds(
                  g,
                  watchRates,
                );
                const members = memberClientIds
                  .map((cid) => watchRates.find((t) => t.client_id === cid))
                  .filter(Boolean) as CompanyTaxRate[];
                const total = sumRatesForMembers(watchRates, memberClientIds);
                return (
                  <div
                    key={g.client_id}
                    className="flex flex-col gap-3 rounded-lg border border-[#E5E7EB] p-3 lg:flex-row lg:items-start lg:gap-4"
                  >
                    <div className="flex items-start gap-2 lg:shrink-0">
                      <label className="mt-1 flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="default_tax_id"
                          className="h-4 w-4 shrink-0 accent-[#111827]"
                          checked={
                            g.id != null &&
                            defaultTaxId != null &&
                            defaultTaxId === g.id
                          }
                          onChange={() => {
                            void handleDefaultGroupChange(gi);
                          }}
                          disabled={taxApiPending || g.id == null}
                          aria-label={formatMessage({
                            id: "settings.taxDefaultRate",
                          })}
                        />
                      </label>
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col gap-2">
                      <div className="text-sm font-semibold text-[#111827] break-words">
                        {g.name}
                      </div>
                      <div className="text-sm text-[#374151]">
                        {formatMessage({ id: "settings.taxRatePercent" })}:{" "}
                        {Number.isFinite(total) ? `${total} %` : "—"}
                      </div>
                      <ul className="list-none space-y-1 pl-0 text-xs text-[#6B7280]">
                        {members.map((m) => (
                          <li key={m.client_id}>
                            {m.name} — {formatTaxRatePercentDisplay(m.rate_percent)}
                          </li>
                        ))}
                      </ul>
                      {g.internal_description ? (
                        <div className="text-sm text-[#6B7280] break-words">
                          {g.internal_description}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
                      <button
                        type="button"
                        className="text-sm font-medium text-[#111827] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                        onClick={() => openEditGroup(gi)}
                      >
                        {formatMessage({ id: "settings.taxEdit" })}
                      </button>
                      <button
                        type="button"
                        className="text-sm font-medium text-[#111827] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                        onClick={() => setDeleteGroupIndex(gi)}
                      >
                        {formatMessage({ id: "settings.taxRemove" })}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {singleModalOpen ? (
        <Modal
          isOpen={singleModalOpen}
          className={TAX_SINGLE_MODAL_DIALOG_CLASS}
          onClose={() => requestSingleModalAction(closeSingleModal)}
          title={formatMessage({
            id:
              singleEditIndex != null
                ? "settings.taxSingleModalEditTitle"
                : "settings.taxSingleModalAddTitle",
          })}
          maxWidth="440px"
          closeButtonLabel={formatMessage({ id: "addClient.modalClose" })}
          footer={
            <div
              ref={singleModalFooterRef}
              className="flex w-full flex-wrap items-center justify-end gap-2"
            >
              <button
                type="button"
                className={MODAL_FOOTER_OUTLINE_BUTTON_CLASS}
                onPointerDown={(e) =>
                  runSingleModalPointerAction(closeSingleModal, e)
                }
              >
                {formatMessage({ id: "settings.cancel" })}
              </button>
              <button
                type="button"
                disabled={taxApiPending}
                className={MODAL_FOOTER_PRIMARY_BUTTON_CLASS}
                onPointerDown={(e) => {
                  if (taxApiPending) return;
                  runSingleModalPointerAction(handleSaveSingle, e);
                }}
              >
                {formatMessage({ id: "settings.save" })}
              </button>
            </div>
          }
        >
          <div ref={singleModalContentRef} className="flex flex-col gap-4 pt-1">
            <div className="flex flex-col gap-1">
              <SyncfusionInput
                id={TAX_SINGLE_MODAL_NAME_INPUT_ID}
                label={formatMessage({ id: "settings.taxName" })}
                placeholder={formatMessage({
                  id: "settings.taxNamePlaceholder",
                })}
                value={singleName}
                maxLength={100}
                change={(e: { value?: string }) => {
                  setSingleName(e.value ?? "");
                  setSingleTouched(true);
                  setSingleServerFieldErrors((prev) => ({ ...prev, name: undefined }));
                }}
                blur={(e: { value?: string }) => {
                  setSingleName(e.value ?? "");
                }}
                error={Boolean(resolvedSingleNameError)}
                floatLabelType="Never"
              />
              {resolvedSingleNameError ? (
                <FieldErrorMessage message={resolvedSingleNameError} className="mt-0.5" />
              ) : null}
            </div>
            <div className="flex flex-col gap-1">
              <SyncfusionInput
                id={TAX_SINGLE_MODAL_RATE_INPUT_ID}
                label={formatMessage({ id: "settings.taxRatePercent" })}
                type="number"
                htmlAttributes={{ min: "0", max: "100", step: "any" }}
                value={singleRate}
                change={(e: { value?: string }) => {
                  const v = e.value != null ? String(e.value) : "";
                  setSingleRate(v);
                  setSingleRateTouched(true);
                  setSingleServerFieldErrors((prev) => ({ ...prev, rate: undefined }));
                }}
                blur={(e: { value?: string }) => {
                  const v = e.value != null ? String(e.value).trim() : "";
                  setSingleRate(v ? formatSingleTaxRateInput(v) : "");
                }}
                error={Boolean(resolvedSingleRateError)}
                floatLabelType="Never"
              />
              {resolvedSingleRateError ? (
                <FieldErrorMessage message={resolvedSingleRateError} className="mt-0.5" />
              ) : null}
            </div>
            <div className="flex flex-col gap-1">
              <SyncfusionInput
                id={TAX_SINGLE_MODAL_DESC_INPUT_ID}
                label={formatMessage({
                  id: "settings.taxInternalDescription",
                })}
                placeholder={formatMessage({
                  id: "settings.taxInternalDescriptionPlaceholder",
                })}
                value={singleDesc}
                maxLength={100}
                change={(e: { value?: string }) => {
                  setSingleDesc(e.value ?? "");
                  setSingleServerFieldErrors((prev) => ({
                    ...prev,
                    description: undefined,
                  }));
                }}
                blur={(e: { value?: string }) => {
                  setSingleDesc(e.value ?? "");
                }}
                error={Boolean(resolvedSingleDescError)}
                floatLabelType="Never"
              />
              {resolvedSingleDescError ? (
                <FieldErrorMessage
                  message={resolvedSingleDescError}
                  className="mt-0.5"
                />
              ) : null}
            </div>
          </div>
        </Modal>
      ) : null}

      {groupModalOpen ? (
        <Modal
          isOpen={groupModalOpen}
          className={TAX_GROUP_MODAL_DIALOG_CLASS}
          onClose={() => requestGroupModalAction(closeGroupModal)}
          title={formatMessage({
            id:
              groupEditIndex != null
                ? "settings.taxGroupModalEditTitle"
                : "settings.taxGroupModalAddTitle",
          })}
          maxWidth="440px"
          closeButtonLabel={formatMessage({ id: "addClient.modalClose" })}
          footer={
            <div
              ref={groupModalFooterRef}
              className="flex w-full flex-wrap items-center justify-end gap-2"
            >
              <button
                type="button"
                className={MODAL_FOOTER_OUTLINE_BUTTON_CLASS}
                onPointerDown={(e) =>
                  runGroupModalPointerAction(closeGroupModal, e)
                }
              >
                {formatMessage({ id: "settings.cancel" })}
              </button>
              <button
                type="button"
                disabled={taxApiPending}
                className={MODAL_FOOTER_PRIMARY_BUTTON_CLASS}
                onPointerDown={(e) => {
                  if (taxApiPending) return;
                  runGroupModalPointerAction(handleSaveGroup, e);
                }}
              >
                {formatMessage({ id: "settings.save" })}
              </button>
            </div>
          }
        >
          <div ref={groupModalContentRef} className="flex flex-col gap-4 pt-1">
            <div className="flex flex-col gap-1">
              <SyncfusionInput
                id={TAX_GROUP_MODAL_NAME_INPUT_ID}
                label={formatMessage({ id: "settings.taxGroupName" })}
                placeholder={formatMessage({
                  id: "settings.taxNamePlaceholder",
                })}
                value={groupName}
                maxLength={100}
                change={(e: { value?: string }) => {
                  setGroupName(e.value ?? "");
                  setGroupTouched(true);
                  setGroupServerFieldErrors((prev) => ({ ...prev, name: undefined }));
                }}
                blur={(e: { value?: string }) => {
                  setGroupName(e.value ?? "");
                }}
                error={Boolean(resolvedGroupNameError)}
                floatLabelType="Never"
              />
              {resolvedGroupNameError ? (
                <FieldErrorMessage message={resolvedGroupNameError} className="mt-0.5" />
              ) : null}
            </div>

            <div className="flex flex-col gap-1" ref={groupSelectRef}>
              <FormLabel>
                {formatMessage({ id: "settings.taxGroupMembersLabel" })}
              </FormLabel>
              <button
                type="button"
                onPointerDown={(e) =>
                  runGroupModalPointerAction(
                    () => setGroupSelectOpen((open) => !open),
                    e,
                  )
                }
                className="flex min-h-[40px] w-full flex-wrap items-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-start text-sm text-[#374151] hover:border-[#9CA3AF]"
              >
                {groupMemberIds.length === 0 ? (
                  <span className="text-[#9CA3AF]">
                    {formatMessage({ id: "settings.taxGroupMembersPlaceholder" })}
                  </span>
                ) : (
                  <span className="break-words">
                    {groupMemberIds
                      .map(
                        (cid) =>
                          findTaxRateForMemberRef(
                            cid,
                            taxOptionsForMultiSelect,
                          )?.name ?? "",
                      )
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                )}
              </button>
              {groupSelectOpen ? (
                <div className="max-h-48 overflow-auto rounded-md border border-[#E5E7EB] bg-white py-1 shadow-sm">
                  {taxOptionsForMultiSelect.map((t) => {
                    const checked = groupMemberIds.includes(t.client_id);
                    return (
                      <button
                        key={t.client_id}
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 text-start text-sm hover:bg-[#F3F4F6]"
                        onPointerDown={(e) =>
                          runGroupModalPointerAction(
                            () => toggleGroupMember(t.client_id),
                            e,
                          )
                        }
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? "border-[#111827] bg-[#111827]"
                              : "border-[#D1D5DB]"
                          }`}
                          aria-hidden
                        >
                          {checked ? (
                            <span className="text-[10px] text-white">✓</span>
                          ) : null}
                        </span>
                        <span className="min-w-0 flex-1 break-words">
                          {t.name}{" "}
                          <span className="text-[#6B7280]">
                            ({formatTaxRatePercentDisplay(t.rate_percent)})
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
              {resolvedGroupMembersError ? (
                <FieldErrorMessage
                  message={resolvedGroupMembersError}
                  className="mt-0.5"
                />
              ) : null}
            </div>

            <div className="flex flex-col gap-1">
              <FormLabel htmlFor={groupRateInputId}>
                {formatMessage({ id: "settings.taxRatePercent" })}
              </FormLabel>
              <div
                id={groupRateInputId}
                role="textbox"
                aria-readonly="true"
                className="flex min-h-[40px] w-full items-center rounded-md border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-sm text-[#374151]"
              >
                {groupCombinedRateDisplay}
              </div>
              <ul className="list-none space-y-0.5 pl-0 text-xs text-[#6B7280]">
                {groupMemberIds.map((cid) => {
                  const t = findTaxRateForMemberRef(
                    cid,
                    taxOptionsForMultiSelect,
                  );
                  if (!t) return null;
                  return (
                    <li key={cid}>
                      {t.name} — {formatTaxRatePercentDisplay(t.rate_percent)}
                    </li>
                  );
                })}
              </ul>
              {resolvedGroupSumError ? (
                <FieldErrorMessage message={resolvedGroupSumError} className="mt-0.5" />
              ) : null}
            </div>

            <div className="flex flex-col gap-1">
              <SyncfusionInput
                id={TAX_GROUP_MODAL_DESC_INPUT_ID}
                label={formatMessage({
                  id: "settings.taxInternalDescription",
                })}
                placeholder={formatMessage({
                  id: "settings.taxInternalDescriptionPlaceholder",
                })}
                value={groupDesc}
                maxLength={100}
                change={(e: { value?: string }) => {
                  setGroupDesc(e.value ?? "");
                  setGroupServerFieldErrors((prev) => ({
                    ...prev,
                    description: undefined,
                  }));
                }}
                blur={(e: { value?: string }) => {
                  setGroupDesc(e.value ?? "");
                }}
                error={Boolean(resolvedGroupDescError)}
                floatLabelType="Never"
              />
              {resolvedGroupDescError ? (
                <FieldErrorMessage
                  message={resolvedGroupDescError}
                  className="mt-0.5"
                />
              ) : null}
            </div>
          </div>
        </Modal>
      ) : null}

      <DeleteConfirmationModal
        isOpen={deleteSingleIndex != null}
        title={formatMessage({ id: "settings.taxDeleteSingleTitle" })}
        message={formatMessage({ id: "settings.taxDeleteSingleMessage" })}
        cancelLabel={formatMessage({ id: "settings.cancel" })}
        confirmLabel={formatMessage({ id: "settings.taxRemove" })}
        onClose={() => setDeleteSingleIndex(null)}
        onConfirm={() => void confirmRemoveSingle()}
        confirmDisabled={taxApiPending}
      />

      <DeleteConfirmationModal
        isOpen={deleteGroupIndex != null}
        title={formatMessage({ id: "settings.taxDeleteGroupTitle" })}
        message={formatMessage({ id: "settings.taxDeleteGroupMessage" })}
        cancelLabel={formatMessage({ id: "settings.cancel" })}
        confirmLabel={formatMessage({ id: "settings.taxRemove" })}
        onClose={() => setDeleteGroupIndex(null)}
        onConfirm={() => void confirmRemoveGroup()}
        confirmDisabled={taxApiPending}
      />
    </div>
  );
}
