import { createDefaultScheduleRow, computeScheduleAllocation } from "./calculations";
import {
  defaultValueType,
  isDepositOnlyMode,
  isFixedValueType,
  isPaymentScheduleMode,
  isPercentageValueType,
  resolvePaymentScheduleModeValues,
} from "./deposit-payment-schedule-enums";
import type {
  DepositPaymentConfig,
  DepositPaymentDraftState,
} from "./types";

export type DepositValidationField = "mode" | "value" | "schedule";

export interface DepositValidationResult {
  field?: DepositValidationField;
  messageId: string;
  messageValues?: Record<string, string>;
}

export function validateDepositDraft(
  draft: DepositPaymentDraftState,
  jobTotal: number,
  enums: Record<string, unknown> | undefined | null,
): DepositValidationResult | null {
  if (draft.mode == null) {
    return {
      field: "mode",
      messageId: "quotes.form.depositSchedule.validation.modeRequired",
    };
  }

  if (isDepositOnlyMode(draft.mode, enums)) {
    return validateDepositOnly(draft, jobTotal, enums);
  }

  if (isPaymentScheduleMode(draft.mode, enums)) {
    return validatePaymentSchedule(draft, jobTotal, enums);
  }

  return {
    field: "mode",
    messageId: "quotes.form.depositSchedule.validation.modeRequired",
  };
}

function validateDepositOnly(
  draft: DepositPaymentDraftState,
  jobTotal: number,
  enums: Record<string, unknown> | undefined | null,
): DepositValidationResult | null {
  const value = Number(draft.value);
  if (!Number.isFinite(value) || value <= 0) {
    return {
      field: "value",
      messageId: "quotes.form.depositSchedule.validation.depositGreaterThanZero",
    };
  }

  if (isPercentageValueType(draft.valueType, enums) && value > 100) {
    return {
      field: "value",
      messageId: "quotes.form.depositSchedule.validation.percentageMax",
    };
  }

  if (isFixedValueType(draft.valueType, enums) && value > jobTotal) {
    return {
      field: "value",
      messageId: "quotes.form.depositSchedule.validation.depositExceedsTotal",
      messageValues: { total: "__TOTAL__" },
    };
  }

  return null;
}

function validatePaymentSchedule(
  draft: DepositPaymentDraftState,
  jobTotal: number,
  enums: Record<string, unknown> | undefined | null,
): DepositValidationResult | null {
  const values = [draft.value, ...draft.rows.map((row) => row.value)];
  const hasEmptyOrZero = values.some(
    (value) => !Number.isFinite(value) || value <= 0,
  );
  if (hasEmptyOrZero) {
    return {
      field: "schedule",
      messageId:
        "quotes.form.depositSchedule.validation.paymentGreaterThanZero",
    };
  }

  const config: DepositPaymentConfig = {
    mode: draft.mode!,
    valueType: draft.valueType,
    value: draft.value,
    description: draft.description,
    isDepositRequired: draft.isDepositRequired,
    rows: draft.rows,
  };
  const allocation = computeScheduleAllocation(config, jobTotal, enums);
  if (!allocation.isBalanced) {
    return {
      field: "schedule",
      messageId:
        "quotes.form.depositSchedule.validation.scheduleMustEqualTotal",
    };
  }
  return null;
}

export function validateDepositConfig(
  config: DepositPaymentConfig | null,
  jobTotal: number,
  enums: Record<string, unknown> | undefined | null,
): DepositValidationResult | null {
  if (!config) return null;
  const draft = configToDraft(config, enums);
  return validateDepositDraft(draft, jobTotal, enums);
}

export function draftToConfig(
  draft: DepositPaymentDraftState,
  options?: {
    /** When description is empty, persist this label (e.g. "Payment 1" / "دفعة 1"). */
    resolvePaymentLabel?: (index: number) => string;
  },
): DepositPaymentConfig | null {
  if (draft.mode == null) return null;
  const resolveLabel = options?.resolvePaymentLabel;
  const resolveDescription = (raw: string | undefined, index: number) => {
    const trimmed = (raw ?? "").trim();
    if (trimmed) return trimmed;
    return resolveLabel?.(index);
  };
  return {
    mode: draft.mode,
    valueType: draft.valueType,
    value: draft.value,
    description: resolveDescription(draft.description, 0),
    isDepositRequired: draft.isDepositRequired,
    rows: draft.rows.map((row, index) => ({
      ...row,
      description: resolveDescription(row.description, index + 1),
    })),
  };
}

export function configToDraft(
  config: DepositPaymentConfig | null,
  enums: Record<string, unknown> | undefined | null,
): DepositPaymentDraftState {
  if (!config) {
    return createEmptyDraft(enums);
  }
  return {
    mode: config.mode,
    valueType: config.valueType,
    value: config.value,
    description: config.description ?? "",
    isDepositRequired: config.isDepositRequired,
    rows: config.rows.map((row) => ({ ...row })),
  };
}

export function createEmptyDraft(
  enums: Record<string, unknown> | undefined | null,
): DepositPaymentDraftState {
  return {
    mode: null,
    valueType: defaultValueType(enums),
    value: 0,
    description: "",
    isDepositRequired: false,
    rows: [createDefaultScheduleRow()],
  };
}

export function createScheduleModeDraft(
  enums: Record<string, unknown> | undefined | null,
): DepositPaymentDraftState {
  const modes = resolvePaymentScheduleModeValues(enums);
  return {
    mode: modes.paymentSchedule,
    valueType: defaultValueType(enums),
    value: 0,
    description: "",
    isDepositRequired: false,
    rows: [createDefaultScheduleRow()],
  };
}

export function createDepositOnlyModeDraft(
  enums: Record<string, unknown> | undefined | null,
): DepositPaymentDraftState {
  const modes = resolvePaymentScheduleModeValues(enums);
  return {
    mode: modes.depositOnly,
    valueType: defaultValueType(enums),
    value: 0,
    description: "",
    isDepositRequired: false,
    rows: [],
  };
}
