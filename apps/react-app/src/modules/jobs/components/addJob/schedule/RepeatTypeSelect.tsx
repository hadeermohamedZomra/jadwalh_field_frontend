import { useRef } from "react";
import { SyncfusionSelect } from "@jadwalh-field/ui";
import type { JobRepeatTypeKey } from "../jobScheduleHelpers";

interface RepeatTypeSelectProps {
  id: string;
  label: string;
  placeholder: string;
  value: JobRepeatTypeKey | "";
  dataSource: Array<{ value: string; text: string }>;
  error: boolean;
  renderKey?: number;
  getCurrentRepeatType: () => JobRepeatTypeKey | "";
  setRepeatType: (value: JobRepeatTypeKey | "") => void;
  clearRepeatTypeError: () => void;
  setPreviousRepeatBeforeCustom: (value: JobRepeatTypeKey | "") => void;
  openCustomModal: () => void;
}

export function RepeatTypeSelect({
  id,
  label,
  placeholder,
  value,
  dataSource,
  error,
  renderKey,
  getCurrentRepeatType,
  setRepeatType,
  clearRepeatTypeError,
  setPreviousRepeatBeforeCustom,
  openCustomModal,
}: RepeatTypeSelectProps) {
  const popupRepeatSelectionRef = useRef<JobRepeatTypeKey | "">("");

  const applyRepeatTypeSelection = (rawValue: unknown) => {
    const nextValue = String(rawValue ?? "").trim() as JobRepeatTypeKey | "";
    if (nextValue === "") {
      setRepeatType("");
      return;
    }

    if (nextValue === "custom") {
      const currentRepeat = getCurrentRepeatType();
      setPreviousRepeatBeforeCustom(
        currentRepeat === "custom" ? "daily" : (currentRepeat ?? ""),
      );
      setRepeatType("custom");
      clearRepeatTypeError();
      window.setTimeout(() => openCustomModal(), 0);
      return;
    }

    setRepeatType(nextValue);
    clearRepeatTypeError();
  };

  return (
    <SyncfusionSelect
      key={`${id}-${renderKey ?? 0}`}
      id={id}
      label={label}
      placeholder={placeholder}
      value={value}
      open={() => {
        window.setTimeout(() => {
          const popup = document.getElementById(`${id}_popup`);
          popup
            ?.querySelectorAll<HTMLElement>(".e-list-item[data-value]")
            .forEach((item) => {
              const selectPopupItem = (event: Event) => {
                const selectedValue = (item.dataset.value ?? "") as
                  | JobRepeatTypeKey
                  | "";
                if (
                  event.type === "mousedown" &&
                  selectedValue === "custom" &&
                  value !== "custom"
                ) {
                  return;
                }
                popupRepeatSelectionRef.current = selectedValue;
                window.setTimeout(() => {
                  if (popupRepeatSelectionRef.current === selectedValue) {
                    popupRepeatSelectionRef.current = "";
                  }
                }, 0);
                if (selectedValue === "custom" && value === "custom") {
                  event.preventDefault();
                }
                applyRepeatTypeSelection(selectedValue);
              };
              item.addEventListener("mousedown", selectPopupItem, {
                once: true,
              });
              item.addEventListener("click", selectPopupItem, {
                once: true,
              });
            });
        }, 0);
      }}
      select={(e: { itemData?: { value?: string; [key: string]: unknown } }) => {
        const selectedValue = String(e?.itemData?.value ?? "").trim();
        const popupSelection = popupRepeatSelectionRef.current;
        if (popupSelection !== "" && selectedValue !== popupSelection) {
          return;
        }
        popupRepeatSelectionRef.current = "";
        applyRepeatTypeSelection(selectedValue);
      }}
      change={(e: { value?: string }) => {
        const selectedValue = String(e?.value ?? "").trim();
        const popupSelection = popupRepeatSelectionRef.current;
        if (popupSelection !== "" && selectedValue !== popupSelection) {
          return;
        }
        popupRepeatSelectionRef.current = "";
        applyRepeatTypeSelection(selectedValue);
      }}
      dataSource={dataSource}
      fields={{ value: "value", text: "text", disabled: "disabled" }}
      error={error}
    />
  );
}
