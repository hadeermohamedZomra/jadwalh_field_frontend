import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { useIntl } from "react-intl";
import {
  type SearchableSelectOption,
  SyncfusionCheckbox,
  SyncfusionDatePicker,
  SyncfusionSwitch,
  SyncfusionSelect,
  SyncfusionTimePicker,
  SyncfusionInput,
  FieldErrorMessage,
  Modal,
  MultiSelectChipCombobox
} from "@jadwalh-field/ui";
import {
  createEmptyVisit,
  VISIT_REPEAT_OPTIONS,
  type VisitAssignee,
  type VisitRecord,
} from "./types";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import type { User } from "@/services/types";
import { useGetAllTeamMembers } from "@/services/team-service";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";
import { HiCheck } from "react-icons/hi2";

/** `/users/list` rows are typed as `User` but often include `full_name` / Latin names like team roster payloads. */
type TeamListMemberRow = User & { full_name?: string };

type VisitMode = "add" | "edit" | "view";

interface VisitModalProps {
  isOpen: boolean;
  mode: VisitMode;
  visit: VisitRecord | null;
  teamMemberOptions?: SearchableSelectOption[];
  onClose: () => void;
  onSubmit: (visit: VisitRecord) => void;
  onSwitchToEdit?: () => void;
}

interface FormErrors {
  title?: string;
  assign_to?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  repeatEvery?: string;
  repeatMode?: string;
  "ends-after"?: string;
  "ends-at"?: string;
}

function isAlphaNumericText(value: string): boolean {
  return /^[\p{L}\p{N}\s._/-]+$/u.test(value.trim());
}

/** Strip bidi / BOM / joiners so RTL shells do not leave “empty” queries that skip filtering. */
function stripAssignSearchNoise(s: string): string {
  return String(s ?? "").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u200b-\u200d\ufeff]/g, "");
}

/** Lowercase + strip combining marks so Latin queries match roster strings reliably (RTL UI / mixed scripts). */
function foldAssignSearch(s: string): string {
  const t = stripAssignSearchNoise(s).trim();
  if (!t) return "";
  try {
    return t
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .normalize("NFC")
      .toLocaleLowerCase("en-US");
  } catch {
    return t.toLocaleLowerCase("en-US");
  }
}

function assignSearchMatchesHaystack(haystackRaw: string, queryRaw: string): boolean {
  const q = foldAssignSearch(queryRaw);
  if (!q) return false;
  const hay = foldAssignSearch(haystackRaw);
  if (!hay) return false;
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((t) => hay.includes(t));
}

function apiHaystackLookup(
  map: Map<string, string>,
  idStr: string,
): string {
  const direct = map.get(idStr);
  if (direct != null && direct !== "") return direct;
  const n = Number(idStr);
  if (idStr !== "" && Number.isFinite(n)) {
    const alt = map.get(String(n));
    if (alt != null && alt !== "") return alt;
  }
  return "";
}

function filterTeamPickList(
  pool: SearchableSelectOption[],
  assignSearchText: string,
  apiHaystackById: Map<string, string>,
): SearchableSelectOption[] {
  const list = Array.isArray(pool) ? pool : [];
  const queryRaw = stripAssignSearchNoise(assignSearchText).trim();
  if (!foldAssignSearch(queryRaw)) return list;
  return list.filter((m) => {
    const idStr = String(m.value ?? "").trim();
    const fromApi = apiHaystackLookup(apiHaystackById, idStr);
    const combined = [m.text, m.value, m.description, fromApi]
      .filter(Boolean)
      .join(" ");
    return assignSearchMatchesHaystack(combined, queryRaw);
  });
}

