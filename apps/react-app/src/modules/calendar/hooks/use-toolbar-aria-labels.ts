import { useEffect } from "react";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";

export function useToolbarAriaLabels(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
  {
    previousLabel,
    nextLabel,
    syncfusionLocale,
  }: {
    previousLabel: string;
    nextLabel: string;
    syncfusionLocale: string;
  },
) {
  useEffect(() => {
    const scheduleElement = scheduleRef.current?.element;
    const previousButton = scheduleElement?.querySelector(".e-prev button");
    const nextButton = scheduleElement?.querySelector(".e-next button");

    previousButton?.setAttribute("title", previousLabel);
    previousButton?.setAttribute("aria-label", previousLabel);
    nextButton?.setAttribute("title", nextLabel);
    nextButton?.setAttribute("aria-label", nextLabel);
  }, [previousLabel, nextLabel, syncfusionLocale, scheduleRef]);
}
