import { useEffect } from "react";

interface ScheduleFieldEffectsParams {
  endConditionDisabled: boolean;
  getValues: (name: string) => string | undefined;
  setValue: (name: string, value: string, options?: { shouldDirty?: boolean }) => void;
  clearErrors: (name: string | string[]) => void;
  endUnitDataSource: Array<{ value: string; text: string }>;
  visitEndAfterUnitEnum: Array<{ label: string; value: string }>;
  fallbackEndUnitValues: string[];
}

export function useScheduleFieldEffects({
  endConditionDisabled,
  getValues,
  setValue,
  clearErrors,
  endUnitDataSource,
  visitEndAfterUnitEnum,
  fallbackEndUnitValues,
}: ScheduleFieldEffectsParams) {
  useEffect(() => {
    if (!endConditionDisabled) return;
    if (getValues("visit_end_condition") !== "") {
      setValue("visit_end_condition", "", { shouldDirty: true });
    }
    setValue("visit_end_after", "", { shouldDirty: true });
    setValue("visit_end_after_unit", "", { shouldDirty: true });
    setValue("visit_end_date", "", { shouldDirty: true });
    clearErrors([
      "visit_end_condition",
      "visit_end_after",
      "visit_end_after_unit",
      "visit_end_date",
    ]);
  }, [endConditionDisabled, setValue, clearErrors, getValues]);

  useEffect(() => {
    if (endConditionDisabled) return;
    const currentEndCondition = getValues("visit_end_condition");
    if (currentEndCondition === "after" || currentEndCondition === "at") return;

    setValue("visit_end_condition", "after", { shouldDirty: true });
    if (String(getValues("visit_end_after") ?? "").trim() === "") {
      setValue("visit_end_after", "1", { shouldDirty: true });
    }
    if (String(getValues("visit_end_after_unit") ?? "").trim() === "") {
      const firstUnit = endUnitDataSource[0]?.value;
      if (firstUnit != null && String(firstUnit).trim() !== "") {
        setValue("visit_end_after_unit", String(firstUnit).trim(), {
          shouldDirty: true,
        });
      }
    }
    clearErrors(["visit_end_condition", "visit_end_after", "visit_end_after_unit"]);
  }, [endConditionDisabled, getValues, setValue, clearErrors, endUnitDataSource]);

  useEffect(() => {
    const current = getValues("visit_end_after_unit")?.trim() ?? "";
    if (current !== "") return;
    const first = visitEndAfterUnitEnum[0]?.value ?? fallbackEndUnitValues[0];
    if (first != null && String(first).trim() !== "") {
      setValue("visit_end_after_unit", String(first).trim(), {
        shouldDirty: false,
      });
    }
  }, [getValues, setValue, visitEndAfterUnitEnum, fallbackEndUnitValues]);
}
