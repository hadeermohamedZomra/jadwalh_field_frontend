import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  DeleteConfirmationModal,
  SyncfusionButton,
  SyncfusionCheckbox,
  SyncfusionInput,
  SyncfusionSwitch,
} from "@jadwalh-field/ui";
import { useGetAllTeamMembers } from "@/services/team-service";
import { AssignColorsModal } from "./AssignColorsModal";
import {
  AppointmentNestedThumb,
  AppointmentStackedThumb,
  CompletedGrayedThumb,
  CompletedStrikethroughThumb,
  DayOrientationHorizontalThumb,
  DayOrientationVerticalThumb,
} from "./CalendarSettingThumbnails";
import { CalendarSyncModal } from "./CalendarSyncModal";
import {
  VisualRadioOption,
  VisualRadioRow,
  VisualRadioSubsection,
} from "./CalendarVisualRadio";
import { ColorRulesList } from "./ColorRulesList";
import { CalendarTabSkeleton } from "./CalendarTabSkeleton";
import {
  DEFAULT_CALENDAR_SETTINGS,
  type CalendarPersonalSettings,
  type ColorRule,
  type ColorRuleFormValues,
} from "./types";
import {
  parseCalendarSettingsResponse,
  toAssignColorRulePayload,
  useDeleteAssignColorRule,
  useGetCalendarSettings,
  useReorderAssignColorRules,
  useUpdateAssignColorRule,
  useUpdateCalendarSettings,
} from "@/services/calender-setting-service";

type DaySheetSlice = Pick<
  CalendarPersonalSettings,
  | "show_property_map"
  | "show_notes_area"
  | "show_custom_information"
  | "custom_information_text"
>;

function daySheetSlice(s: CalendarPersonalSettings): DaySheetSlice {
  return {
    show_property_map: s.show_property_map,
    show_notes_area: s.show_notes_area,
    show_custom_information: s.show_custom_information,
    custom_information_text: s.custom_information_text,
  };
}

function daySheetsEqual(a: DaySheetSlice, b: DaySheetSlice): boolean {
  return (
    a.show_property_map === b.show_property_map &&
    a.show_notes_area === b.show_notes_area &&
    a.show_custom_information === b.show_custom_information &&
    (a.custom_information_text ?? "") === (b.custom_information_text ?? "")
  );
}

