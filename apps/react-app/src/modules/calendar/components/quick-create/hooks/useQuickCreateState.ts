import { useCallback, useState } from "react";
import type {
  QuickCreateFormState,
  QuickCreateLineItem,
  QuickCreateMode,
  QuickCreateSchedule,
  QuickCreateSlot,
} from "../types";
import { DEFAULT_FORM_STATE, DEFAULT_SCHEDULE } from "../types";

function padTime(n: number) {
  return String(n).padStart(2, "0");
}

function dateToYMD(d: Date): string {
  return [d.getFullYear(), padTime(d.getMonth() + 1), padTime(d.getDate())].join("-");
}

function scheduleFromSlot(slot: QuickCreateSlot | null): QuickCreateSchedule {
  if (!slot) {
    return { ...DEFAULT_SCHEDULE };
  }

  const dateStr = dateToYMD(slot.date);

  // Day / Week: fill both date and time
  if (slot.startTime && slot.endTime) {
    return {
      isUnscheduled: false,
      isAnytime: false,
      startDate: dateStr,
      endDate: dateStr,
      startTime: slot.startTime,
      endTime: slot.endTime,
      durationHours: 1,
    };
  }

  // Month (or any view without time): fill date, schedule later off, anytime on
  return {
    isUnscheduled: false,
    isAnytime: true,
    startDate: dateStr,
    endDate: dateStr,
    startTime: "",
    endTime: "",
    durationHours: 1,
  };
}

export function slotScheduleFromDragDrop(
  droppedDate: Date,
  droppedStartTime: string | undefined,
  droppedEndTime: string | undefined,
  calendarView: string,
): Partial<QuickCreateSchedule> {
  const dateStr = dateToYMD(droppedDate);
  const isMonth = calendarView === "Month";

  if (!isMonth && droppedStartTime && droppedEndTime) {
    return {
      startDate: dateStr,
      endDate: dateStr,
      startTime: droppedStartTime,
      endTime: droppedEndTime,
      isUnscheduled: false,
      isAnytime: false,
    };
  }

  return {
    startDate: dateStr,
    endDate: dateStr,
    startTime: "",
    endTime: "",
    isUnscheduled: false,
    isAnytime: true,
  };
}

export function useQuickCreateState(
  initialSlot: QuickCreateSlot | null,
  initialMode: QuickCreateMode = "request",
  prefillAssignedUserIds: string[] = [],
) {
  const [state, setState] = useState<QuickCreateFormState>(() => ({
    ...DEFAULT_FORM_STATE,
    mode: initialMode,
    assignedUserIds: [...prefillAssignedUserIds],
    schedule: scheduleFromSlot(initialSlot),
  }));

  const setMode = useCallback((mode: QuickCreateMode) => {
    setState((prev) => ({ ...prev, mode }));
  }, []);

  const setClientAddress = useCallback(
    (clientId: string, propertyId: string, clientName: string, propertyText: string) => {
      setState((prev) => ({ ...prev, clientId, propertyId, clientName, propertyText }));
    },
    [],
  );

  const setTitle = useCallback((title: string) => {
    setState((prev) => ({ ...prev, title }));
  }, []);

  const setJobNumber = useCallback((jobNumber: string) => {
    setState((prev) => ({ ...prev, jobNumber }));
  }, []);

  const toggleInstructions = useCallback(() => {
    setState((prev) => ({
      ...prev,
      showInstructions: !prev.showInstructions,
      instructions: prev.showInstructions ? "" : prev.instructions,
    }));
  }, []);

  const setInstructions = useCallback((instructions: string) => {
    setState((prev) => ({ ...prev, instructions }));
  }, []);

  const addLineItem = useCallback((item: QuickCreateLineItem) => {
    setState((prev) => ({
      ...prev,
      lineItems: [...prev.lineItems, item],
    }));
  }, []);

  const removeLineItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lineItems: prev.lineItems.filter((li) => li.id !== id),
    }));
  }, []);

  const setAssignedUserIds = useCallback((ids: string[]) => {
    setState((prev) => ({ ...prev, assignedUserIds: ids }));
  }, []);

  const setSchedule = useCallback((schedule: Partial<QuickCreateSchedule>) => {
    setState((prev) => ({
      ...prev,
      schedule: { ...prev.schedule, ...schedule },
    }));
  }, []);

  const resetSchedule = useCallback(() => {
    setState((prev) => ({
      ...prev,
      schedule: { ...DEFAULT_SCHEDULE },
    }));
  }, []);

  const reset = useCallback(
    (
      slot: QuickCreateSlot | null = null,
      mode: QuickCreateMode = "request",
      assignedUserIds: string[] = [],
    ) => {
      setState({
        ...DEFAULT_FORM_STATE,
        mode,
        assignedUserIds: [...assignedUserIds],
        schedule: scheduleFromSlot(slot),
      });
    },
    [],
  );

  return {
    state,
    setMode,
    setClientAddress,
    setTitle,
    setJobNumber,
    toggleInstructions,
    setInstructions,
    addLineItem,
    removeLineItem,
    setAssignedUserIds,
    setSchedule,
    resetSchedule,
    reset,
  };
}