function parseComparableDate(value: string): Date | null {
  const s = String(value ?? "").trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateText(
  dateString: string,
  intl: ReturnType<typeof useIntl>,
): string {
  const d = parseComparableDate(dateString);
  if (!d) return "";
  return intl.formatDate(d, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatTimeText(value: string): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw);
  if (!match) return raw;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return raw;
  const displayHour = hour % 12 || 12;
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-[#6B7280]">{label}</span>
      <span className="font-medium text-[#111827]">{value || "-"}</span>
    </div>
  );
}

export function VisitModal({
  isOpen,
  mode,
  visit,
  teamMemberOptions = [],
  onClose,
  onSubmit,
}: VisitModalProps) {
  const intl = useIntl();

  const methods = useForm<VisitRecord>({
    defaultValues: createEmptyVisit(),
  });

  const repeatModeOptions: Array<{ label: string; value: string }> = [
    { label: intl.formatMessage({ id: "jobs.visits.endsAfter" }), value: "1" },
    { label: intl.formatMessage({ id: "jobs.visits.endsAt" }), value: "2" },
  ];


  const { data: teamMembersFromApi } = useGetAllTeamMembers();

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    reset,
    watch,
    formState: { errors },
  } = methods;
  const { formatMessage } = useIntl();
  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);
  const [assignSearchText, setAssignSearchText] = useState("");
  /** Avoid clearing assign search when `visit` is a new object reference each parent render (same id). */
  const lastVisitFormSyncKeyRef = useRef<string | null>(null);
  const visitRef = useRef(visit);
  visitRef.current = visit;
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const watchedAssignTo = watch("assign_to");

  const apiTeamMemberOptions = useMemo((): SearchableSelectOption[] => {
    if (!teamMembersFromApi?.length) return [];
    return teamMembersFromApi.map((raw) => {
      const u = raw as TeamListMemberRow;
      const first = String(u.first_name ?? "").trim();
      const last = String(u.last_name ?? "").trim();
      const fromFirstLast = `${first} ${last}`.trim();
      const fullName = String(u.full_name ?? "").trim();
      return {
        value: String(u.id),
        text:
          String(u.name ?? "").trim() ||
          fullName ||
          fromFirstLast ||
          String(u.email ?? "").trim() ||
          String(u.id),
        description: u.email ? String(u.email).trim() : undefined,
      };
    });
  }, [teamMembersFromApi]);

  /** All searchable name parts per API user (display `text` may be Arabic-only while first/last/full_name are Latin). */
  const apiMemberSearchHaystackById = useMemo(() => {
    const map = new Map<string, string>();
    const list = teamMembersFromApi;
    if (!Array.isArray(list)) return map;
    for (const raw of list) {
      const u = raw as TeamListMemberRow;
      const id = String(u.id);
      const parts = [u.name, u.full_name, u.first_name, u.last_name, u.email, id]
        .map((x) => String(x ?? "").trim())
        .filter(Boolean);
      map.set(id, parts.join(" "));
    }
    return map;
  }, [teamMembersFromApi]);

  /** Parent list + API list (same query cache as tab) so the dropdown is never empty when either source has members. */
  const effectiveTeamMemberOptions = useMemo(() => {
    const fromProps = Array.isArray(teamMemberOptions) ? teamMemberOptions : [];
    const fromApi = apiTeamMemberOptions;
    const byId = new Map<string, SearchableSelectOption>();
    for (const o of fromApi) {
      const id = String(o?.value ?? "").trim();
      if (!id) continue;
      byId.set(id, {
        value: o.value,
        text: String(o.text ?? "").trim() || id,
        description: o.description,
      });
    }
    for (const o of fromProps) {
      const id = String(o?.value ?? "").trim();
      if (!id) continue;
      byId.set(id, {
        value: o.value,
        text: String(o.text ?? "").trim() || id,
        description: o.description,
      });
    }
    const fromVisit = (Array.isArray(watchedAssignTo) ? watchedAssignTo : []).filter(
      (a): a is VisitAssignee =>
        Boolean(a) && typeof a === "object" && "id" in a,
    );
    for (const a of fromVisit) {
      const id = String(a.id ?? "").trim();
      if (!id || byId.has(id)) continue;
      byId.set(id, {
        value: id,
        text: String(a.name ?? "").trim() || id,
      });
    }
    return Array.from(byId.values());
  }, [teamMemberOptions, apiTeamMemberOptions, watchedAssignTo]);

  const assignToChips = useMemo(() => {
    const raw = watchedAssignTo;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (a): a is VisitAssignee =>
          Boolean(a) && typeof a === "object" && "id" in a,
      )
      .map((a) => ({
        id: String(a.id),
        label: String(a.name ?? "").trim() || String(a.id),
      }));
  }, [watchedAssignTo]);

  const selectedAssignIdSet = useMemo(() => {
    return new Set(
      (Array.isArray(watchedAssignTo) ? watchedAssignTo : [])
        .map((a) => (a && typeof a === "object" && "id" in a ? String(a.id) : ""))
        .filter(Boolean),
    );
  }, [watchedAssignTo]);

  const handleAssignComboOpenChange = useCallback((nextOpen: boolean) => {
    if (!isViewMode) setTeamDropdownOpen(nextOpen);
  }, [isViewMode]);

  const handleAssignSearchChange = useCallback(
    (value: string) => {
      const cleaned = stripAssignSearchNoise(value);
      setAssignSearchText(cleaned);
      if (!isViewMode && cleaned.length > 0) setTeamDropdownOpen(true);
    },
    [isViewMode],
  );

  const toggleAssignMember = (memberId: string) => {
    if (isViewMode) return;
    const current = (getValues("assign_to") ?? []) as VisitAssignee[];
    const idStr = String(memberId);
    const exists = current.some((a) => String(a.id) === idStr);
    let next: VisitAssignee[];
    if (exists) {
      next = current.filter((a) => String(a.id) !== idStr);
    } else {
      const opt = effectiveTeamMemberOptions.find(
        (o) => String(o.value) === idStr,
      );
      next = [
        ...current,
        { id: idStr, name: String(opt?.text ?? "").trim() || idStr },
      ];
    }
    setValue("assign_to", next, { shouldDirty: true, shouldValidate: true });
  };

  const removeAssignMember = (memberId: string, e: MouseEvent) => {
    e.stopPropagation();
    if (isViewMode) return;
    const current = (getValues("assign_to") ?? []) as VisitAssignee[];
    setValue(
      "assign_to",
      current.filter((a) => String(a.id) !== String(memberId)),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const clearAllAssignees = () => {
    if (isViewMode) return;
    setValue("assign_to", [], { shouldDirty: true, shouldValidate: true });
    setAssignSearchText("");
    setTeamDropdownOpen(false);
  };

  const closeAssignDropdownIfOpen = () => {
    if (teamDropdownOpen) setTeamDropdownOpen(false);
  };

  /** Always string — mixed numeric/string `visit.id` from APIs must match the ref or the effect re-syncs every render and clears the assign search. */
  const visitFormSyncKey =
    visit != null && visit.id != null && visit.id !== ""
      ? String(visit.id)
      : "";

  useEffect(() => {
    if (!isOpen) {
      lastVisitFormSyncKeyRef.current = null;
      return;
    }
    if (lastVisitFormSyncKeyRef.current === visitFormSyncKey) {
      return;
    }
    lastVisitFormSyncKeyRef.current = visitFormSyncKey;

    setAssignSearchText("");
    setTeamDropdownOpen(false);
    const v = visitRef.current;
    if (v) {
      reset(v);
    } else {
      reset(createEmptyVisit());
    }
  }, [isOpen, visitFormSyncKey, reset]);

  const isRepeated = watch("repeated");

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!getValues("title")?.trim()) {
      nextErrors.title = intl.formatMessage({ id: "requiredField" });
    } else if (!isAlphaNumericText(getValues("title"))) {
      nextErrors.title = intl.formatMessage({
        id: "jobs.visits.titleValidation",
        defaultMessage: "Title must be alpha-numeric.",
      });
    }

    if (!getValues("assign_to")?.length) {
      nextErrors.assign_to = intl.formatMessage({
        id: "jobs.visits.assignRequired",
        defaultMessage: "Please assign at least one member.",
      });
    }

    if (!getValues("scheduleLater")) {
      if (!getValues("startDate"))
        nextErrors.startDate = intl.formatMessage({ id: "requiredField" });
      if (!getValues("endDate"))
        nextErrors.endDate = intl.formatMessage({ id: "requiredField" });
    }

    if (!getValues("anytime") && !getValues("scheduleLater")) {
      if (!getValues("startTime"))
        nextErrors.startTime = intl.formatMessage({ id: "requiredField" });
      if (!getValues("endTime"))
        nextErrors.endTime = intl.formatMessage({ id: "requiredField" });
    }

    if (getValues("repeated")) {
      if (!getValues("repeatEvery")) {
        nextErrors.repeatEvery = intl.formatMessage({ id: "requiredField" });
      }
      if (getValues("repeatMode") === "1") {
        const count = Number(getValues("ends-after"));
        if (!Number.isInteger(count) || count <= 0) {
          nextErrors["ends-after"] = intl.formatMessage({
            id: "jobs.visits.endsAfterValidation",
            defaultMessage: "Please enter a positive number.",
          });
        }
      } else if (!getValues("ends-at")) {
        nextErrors["ends-at"] = intl.formatMessage({ id: "requiredField" });
      }
    }

    if (
      !getValues("scheduleLater") &&
      getValues("startDate") &&
      getValues("endDate")
    ) {
      const start = parseComparableDate(getValues("startDate"));
      const end = parseComparableDate(getValues("endDate"));
      if (start && end && end.getTime() < start.getTime()) {
        nextErrors.endDate = intl.formatMessage({
          id: "jobs.visits.endDateValidation",
          defaultMessage: "End date must be on or after start date.",
        });
      }
    }

    if (
      !getValues("scheduleLater") &&
      !getValues("anytime") &&
      getValues("startDate") &&
      getValues("endDate") &&
      getValues("startTime") &&
      getValues("endTime") &&
      getValues("startDate") === getValues("endDate") &&
      getValues("endTime") <= getValues("startTime")
    ) {
      nextErrors.endTime = intl.formatMessage({
        id: "jobs.visits.endTimeValidation",
        defaultMessage: "End time must be later than start time.",
      });
    }

    return Object.keys(nextErrors).length === 0;
  };

  const submitVisit = (data: VisitRecord) => {
    if (!validate()) return;
    onSubmit({
      ...data,
      title: data.title.trim(),
      instructions: data.instructions?.trim() || "",
    });
  };

  if (!isOpen) return null;

  const title = isViewMode
    ? intl.formatMessage({
        id: "jobs.visits.detailsTitle",
        defaultMessage: "Visit details",
      })
    : isEditMode
      ? intl.formatMessage({
          id: "jobs.visits.editTitle",
          defaultMessage: "Edit visit",
        })
      : intl.formatMessage({
          id: "jobs.visits.addTitle",
          defaultMessage: "Add visit",
        });

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={title}
        maxWidth="564px"
        className="add-visit-modal"
        closeOnBackdropClick={!isEditMode}
        buttons={[
          {
            click: () => {
              onClose();
            },
            buttonModel: {
              content: formatMessage({ id: "settings.cancel" }),
              disabled: false,
            },
          },
          {
            click: () => {
              void handleSubmit(submitVisit);
            },
            buttonModel: {
              isPrimary: true,
              content:
                // ? formatMessage({ id: "loading" })
                formatMessage({ id: "settings.save" }),
              // disabled: false,
            },
          },
        ]}
      >
        <div className="space-y-4">
          <FormProvider {...methods}>
            <form
              onSubmit={handleSubmit(submitVisit)}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-4">
                <Controller
                  name="title"
                  control={control}
                  render={({ field }) => (
                    <SyncfusionInput
                      id="title"
                      maxLength={100}
                      label={intl.formatMessage({ id: "jobs.visits.title" })}
                      placeholder={intl.formatMessage({
                        id: "jobs.visits.title",
                      })}
                      value={field.value}
                      change={(e: { value?: string }) =>
                        field.onChange(e.value ?? "")
                      }
                      error={!!errors.title}
                    />
                  )}
                />
                <ErrorMessage
                  errors={errors}
                  name="title"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>
              <div className="flex flex-col gap-4">
                <Controller
                  name="instructions"
                  control={control}
                  rules={{
                    required: formatMessage({
                      id: "jobs.visits.instructionsRequired",
                    }),
                  }}
                  render={({ field }) => (
                    <textarea
                      {...field}
                      maxLength={500}
                      rows={4}
                      className={`w-full h-[80px] px-3 py-2 text-sm border rounded-lg outline-none resize-none text-label placeholder:text-[#9CA3AF] transition-colors ${errors.instructions ? "border-red-400 focus:border-red-500" : "border-[#D1D5DB] focus:border-[#6B7280]"}`}
                    />
                  )}
                />
                <ErrorMessage
                  errors={errors}
                  name="instructions"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>
              <div className="relative z-[2] isolate">
                <MultiSelectChipCombobox
                  key={visitFormSyncKey || "assign-to"}
                  comboboxId="assign-to-input"
                  listboxId="assign-to-listbox"
                  label={intl.formatMessage({ id: "jobs.visits.assignTo" })}
                  onLabelClick={() => {
                    closeAssignDropdownIfOpen();
                  }}
                  error={!!errors.assign_to}
                  open={isViewMode ? false : teamDropdownOpen}
                  onOpenChange={handleAssignComboOpenChange}
                  chips={assignToChips}
                  onRemoveChip={(id, e) => removeAssignMember(id, e)}
                  removeChipAriaLabel={intl.formatMessage({
                    id: "remove",
                    defaultMessage: "Remove",
                  })}
                  searchValue={assignSearchText}
                  onSearchChange={handleAssignSearchChange}
                  searchInputReadOnly={isViewMode}
                  placeholder={intl.formatMessage({
                    id: "jobs.visits.assignSearch",
                    defaultMessage: "Search…",
                  })}
                  renderDropdown={(filterQuery) => {
                    const pickList = filterTeamPickList(
                      effectiveTeamMemberOptions,
                      filterQuery,
                      apiMemberSearchHaystackById,
                    );
                    return (
                      <div
                        id="assign-to-listbox"
                        role="listbox"
                        className="w-full min-w-0"
                      >
                        {selectedAssignIdSet.size > 0 && (
                          <button
                            type="button"
                            role="option"
                            className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-secondary)] hover:bg-[#F3F4F6]"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={clearAllAssignees}
                          >
                            {formatMessage({ id: "addRequest.clearSelection" })}
                          </button>
                        )}
                        {pickList.length === 0 ? (
                          <div className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">
                            {formatMessage({ id: "settings.noResults" })}
                          </div>
                        ) : (
                          pickList.map((member) => {
                            const isSelected = selectedAssignIdSet.has(
                              String(member.value),
                            );
                            return (
                              <button
                                key={String(member.value)}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-primary)] hover:bg-[#F3F4F6]"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  toggleAssignMember(String(member.value))
                                }
                              >
                                {isSelected ? (
                                  <HiCheck className="h-4 w-4 shrink-0 text-[var(--color-text-primary)]" />
                                ) : (
                                  <span
                                    className="h-4 w-4 shrink-0"
                                    aria-hidden
                                  />
                                )}
                                {member.text}
                              </button>
                            );
                          })
                        )}
                      </div>
                    );
                  }}
                >
                  <ErrorMessage
                    errors={errors}
                    name="assign_to"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </MultiSelectChipCombobox>
              </div>

              <div className="border-t border-[#E5E7EB]" />

              <div className="space-y-3">
                <h3 className="add-visit-section-title text-lg font-medium leading-7 tracking-normal text-[#111827]">
                  {intl.formatMessage({ id: "jobs.visits.scheduleSection" })}
                </h3>

                <label className="flex items-center gap-2 text-sm text-[#374151]">
                  <SyncfusionCheckbox
                    id="schedule-later"
                    disabled={isViewMode}
                    checked={getValues("scheduleLater") ?? false}
                    change={(checked: boolean) =>
                      setValue("scheduleLater", checked ?? false)
                    }
                    label={intl.formatMessage({
                      id: "jobs.visits.scheduleLaterLabel",
                    })}
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <Controller
                      name="startDate"
                      control={control}
                      rules={{
                        required: !watch("scheduleLater")
                          ? formatMessage({
                              id: "requiredField",
                            })
                          : false,
                      }}
                      render={({ field }) => (
                        <SyncfusionDatePicker
                          id="start-date"
                          placeholder={intl.formatMessage({
                            id: "jobs.visits.startDate",
                          })}
                          error={!!errors.startDate}
                          disabled={isViewMode || getValues("scheduleLater")}
                          value={field.value}
                          change={(value: string) =>
                            field.onChange(value ?? "")
                          }
                        />
                      )}
                    />
                  </div>
                  <div className="relative">
                    <Controller
                      name="endDate"
                      control={control}
                      rules={{
                        required: !watch("scheduleLater")
                          ? formatMessage({
                              id: "requiredField",
                            })
                          : false,
                      }}
                      render={({ field }) => (
                        <SyncfusionDatePicker
                          id="end-date"
                          placeholder={intl.formatMessage({
                            id: "jobs.visits.endDate",
                          })}
                          error={!!errors.endDate}
                          disabled={isViewMode || getValues("scheduleLater")}
                          value={field.value}
                          change={(value: string) =>
                            field.onChange(value ?? "")
                          }
                        />
                      )}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-[#374151]">
                  <Controller
                    name="anytime"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionCheckbox
                        id="anytime"
                        disabled={isViewMode || getValues("scheduleLater")}
                        checked={field.value}
                        change={(checked: boolean) => field.onChange(checked)}
                        label={intl.formatMessage({
                          id: "jobs.visits.anytimeLabel",
                          defaultMessage: "Anytime",
                        })}
                      />
                    )}
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <Controller
                      name="startTime"
                      control={control}
                      rules={{
                        required:
                          !watch("anytime") && !watch("scheduleLater")
                            ? formatMessage({
                                id: "requiredField",
                              })
                            : false,
                      }}
                      render={({ field }) => (
                        <SyncfusionTimePicker
                          id="start-time"
                          placeholder={intl.formatMessage({
                            id: "jobs.visits.startTime",
                            defaultMessage: "Start time",
                          })}
                          error={!!errors.startTime}
                          disabled={
                            isViewMode ||
                            getValues("anytime") === true ||
                            getValues("scheduleLater") === true
                          }
                          value={field.value}
                          change={(value: string) =>
                            field.onChange(value ?? "")
                          }
                        />
                      )}
                    />
                  </div>
                  <div className="relative">
                    <Controller
                      name="endTime"
                      control={control}
                      rules={{
                        required:
                          !watch("anytime") && !watch("scheduleLater")
                            ? formatMessage({
                                id: "requiredField",
                              })
                            : false,
                      }}
                      render={({ field }) => (
                        <SyncfusionTimePicker
                          id="end-time"
                          placeholder={intl.formatMessage({
                            id: "jobs.visits.endTime",
                            defaultMessage: "End time",
                          })}
                          error={!!errors.endTime}
                          disabled={
                            isViewMode ||
                            getValues("anytime") === true ||
                            getValues("scheduleLater") === true
                          }
                          value={field.value}
                          change={(value: string) =>
                            field.onChange(value ?? "")
                          }
                        />
                      )}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E5E7EB]" />

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Controller
                    name="repeated"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionSwitch
                        checked={field.value}
                        disabled={isViewMode}
                        change={() => {
                          field.onChange(!field.value);
                        }}
                      />
                    )}
                  />
                  <span className="text-sm text-foreground">
                    {intl.formatMessage({
                      id: "jobs.visits.repeatedLabel",
                      defaultMessage: "Repeat",
                    })}
                  </span>
                </div>

                {isRepeated && (
                  <div className="space-y-3">
                    <Controller
                      name="repeatEvery"
                      control={control}
                      render={({ field }) => (
                        <SyncfusionSelect
                          dataSource={VISIT_REPEAT_OPTIONS}
                          id="repeat-every"
                          label={intl.formatMessage({
                            id: "jobs.visits.repeatEvery",
                            defaultMessage: "Repeat every",
                          })}
                          placeholder={intl.formatMessage({
                            id: "jobs.visits.selectDuration",
                          })}
                          fields={{ text: "text", value: "value" }}
                          change={(e: { value?: string }) =>
                            field.onChange(e.value ?? "")
                          }
                          error={!!errors.repeatEvery}
                          value={field.value ?? ""}
                        />
                      )}
                    />
                    <Controller
                      name="repeatMode"
                      control={control}
                      rules={{
                        required: formatMessage({
                          id: "requiredField",
                        }),
                      }}
                      render={({ field }) => (
                        <div className="space-y-2">
                          {repeatModeOptions.map((option) => (
                            <label
                              key={option.value}
                              className="flex items-center gap-2 text-sm text-[#374151]"
                            >
                              <div className="add-member-radio">
                                <RadioButtonComponent
                                  value={option.value}
                                  checked={field.value === option.value}
                                  change={() => {
                                    field.onChange(option.value);
                                  }}
                                />
                              </div>
                              <span className="text-sm text-foreground">
                                {option.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    />
                    {
                      watch("repeatMode") === "1" && (
                        <Controller
                          name="ends-after"
                          control={control}
                          render={({ field }) => (
                            <SyncfusionInput
                              id="ends-after"
                              type="number"
                              placeholder={intl.formatMessage({
                                id: "jobs.visits.endsAfter",
                                defaultMessage: "Ends after",
                              })}
                              error={!!errors["ends-after"]}
                              value={field.value ?? ""}
                              change={(e: { value?: string }) =>
                                field.onChange(e.value ?? "")
                              }
                            />
                          )}
                        />
                      ) }
                    {watch("repeatMode") === "2" && (
                      <Controller
                        name="ends-at"
                        control={control}
                        render={({ field }) => (
                          <SyncfusionDatePicker
                            id="ends-at"
                            placeholder={intl.formatMessage({
                              id: "jobs.visits.endsAt",
                            })}
                            error={!!errors["ends-at"]}
                            disabled={isViewMode || getValues("scheduleLater")}
                            value={field.value ?? ""}
                            change={(value: string) =>
                              field.onChange(value ?? "")
                            }
                          />
                        )}
                      />
                    )}
                  </div>
                )}
              </div>

              {isViewMode && visit ? (
                <>
                  <div className="border-t border-[#E5E7EB]" />
                  <div className="grid gap-3 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-sm text-[#374151] sm:grid-cols-2">
                    <SummaryRow
                      label={intl.formatMessage({
                        id: "jobs.visits.status",
                        defaultMessage: "Status",
                      })}
                      value={
                        visit.isCompleted
                          ? intl.formatMessage({
                              id: "jobs.visits.completed",
                              defaultMessage: "Completed",
                            })
                          : intl.formatMessage({
                              id: "jobs.visits.pending",
                              defaultMessage: "Pending",
                            })
                      }
                    />
                    <SummaryRow
                      label={intl.formatMessage({
                        id: "jobs.visits.schedule",
                        defaultMessage: "Schedule",
                      })}
                      value={`${formatDateText(visit.startDate, intl)}${visit.startTime ? `, ${formatTimeText(visit.startTime)}` : ""}`}
                    />
                    <SummaryRow
                      label={intl.formatMessage({
                        id: "jobs.visits.endSchedule",
                        defaultMessage: "End schedule",
                      })}
                      value={`${formatDateText(visit.endDate, intl)}${visit.endTime ? `, ${formatTimeText(visit.endTime)}` : ""}`}
                    />
                    <SummaryRow
                      label={intl.formatMessage({
                        id: "jobs.visits.repeat",
                        defaultMessage: "Repeat",
                      })}
                      value={
                        visit.repeated
                          ? `${visit.repeatEvery}${visit.repeatMode === "1" ? `, ${visit["ends-after"]}` : visit["ends-at"] ? `, ${visit["ends-at"]}` : ""}`
                          : "-"
                      }
                    />
                  </div>
                </>
              ) : null}

              {isViewMode && visit?.completedAt ? (
                <div className="rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
                  {intl.formatMessage(
                    {
                      id: "jobs.visits.completedAt",
                      defaultMessage: "Completed on {date}",
                    },
                    { date: visit.completedAt },
                  )}
                </div>
              ) : null}
            </form>
          </FormProvider>
        </div>
      </Modal>
    </>
  );
}
