import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import {
  mergeCalendarPreferencesDraft,
} from "../preferences";
import {
  scheduleStepPatchFromWizardStep,
  type CalendarWizardStepId,
} from "../schedule-settings-mapper";
import type {
  CalendarPreferences,
  CalendarPreferencesDraft,
} from "../types";
import { CalendarPreview } from "../components/CalendarPreview";
import { HiOutlineCheck, HiOutlineChevronLeft } from "react-icons/hi2";
import { usePatchCalendarScheduleStep } from "@/services/calender-setting-service";

interface CalendarSetupWizardProps {
  initialPreferences: CalendarPreferences;
  onFinished: () => void;
}

interface WizardOption {
  value: string | boolean;
  titleId: string;
  descriptionId: string;
  default?: boolean;
}

interface WizardStep {
  id: CalendarWizardStepId;
  titleId: string;
  descriptionId: string;
  options?: WizardOption[];
}

const STEPS: WizardStep[] = [
  {
    id: "completed_appointments_style",
    titleId: "calendar.setup.completedAppointments",
    descriptionId: "calendar.setup.completedAppointmentsDescription",
    options: [
      {
        value: "strikethrough",
        titleId: "calendar.setup.strikethrough",
        descriptionId: "calendar.setup.strikethroughDescription",
        default: true,
      },
      {
        value: "grey_out",
        titleId: "calendar.setup.greyOut",
        descriptionId: "calendar.setup.greyOutDescription",
      },
    ],
  },
  {
    id: "day_view_orientation",
    titleId: "calendar.setup.dayViewOrientation",
    descriptionId: "calendar.setup.dayViewOrientationDescription",
    options: [
      {
        value: "horizontal",
        titleId: "calendar.setup.horizontal",
        descriptionId: "calendar.setup.horizontalDescription",
        default: true,
      },
      {
        value: "vertical",
        titleId: "calendar.setup.vertical",
        descriptionId: "calendar.setup.verticalDescription",
      },
    ],
  },
  {
    id: "show_weekends",
    titleId: "calendar.setup.showWeekends",
    descriptionId: "calendar.setup.showWeekendsDescription",
  },
];

function isSameOption(a: string | boolean, b: unknown): boolean {
  return String(a) === String(b);
}

