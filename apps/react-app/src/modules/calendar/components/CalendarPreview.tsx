import stackedPreview from "@/assets/images/stacked.png";
import nestedPreview from "@/assets/images/nested.png";
import strikethroughPreview from "@/assets/images/strikethrough.png";
import checkmarkPreview from "@/assets/images/checkmark.png";
import horizontalPreview from "@/assets/images/horizontal.png";
import verticalPreview from "@/assets/images/vertical.png";
import showWeekendPreview from "@/assets/images/show-weekend.png";
import noWeekendPreview from "@/assets/images/no-weekend.png";
import type { CalendarPreferences } from "../types";

interface CalendarPreviewProps {
  preferences: CalendarPreferences;
  previewFor?:
    | "appointment_layout"
    | "completed_appointments_style"
    | "day_view_orientation"
    | "show_weekends";
  variant?: "panel" | "inline";
}

function getPreviewImage(
  preferences: CalendarPreferences,
  previewFor: CalendarPreviewProps["previewFor"] = "appointment_layout",
) {
  if (previewFor === "appointment_layout") {
    return preferences.appointment_layout === "nested"
      ? nestedPreview
      : stackedPreview;
  }

  if (previewFor === "completed_appointments_style") {
    return preferences.completed_appointments_style === "grey_out"
      ? checkmarkPreview
      : strikethroughPreview;
  }

  if (previewFor === "day_view_orientation") {
    return preferences.day_view_orientation === "vertical"
      ? verticalPreview
      : horizontalPreview;
  }

  return preferences.show_weekends ? showWeekendPreview : noWeekendPreview;
}

export function CalendarPreview({
  preferences,
  previewFor,
  variant = "panel",
}: CalendarPreviewProps) {
  const imageSrc = getPreviewImage(preferences, previewFor);
  const isInline = variant === "inline";

  return (
    <div
      className={
        isInline
          ? "flex items-start justify-center rounded-lg bg-[#EEECE6] p-3"
          : "flex min-h-full items-start justify-center bg-[#EEECE6] p-4 xl:p-6"
      }
    >
      <img
        src={imageSrc}
        alt=""
        aria-hidden="true"
        className={
          isInline
            ? "w-full max-w-full rounded-lg object-contain shadow-sm"
            : "mt-14 max-h-[calc(100vh-7.5rem)] w-full max-w-[1180px] rounded-lg object-contain shadow-sm"
        }
      />
    </div>
  );
}