function SettingsSection({
  title,
  description,
  end,
  children,
  bodyClassName = "",
}: {
  title: string;
  description?: string;
  end?: ReactNode;
  children?: ReactNode;
  bodyClassName?: string;
}) {
  const hasBody = children != null;

  return (
    <section className="overflow-hidden rounded-lg border border-[#3C3C434A] bg-white">
      <header
        className={`${hasBody ? "border-b" : ""} border-[#3C3C434A] bg-white px-4 py-3 ${hasBody ? "bg-[#F9FAFB]" : ""}`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-medium leading-snug tracking-tight text-[#111827]">
              {title}
            </h3>
            {description ? (
              <p className="mt-2 max-w-[560px] text-sm leading-relaxed text-[#6B7280]">
                {description}
              </p>
            ) : null}
          </div>
          {end ? (
            <div className="w-full shrink-0 sm:w-auto sm:pt-0.5">{end}</div>
          ) : null}
        </div>
      </header>
      {hasBody ? (
        <div className={`bg-white p-4 ${bodyClassName}`.trim()}>{children}</div>
      ) : null}
    </section>
  );
}

export default function CalendarTab() {
  const intl = useIntl();
  const navigate = useNavigate();
  const isRTL = intl.locale === "ar";

  const { data: teamMembersRaw = [] } = useGetAllTeamMembers();

  const [settings, setSettings] = useState<CalendarPersonalSettings>(
    DEFAULT_CALENDAR_SETTINGS,
  );
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const [colorRules, setColorRules] = useState<ColorRule[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [savedDaySheetSlice, setSavedDaySheetSlice] = useState<DaySheetSlice>(
    () => daySheetSlice(DEFAULT_CALENDAR_SETTINGS),
  );

  const hydrateSkipRef = useRef(true);
  const didHydratePersonalSettingsRef = useRef(false);

  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<ColorRule | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [ruleIdPendingDelete, setRuleIdPendingDelete] = useState<
    string | undefined
  >(undefined);

  const {
    data: calendarApiData,
    isPending: isCalendarLoading,
    isError: isCalendarError,
    error: calendarLoadError,
  } = useGetCalendarSettings();

  const saveSettingsMutation = useUpdateCalendarSettings();
  const saveColorRuleMutation = useUpdateAssignColorRule();
  const deleteColorRuleMutation = useDeleteAssignColorRule();
  const reorderColorRulesMutation = useReorderAssignColorRules({
    showSuccessToast: false,
  });

  const parsedCalendar = useMemo(
    () =>
      calendarApiData != null
        ? parseCalendarSettingsResponse(calendarApiData)
        : null,
    [calendarApiData],
  );

  useEffect(() => {
    if (!parsedCalendar) {
      didHydratePersonalSettingsRef.current = false;
      setHydrated(false);
      return;
    }
    hydrateSkipRef.current = true;
    if (!didHydratePersonalSettingsRef.current) {
      setSettings(parsedCalendar.settings);
      setSavedDaySheetSlice(daySheetSlice(parsedCalendar.settings));
      didHydratePersonalSettingsRef.current = true;
    }
    setColorRules(parsedCalendar.colorRules);
    setHydrated(true);
    const raf = requestAnimationFrame(() => {
      hydrateSkipRef.current = false;
    });
    return () => cancelAnimationFrame(raf);
  }, [parsedCalendar]);

  const teamMembers = useMemo(
    () =>
      teamMembersRaw.map((u) => ({
        id: String(u.id),
        name: u.name?.trim() || u.email || String(u.id),
      })),
    [teamMembersRaw],
  );

  const userNameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const u of teamMembers) m.set(u.id, u.name);
    return m;
  }, [teamMembers]);

  const handleSaveDaySheetSection = useCallback(async () => {
    if (saveSettingsMutation.isPending) return;
    const payload = settingsRef.current;
    if (daySheetsEqual(daySheetSlice(payload), savedDaySheetSlice)) return;
    try {
      await saveSettingsMutation.mutateAsync(payload);
      setSavedDaySheetSlice(daySheetSlice(payload));
    } catch {
      toast.error(
        intl.formatMessage({ id: "settings.calendar.pageSaveFailed" }),
      );
    }
  }, [intl, saveSettingsMutation, savedDaySheetSlice]);

  type DaySheetLocalPatch = Partial<
    Pick<
      CalendarPersonalSettings,
      | "show_property_map"
      | "show_notes_area"
      | "show_custom_information"
      | "custom_information_text"
    >
  >;

  /** Day sheet section only: local state until "Save" (no PUT). */
  const updateDaySheetLocal = useCallback((patch: DaySheetLocalPatch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      settingsRef.current = next;
      return next;
    });
  }, []);


  const savePersonalSettings = useCallback(
    (
      patch:
        | Partial<CalendarPersonalSettings>
        | ((
            prev: CalendarPersonalSettings,
          ) => Partial<CalendarPersonalSettings>),
    ) => {
      const prev = settingsRef.current;
      const partial: Partial<CalendarPersonalSettings> =
        (typeof patch === "function" ? patch(prev) : patch) ?? {};
      const next: CalendarPersonalSettings = { ...prev, ...partial };

      setSettings(next);
      settingsRef.current = next;

      if (!hydrated || hydrateSkipRef.current) return;

      void saveSettingsMutation.mutateAsync(next).then(() => {
        setSavedDaySheetSlice(daySheetSlice(next));
      });
    },
    [hydrated, saveSettingsMutation],
  );

  const isDaySheetDirty = useMemo(
    () => !daySheetsEqual(daySheetSlice(settings), savedDaySheetSlice),
    [settings, savedDaySheetSlice],
  );

  const handleSaveColorRule = useCallback(
    async (payload: ColorRuleFormValues) => {
      await saveColorRuleMutation.mutateAsync(
        toAssignColorRulePayload(payload),
      );
    },
    [saveColorRuleMutation],
  );

  const handleReorderRules = useCallback(
    (orderedIds: string[]) => {
      setColorRules((prev) => {
        const byId = new Map(prev.map((r) => [String(r.id), r]));
        return orderedIds
          .map((id) => byId.get(id))
          .filter((r): r is ColorRule => Boolean(r));
      });
      void reorderColorRulesMutation.mutateAsync(orderedIds);
    },
    [reorderColorRulesMutation],
  );

  const handleRequestDeleteFromMenu = useCallback((rule: ColorRule) => {
    setRuleIdPendingDelete(String(rule.id));
    setDeleteConfirmOpen(true);
  }, []);

  const handleRequestDeleteFromEditModal = useCallback(() => {
    if (!editingRule) return;
    setRuleIdPendingDelete(String(editingRule.id));
    setDeleteConfirmOpen(true);
  }, [editingRule]);

  const confirmDeleteRule = useCallback(async () => {
    const id = ruleIdPendingDelete;
    if (!id) return;
    try {
      await deleteColorRuleMutation.mutateAsync(id);
      setRuleIdPendingDelete(undefined);
      setDeleteConfirmOpen(false);
      if (editingRule != null && String(editingRule.id) === id) {
        setAssignModalOpen(false);
        setEditingRule(null);
      }
    } catch {
      toast.error(
        intl.formatMessage({ id: "settings.calendar.pageSaveFailed" }),
      );
    }
  }, [
    deleteColorRuleMutation,
    editingRule,
    intl,
    ruleIdPendingDelete,
  ]);

  const openNewAssignModal = useCallback(() => {
    setEditingRule(null);
    setAssignModalOpen(true);
  }, []);

  if (isCalendarError) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <h2 className="text-xl font-semibold leading-snug tracking-tight text-[#111827]">
          {intl.formatMessage({ id: "settings.sidebar.calendar" })}
        </h2>
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {calendarLoadError instanceof Error
            ? calendarLoadError.message
            : intl.formatMessage({ id: "settings.calendar.pageSaveFailed" })}
        </p>
      </div>
    );
  }

  if (!hydrated && isCalendarLoading) {
    return <CalendarTabSkeleton />;
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="text-xl font-semibold leading-snug tracking-tight text-[#111827]">
        {intl.formatMessage({ id: "settings.sidebar.calendar" })}
      </h2>
      <SettingsSection
        title={intl.formatMessage({
          id: "settings.calendar.personalSettingsTitle",
        })}
        description={intl.formatMessage({
          id: "settings.calendar.personalSettingsDesc",
        })}
      >
        <div className="divide-y divide-[#E5E7EB] bg-white">
          <div className="pb-6">
            <VisualRadioSubsection
              title={intl.formatMessage({
                id: "settings.calendar.appointmentLayout",
              })}
              description={intl.formatMessage({
                id: "settings.calendar.appointmentLayoutDescription",
              })}
            >
              <VisualRadioRow
                isRTL={isRTL}
                ariaLabel={intl.formatMessage({
                  id: "settings.calendar.appointmentLayout",
                })}
              >
                <VisualRadioOption
                  name="appointment_layout"
                  value="stacked"
                  selected={settings.appointment_layout === "stacked"}
                  onSelect={() =>
                    savePersonalSettings({
                      appointment_layout: "stacked",
                    })
                  }
                  label={intl.formatMessage({
                    id: "settings.calendar.layoutStacked",
                  })}
                  illustration={<AppointmentStackedThumb />}
                />
                <VisualRadioOption
                  name="appointment_layout"
                  value="nested"
                  selected={settings.appointment_layout === "nested"}
                  onSelect={() =>
                    savePersonalSettings({
                      appointment_layout: "nested",
                    })
                  }
                  label={intl.formatMessage({
                    id: "settings.calendar.layoutNested",
                  })}
                  illustration={<AppointmentNestedThumb />}
                />
              </VisualRadioRow>
            </VisualRadioSubsection>
          </div>

          <div className="py-6">
            <VisualRadioSubsection
              title={intl.formatMessage({
                id: "settings.calendar.completedStyling",
              })}
              description={intl.formatMessage({
                id: "settings.calendar.completedStylingDescription",
              })}
            >
              <VisualRadioRow
                isRTL={isRTL}
                ariaLabel={intl.formatMessage({
                  id: "settings.calendar.completedStyling",
                })}
              >
                <VisualRadioOption
                  name="completed_styling"
                  value="strike_through"
                  selected={settings.completed_styling === "strike_through"}
                  onSelect={() =>
                    savePersonalSettings({
                      completed_styling: "strike_through",
                    })
                  }
                  label={intl.formatMessage({
                    id: "settings.calendar.completedStrike",
                  })}
                  illustration={<CompletedStrikethroughThumb />}
                />
                <VisualRadioOption
                  name="completed_styling"
                  value="grayed_out"
                  selected={settings.completed_styling === "grayed_out"}
                  onSelect={() =>
                    savePersonalSettings({ completed_styling: "grayed_out" })
                  }
                  label={intl.formatMessage({
                    id: "settings.calendar.completedGrayed",
                  })}
                  illustration={<CompletedGrayedThumb />}
                />
              </VisualRadioRow>
            </VisualRadioSubsection>
          </div>

          <div className="py-6">
            <VisualRadioSubsection
              title={intl.formatMessage({
                id: "settings.calendar.dayViewOrientation",
              })}
              description={intl.formatMessage({
                id: "settings.calendar.dayViewOrientationDescription",
              })}
            >
              <VisualRadioRow
                isRTL={isRTL}
                ariaLabel={intl.formatMessage({
                  id: "settings.calendar.dayViewOrientation",
                })}
              >
                <VisualRadioOption
                  name="day_view_orientation"
                  value="horizontal"
                  selected={settings.day_view_orientation === "horizontal"}
                  onSelect={() =>
                    savePersonalSettings({
                      day_view_orientation: "horizontal",
                    })
                  }
                  label={intl.formatMessage({
                    id: "settings.calendar.orientationHorizontal",
                  })}
                  illustration={<DayOrientationHorizontalThumb />}
                />
                <VisualRadioOption
                  name="day_view_orientation"
                  value="vertical"
                  selected={settings.day_view_orientation === "vertical"}
                  onSelect={() =>
                    savePersonalSettings({
                      day_view_orientation: "vertical",
                    })
                  }
                  label={intl.formatMessage({
                    id: "settings.calendar.orientationVertical",
                  })}
                  illustration={<DayOrientationVerticalThumb />}
                />
              </VisualRadioRow>
            </VisualRadioSubsection>
          </div>

          <div className="flex flex-col gap-2 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#374151]">
                {intl.formatMessage({
                  id: "settings.calendar.showWeekends",
                })}
              </p>
              <p className="mt-1 text-sm text-[#6B7280]">
                {intl.formatMessage({
                  id: "settings.calendar.showWeekendsDesc",
                })}
              </p>
            </div>
            <div className="shrink-0" dir={isRTL ? "rtl" : "ltr"}>
              <SyncfusionSwitch
                checked={settings.show_weekends}
                change={() =>
                  savePersonalSettings((prev) => ({
                    show_weekends: !prev.show_weekends,
                  }))
                }
              />
            </div>
          </div>
        </div>
      </SettingsSection>

      <section className="overflow-hidden rounded-lg border border-[#3C3C434A] bg-white">
        <header className="border-b border-[#3C3C434A] bg-white px-4 py-3">
          <h2 className="text-lg font-medium leading-snug tracking-tight text-[#111827]">
            {intl.formatMessage({ id: "settings.calendar.availability" })}
          </h2>
        </header>
        <div className="bg-white px-4 py-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-[#111827]">
                  {intl.formatMessage({
                    id: "settings.calendar.businessHours",
                  })}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">
                  {intl.formatMessage({
                    id: "settings.calendar.businessHoursDesc",
                  })}
                </p>
              </div>
              <SyncfusionButton
                type="button"
                variant="outline"
                className="w-full shrink-0 sm:mt-0 sm:w-auto"
                onClick={() => navigate("/settings/company-settings")}
              >
                {intl.formatMessage({
                  id: "settings.calendar.companyProfileButton",
                })}
              </SyncfusionButton>
            </div>

            <div className="pt-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[#111827]">
                    {intl.formatMessage({
                      id: "settings.calendar.workingHours",
                    })}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">
                    {intl.formatMessage({
                      id: "settings.calendar.workingHoursDesc",
                    })}
                  </p>
                </div>
                <SyncfusionButton
                  type="button"
                  variant="outline"
                  className="w-full shrink-0 sm:mt-0 sm:w-auto"
                  onClick={() => navigate("/settings/manage-team")}
                >
                  {intl.formatMessage({
                    id: "settings.calendar.manageUsersButton",
                  })}
                </SyncfusionButton>
              </div>
            </div>
{/* 
            <div className="border-t border-[#E5E7EB] pt-3">
              <h3 className="text-sm font-semibold text-[#111827]">
                {intl.formatMessage({ id: "settings.calendar.calendarSync" })}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                {intl.formatMessage({
                  id: "settings.calendar.calendarSyncBody",
                })}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                {intl.formatMessage({
                  id: "settings.calendar.calendarSyncDesc",
                })}
              </p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
                <SyncfusionButton
                  type="button"
                  variant="outline"
                  className="w-full shrink-0 sm:w-auto"
                  onClick={() => setSyncModalOpen(true)}
                >
                  {intl.formatMessage({
                    id: "settings.calendar.setUpCalendarSync",
                  })}
                </SyncfusionButton>
              </div>
            </div> */}
          </div>
        </div>
      </section>

      <SettingsSection
        title={intl.formatMessage({
          id: "settings.calendar.calendarColors",
        })}
        description={intl.formatMessage({
          id: "settings.calendar.calendarColorsDesc",
        })}
      >
        <p className="mb-4 rounded-lg border border-[#EDE6D8] bg-[#FAF8F2] px-4 py-3 text-sm leading-relaxed text-[#5C4A32]">
          {intl.formatMessage({ id: "settings.calendar.lastColorWinsHint" })}
        </p>
        {colorRules.length > 0 ? (
          <div className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-4">
            <ColorRulesList
              rules={colorRules}
              userNameById={userNameById}
              onReorder={handleReorderRules}
              onRowClick={(rule) => {
                setEditingRule(rule);
                setAssignModalOpen(true);
              }}
              onRequestDelete={handleRequestDeleteFromMenu}
            />
            <div className="mt-4 flex justify-end border-t border-[#F3F4F6] pt-4">
              <SyncfusionButton
                type="button"
                variant="outline"
                onClick={openNewAssignModal}
              >
                {intl.formatMessage({
                  id: "settings.calendar.assignColorPlus",
                })}
              </SyncfusionButton>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-[#E5E7EB] bg-[#FAFBFC] px-6 py-10 text-center">
            <span
              className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F3F4F6] text-[#9CA3AF]"
              aria-hidden="true"
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </span>
            <p className="text-base font-medium text-[#111827]">
              {intl.formatMessage({
                id: "settings.calendar.noColorsAssigned",
              })}
            </p>
            <SyncfusionButton
              type="button"
              variant="outline"
              className="mt-5"
              onClick={openNewAssignModal}
            >
              {intl.formatMessage({
                id: "settings.calendar.assignColorPlus",
              })}
            </SyncfusionButton>
          </div>
        )}
      </SettingsSection>

      <SettingsSection
        title={intl.formatMessage({
          id: "settings.calendar.daySheetOptions",
        })}
        end={
          <SyncfusionButton
            type="button"
            variant="primary"
            disabled={
              !isDaySheetDirty || saveSettingsMutation.isPending
            }
            onClick={() => void handleSaveDaySheetSection()}
          >
            {intl.formatMessage({ id: "settings.calendar.pageSave" })}
          </SyncfusionButton>
        }
      >
        <div className="flex flex-col bg-white">
          <div className="w-full min-w-0 flex flex-col gap-1">
            <SyncfusionCheckbox
              className="w-full min-w-0"
              label={intl.formatMessage({
                id: "settings.calendar.propertyMapCheckbox",
              })}
              checked={settings.show_property_map}
              change={(c) => updateDaySheetLocal({ show_property_map: c })}
            />
            <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">
                  {intl.formatMessage({
                    id: "settings.calendar.propertyMapDesc",
                  })}
                </p>
          </div>
          <div className="mt-3 w-full min-w-0 flex flex-col gap-1">
            <SyncfusionCheckbox
              className="w-full min-w-0"
              label={intl.formatMessage({
                id: "settings.calendar.notesAreaCheckbox",
              })}
              checked={settings.show_notes_area}
              change={(c) => updateDaySheetLocal({ show_notes_area: c })}
            />
            <p className="mt-1 text-sm leading-relaxed text-[#6B7280]"> 
              {intl.formatMessage({
                id: "settings.calendar.notesAreaDesc",
              })}
            </p>
          </div>
          <div className="mt-3 flex w-full min-w-0 flex-col gap-1">
            <SyncfusionCheckbox
              className="w-full min-w-0"
              label={intl.formatMessage({
                id: "settings.calendar.customInformationCheckbox",
              })}
              checked={settings.show_custom_information}
              change={(c) =>
                updateDaySheetLocal({
                  show_custom_information: c,
                  ...(!c ? { custom_information_text: null } : {}),
                })
              }
            />
            <p className="mt-1 text-sm leading-relaxed text-[#6B7280]"> 
              {intl.formatMessage({
                id: "settings.calendar.customInformationDesc",
              })}
            </p>
            {settings.show_custom_information ? (
              <div className="ps-8">
                <SyncfusionInput
                  type="text"
                  value={settings.custom_information_text ?? ""}
                  change={(e: { value?: string }) =>
                    updateDaySheetLocal({
                      custom_information_text: String(e?.value ?? "") || null,
                    })
                  }
                  fullWidth
                  placeholder={intl.formatMessage({
                    id: "settings.calendar.customInformationPlaceholder",
                  })}
                />
              </div>
            ) : null}
          </div>
        </div>
      </SettingsSection>

      <CalendarSyncModal
        isOpen={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
      />
      <AssignColorsModal
        key={assignModalOpen ? String(editingRule?.id ?? "new") : "closed"}
        isOpen={assignModalOpen}
        onClose={() => {
          setAssignModalOpen(false);
          setEditingRule(null);
        }}
        teamMembers={teamMembers}
        editingRule={editingRule}
        onSave={handleSaveColorRule}
        isSubmitting={saveColorRuleMutation.isPending}
        onRequestDelete={
          editingRule ? handleRequestDeleteFromEditModal : undefined
        }
      />
      <DeleteConfirmationModal
        isOpen={deleteConfirmOpen}
        onClose={() => {
          setDeleteConfirmOpen(false);
          setRuleIdPendingDelete(undefined);
        }}
        title={intl.formatMessage({
          id: "settings.calendar.deleteRuleConfirmTitle",
        })}
        message={intl.formatMessage({
          id: "settings.calendar.deleteRuleConfirmMessage",
        })}
        onConfirm={confirmDeleteRule}
        confirmDisabled={deleteColorRuleMutation.isPending}
        cancelLabel={intl.formatMessage({ id: "settings.calendar.cancel" })}
        confirmLabel={intl.formatMessage({
          id: "settings.calendar.deleteRule",
        })}
      />
    </div>
  );
}