export function CalendarSetupWizard({
  initialPreferences,
  onFinished,
}: CalendarSetupWizardProps) {
  const { formatMessage, locale } = useIntl();
  const [stepIndex, setStepIndex] = useState(0);
  const [preferences, setPreferences] =
    useState<CalendarPreferences>(initialPreferences);

  useEffect(() => {
    setPreferences(initialPreferences);
  }, [initialPreferences]);

  const step = STEPS[stepIndex];
  const isLastStep = stepIndex === STEPS.length - 1;
  const isRtl = locale === "ar";

  const saveStepMutation = usePatchCalendarScheduleStep({
    showSuccessToast: false,
    invalidateOnSuccess: false,
  });

  const progress = useMemo(
    () => ((stepIndex + 1) / STEPS.length) * 100,
    [stepIndex],
  );

  const applyDraft = (draft: CalendarPreferencesDraft) => {
    const next = mergeCalendarPreferencesDraft(preferences, draft);
    setPreferences(next);
    return next;
  };

  const persistStep = async (nextPreferences: CalendarPreferences) => {
    if (!step) return false;

    const patch = scheduleStepPatchFromWizardStep(step.id, nextPreferences);

    try {
      await saveStepMutation.mutateAsync(patch);
      return true;
    } catch {
      return false;
    }
  };

  const handleOptionSelect = (value: string | boolean) => {
    if (!step) return;
    applyDraft({ [step.id]: value } as CalendarPreferencesDraft);
  };

  const handleWeekendToggle = async () => {
    if (!step || step.id !== "show_weekends") return;

    const previous = preferences;
    const next = applyDraft({ show_weekends: !preferences.show_weekends });
    const saved = await persistStep(next);

    if (!saved) {
      setPreferences(previous);
    }
  };

  const continueOrFinish = async () => {
    if (!step) return;

    const saved = await persistStep(preferences);
    if (!saved) {
      return;
    }

    if (isLastStep) {
      onFinished();
      return;
    }

    setStepIndex((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const goBack = () => {
    setStepIndex((current) => Math.max(current - 1, 0));
  };

  if (!step) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col overflow-y-auto bg-[#EEEEEE] text-[#111827] md:flex-row md:overflow-hidden"
      dir={isRtl ? "rtl" : "ltr"}
    >
      <section className="flex w-full shrink-0 flex-col border-[#D1D5DB] bg-[#FAFAFA] p-5 md:w-[360px] md:border-r md:overflow-y-auto">
        <div className="mb-12 flex items-center gap-3">
          <span className="text-xs text-[#6B7280]">
            {formatMessage({ id: "calendar.setup.eyebrow" })}
          </span>
        </div>

        <div>
          <h1 className="text-[24px] font-semibold leading-8 text-[#111827]">
            {formatMessage({ id: "calendar.setup.title" })}
          </h1>
          <p className="mt-2 text-[15px] leading-6 text-[#6B7280]">
            {formatMessage({ id: "calendar.setup.subtitle" })}
          </p>
          <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
            <div
              className="h-full rounded-full bg-[#111827] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="mt-14 flex-1">
          <h2 className="text-base font-semibold text-[#111827]">
            {formatMessage({ id: step.titleId })}
          </h2>
          <p className="mt-2 text-sm leading-5 text-[#6B7280]">
            {formatMessage({ id: step.descriptionId })}
          </p>

          {step.options ? (
            <div className="mt-6 flex flex-col gap-3">
              {step.options.map((option) => {
                const active = isSameOption(
                  option.value,
                  preferences[step.id],
                );
                return (
                  <button
                    key={String(option.value)}
                    type="button"
                    aria-pressed={active}
                    className={`rounded-lg border p-4 text-start transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] ${
                      active
                        ? "border-[#111827] bg-[#FAFAFA] shadow-sm"
                        : "border-[#D1D5DB] bg-white hover:border-[#9CA3AF]"
                    }`}
                    onClick={() => handleOptionSelect(option.value)}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#111827]">
                        {formatMessage({ id: option.titleId })}
                      </span>
                      {active ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#DBEADC] text-[#2E7D32]">
                          <HiOutlineCheck className="h-4 w-4" />
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-xs leading-5 text-[#6B7280]">
                      {formatMessage({ id: option.descriptionId })}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-7 flex items-center justify-between gap-4">
              <p className="max-w-[210px] text-sm leading-5 text-[#6B7280]">
                {formatMessage({ id: "calendar.setup.showWeekendsToggle" })}
              </p>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.show_weekends}
                className={`relative h-6 w-11 rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] disabled:cursor-wait disabled:opacity-70 ${
                  preferences.show_weekends ? "bg-[#111827]" : "bg-[#D1D5DB]"
                }`}
                onClick={() => void handleWeekendToggle()}
                disabled={saveStepMutation.isPending}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
                    preferences.show_weekends
                      ? isRtl
                        ? "right-6"
                        : "left-6"
                      : isRtl
                        ? "right-1"
                        : "left-1"
                  }`}
                />
              </button>
            </div>
          )}

          <div className="mt-6 md:hidden">
            <CalendarPreview
              preferences={preferences}
              previewFor={step.id}
              variant="inline"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-6">
          <button
            type="button"
            aria-label={formatMessage({ id: "calendar.setup.back" })}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#D1D5DB] bg-white text-[#111827] transition hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-30"
            onClick={goBack}
            disabled={stepIndex === 0 || saveStepMutation.isPending}
          >
            <HiOutlineChevronLeft className={`h-5 w-5 ${isRtl ? "rotate-180" : ""}`} />
          </button>
          <button
            type="button"
            className="h-[44px] rounded-lg bg-[#111827] px-6 py-2 text-sm font-semibold text-white transition hover:bg-[#0B0F16] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
            onClick={() => void continueOrFinish()}
            disabled={saveStepMutation.isPending}
          >
            {formatMessage({
              id: isLastStep ? "calendar.setup.finish" : "calendar.setup.continue",
            })}
          </button>
        </div>
      </section>

      <main className="hidden min-w-0 flex-1 md:block">
        <CalendarPreview preferences={preferences} previewFor={step.id} />
      </main>
    </div>
  );
}