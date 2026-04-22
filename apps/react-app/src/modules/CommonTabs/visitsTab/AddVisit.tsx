import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import {
  type SearchableSelectOption,
  SyncfusionCheckbox,
  SyncfusionDatePicker,
  SyncfusionTimePicker,
  SyncfusionInput,
  FieldErrorMessage,
  Modal,
  MultiSelectChipCombobox,
  SyncfusionSelect,
} from "@jadwalh-field/ui";
import {
  createEmptyVisit,
  type VisitAssignee,
  type VisitRecord,
} from "./types";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import type { User } from "@/services/types";
import { useGetAllTeamMembers } from "@/services/team-service";
import { HiCheck } from "react-icons/hi2";
import { TEAM_REMINDER_OPTIONS } from "@/modules/requests/components/addRequest/constants";

/** `/users/list` rows are typed as `User` but often include `full_name` / Latin names like team roster payloads. */
type TeamListMemberRow = User & { full_name?: string };

interface VisitModalProps {
  isOpen: boolean;
  visit: VisitRecord | null;
  teamMemberOptions?: SearchableSelectOption[];
  onClose: () => void;
  onSubmit: (visit: VisitRecord) => void;
  onSwitchToEdit?: () => void;
}

function stripAssignSearchNoise(s: string): string {
  return String(s ?? "").replace(
    /[\u200e\u200f\u202a-\u202e\u2066-\u2069\u200b-\u200d\ufeff]/g,
    "",
  );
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

function assignSearchMatchesHaystack(
  haystackRaw: string,
  queryRaw: string,
): boolean {
  const q = foldAssignSearch(queryRaw);
  if (!q) return false;
  const hay = foldAssignSearch(haystackRaw);
  if (!hay) return false;
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((t) => hay.includes(t));
}

function apiHaystackLookup(map: Map<string, string>, idStr: string): string {
  const direct = map.get(idStr);
  if (direct != null && direct !== "") return direct;
  const n = Number(idStr);
  if (idStr !== "" && Number.isFinite(n)) {
    const alt = map.get(String(n));
    if (alt != null && alt !== "") return alt;
  }
  return "";
}

/** Normalize RHF value: objects from API, legacy string ids, or mixed after bad toggles. */
function toAssigneeRowList(raw: unknown): VisitAssignee[] {
  if (!Array.isArray(raw)) return [];
  const rows: VisitAssignee[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    if (entry != null && typeof entry === "object" && "id" in entry) {
      const o = entry as VisitAssignee;
      const id = String(o.id ?? "").trim();
      if (!id) continue;
      rows.push({
        id,
        name: String(o.name ?? "").trim() || id,
        ...(o.imageUrl ? { imageUrl: o.imageUrl } : {}),
      });
      continue;
    }
    const id = String(entry ?? "").trim();
    if (!id) continue;
    rows.push({ id, name: id });
  }
  return rows;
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

export function VisitModal({
  isOpen,
  visit,
  teamMemberOptions = [],
  onClose,
  onSubmit,
}: VisitModalProps) {
  const { formatMessage } = useIntl();

  const methods = useForm<VisitRecord>({
    defaultValues: createEmptyVisit(),
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldFocusError: true,
  });

  const { data: teamMembersFromApi } = useGetAllTeamMembers();

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    reset,
    watch,
    trigger,
    clearErrors,
    formState: { errors },
  } = methods;

  const schedule_later = watch("schedule_later");
  const schedule_anytime = watch("schedule_anytime");
  const start_date_w = watch("start_date");
  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);
  const [assignSearchText, setAssignSearchText] = useState("");
  const assignListboxRef = useRef<HTMLDivElement | null>(null);
  const assignListboxPointerCleanupRef = useRef<(() => void) | null>(null);
  const assignListActionsRef = useRef<{
    clear: () => void;
    toggle: (memberId: string) => void;
  }>({ clear: () => {}, toggle: () => {} });
  /** Avoid clearing assign search when `visit` is a new object reference each parent render (same id). */
  const lastVisitFormSyncKeyRef = useRef<string | null>(null);
  const visitRef = useRef(visit);
  visitRef.current = visit;

  const watchedAssignTo = watch("assigned_team_member_ids");

  /** End date cannot be before today or before start date (whichever is later). */
  const endDateMin = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const raw = start_date_w == null ? "" : String(start_date_w).trim();
    if (raw === "") return today;
    const s = new Date(raw + "T00:00:00");
    if (Number.isNaN(s.getTime())) return today;
    s.setHours(0, 0, 0, 0);
    return s.getTime() < today.getTime() ? today : s;
  }, [start_date_w]);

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

  /** Same labels as the roster API — used when options merge / find misses (e.g. value type quirks). */
  const apiMemberLabelById = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of apiTeamMemberOptions) {
      const id = String(row?.value ?? "").trim();
      if (!id) continue;
      const t = String(row.text ?? "").trim();
      if (t) map.set(id, t);
    }
    return map;
  }, [apiTeamMemberOptions]);

  /** All searchable name parts per API user (display `text` may be Arabic-only while first/last/full_name are Latin). */
  const apiMemberSearchHaystackById = useMemo(() => {
    const map = new Map<string, string>();
    const list = teamMembersFromApi;
    if (!Array.isArray(list)) return map;
    for (const raw of list) {
      const u = raw as TeamListMemberRow;
      const id = String(u.id);
      const parts = [
        u.name,
        u.full_name,
        u.first_name,
        u.last_name,
        u.email,
        id,
      ]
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
      const existing = byId.get(id);
      const propText = String(o.text ?? "").trim();
      const text =
        propText && propText !== id
          ? propText
          : existing?.text && existing.text !== id
            ? existing.text
            : propText || existing?.text || id;
      byId.set(id, {
        value: o.value ?? id,
        text,
        description: o.description ?? existing?.description,
      });
    }
    const fromVisit = toAssigneeRowList(watchedAssignTo);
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
    return toAssigneeRowList(watchedAssignTo).map((a) => {
      const id = String(a.id);
      const stored = String(a.name ?? "").trim();
      const fromPool = String(
        effectiveTeamMemberOptions.find(
          (m) => String(m.value ?? "").trim() === id,
        )?.text ?? "",
      ).trim();
      const storedLooksLikeIdOnly = !stored || stored === id;
      const label =
        (storedLooksLikeIdOnly ? "" : stored) ||
        fromPool ||
        apiMemberLabelById.get(id) ||
        stored ||
        id;
      return { id, label };
    });
  }, [watchedAssignTo, effectiveTeamMemberOptions, apiMemberLabelById]);

  const selectedAssignIdSet = useMemo(() => {
    return new Set(toAssigneeRowList(watchedAssignTo).map((a) => String(a.id)));
  }, [watchedAssignTo]);

  const handleAssignComboOpenChange = useCallback((nextOpen: boolean) => {
    setTeamDropdownOpen(nextOpen);
  }, []);

  const handleAssignSearchChange = useCallback((value: string) => {
    const cleaned = stripAssignSearchNoise(value);
    setAssignSearchText(cleaned);
    if (cleaned.length > 0) setTeamDropdownOpen(true);
  }, []);

  const toggleAssignMember = (memberId: string, pickedLabel?: string) => {
    const idStr = String(memberId ?? "").trim();
    if (!idStr) return;
    const current = toAssigneeRowList(getValues("assigned_team_member_ids"));
    const exists = current.some((a) => a.id === idStr);
    let next: VisitAssignee[];
    if (exists) {
      next = current.filter((a) => a.id !== idStr);
    } else {
      const fromRow = String(pickedLabel ?? "").trim();
      const fromMerged = String(
        effectiveTeamMemberOptions.find(
          (m) => String(m.value ?? "").trim() === idStr,
        )?.text ?? "",
      ).trim();
      const name =
        fromRow || fromMerged || apiMemberLabelById.get(idStr) || idStr;
      next = [...current, { id: idStr, name }];
    }
    setValue("assigned_team_member_ids", next, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const removeAssignMember = (
    memberId: string,
    e: { stopPropagation: () => void },
  ) => {
    e.stopPropagation();
    const current = toAssigneeRowList(getValues("assigned_team_member_ids"));
    setValue(
      "assigned_team_member_ids",
      current.filter((a) => a.id !== String(memberId)),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const clearAllAssignees = () => {
    setValue("assigned_team_member_ids", [], {
      shouldDirty: true,
      shouldValidate: true,
    });
    setAssignSearchText("");
    setTeamDropdownOpen(false);
  };

  const closeAssignDropdownIfOpen = () => {
    if (teamDropdownOpen) setTeamDropdownOpen(false);
  };

  assignListActionsRef.current = {
    clear: clearAllAssignees,
    toggle: (memberId: string) => {
      const id = String(memberId ?? "").trim();
      if (!id) return;
      const row = effectiveTeamMemberOptions.find(
        (m) => String(m.value ?? "").trim() === id,
      );
      const pickedLabel = row != null ? String(row.text ?? "").trim() : "";
      toggleAssignMember(id, pickedLabel);
    },
  };

  const assignListboxRefCallback = useCallback(
    (node: HTMLDivElement | null) => {
      assignListboxRef.current = node;
      assignListboxPointerCleanupRef.current?.();
      assignListboxPointerCleanupRef.current = null;
      if (!node) return;
      const onPointerDownCapture = (e: PointerEvent) => {
        if (e.button !== 0) return;
        const t = e.target;
        if (!(t instanceof Node)) return;
        const from =
          t instanceof Element
            ? t
            : t.parentNode instanceof Element
              ? t.parentNode
              : null;
        if (!from) return;
        const btn = from.closest(
          "button[role=option]",
        ) as HTMLButtonElement | null;
        if (!btn || !node.contains(btn)) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const { clear, toggle } = assignListActionsRef.current;
        if (
          btn.getAttribute("data-assign-clear") === "1" ||
          btn.dataset.assignClear === "1"
        ) {
          clear();
          return;
        }
        const id = btn.getAttribute("data-member-id") ?? btn.dataset.memberId;
        if (id) toggle(id);
      };
      node.addEventListener("pointerdown", onPointerDownCapture, {
        capture: true,
      });
      assignListboxPointerCleanupRef.current = () => {
        node.removeEventListener("pointerdown", onPointerDownCapture, {
          capture: true,
        });
      };
    },
    [],
  );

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

  const submitVisit = (data: VisitRecord) => {
    onSubmit({
      ...data,
      title: data.title.trim(),
      instructions: data.instructions?.trim() || "",
      assigned_team_member_ids: data.assigned_team_member_ids.map((member) =>
        typeof member === "number" ? member : Number(member.id),
      ),
    } as VisitRecord);
  };

  if (!isOpen) return null;

  const title = visit?.id
    ? formatMessage({
        id: "jobs.visits.editTitle",
        defaultMessage: "Edit visit",
      })
    : formatMessage({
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
        closeOnBackdropClick={false}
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
              handleSubmit(submitVisit)();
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
                      label={formatMessage({ id: "jobs.visits.title" })}
                      placeholder={formatMessage({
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
              <div className="flex flex-col gap-1">
                <Controller
                  name="instructions"
                  control={control}
                  render={({ field }) => (
                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-medium text-[#374151]">
                        {formatMessage({ id: "jobs.visits.instructions" })}
                      </label>
                      <textarea
                        {...field}
                        maxLength={500}
                        rows={4}
                        className={`w-full h-[80px] px-3 py-2 text-sm border rounded-lg outline-none resize-none text-label placeholder:text-[#9CA3AF] transition-colors ${errors.instructions ? "border-red-400 focus:border-red-500" : "border-[#D1D5DB] focus:border-[#6B7280]"}`}
                      />
                    </div>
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
              <div className="relative z-[2000] isolate">
                <MultiSelectChipCombobox
                  comboboxId="assign-to-input"
                  listboxId="assign-to-listbox"
                  dropdownPlacement="inline"
                  className="relative"
                  label={formatMessage({ id: "jobs.visits.assignTo" })}
                  onLabelClick={(e) => {
                    e.preventDefault();
                    closeAssignDropdownIfOpen();
                  }}
                  error={!!errors.assigned_team_member_ids}
                  open={teamDropdownOpen}
                  onOpenChange={handleAssignComboOpenChange}
                  chips={assignToChips}
                  onRemoveChip={(id, e) => removeAssignMember(id, e)}
                  removeChipAriaLabel={formatMessage({
                    id: "remove",
                    defaultMessage: "Remove",
                  })}
                  searchValue={assignSearchText}
                  onSearchChange={handleAssignSearchChange}
                  searchInputReadOnly={false}
                  placeholder={formatMessage({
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
                        ref={assignListboxRefCallback}
                        id="assign-to-listbox"
                        role="listbox"
                        className="w-full min-w-0"
                      >
                        {selectedAssignIdSet.size > 0 && (
                          <button
                            type="button"
                            role="option"
                            className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-secondary)] hover:bg-[#F3F4F6]"
                            data-assign-clear="1"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              clearAllAssignees();
                            }}
                            onKeyDown={(e) => {
                              if (e.key !== "Enter" && e.key !== " ") return;
                              e.preventDefault();
                              e.stopPropagation();
                              clearAllAssignees();
                            }}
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
                                data-member-id={String(member.value)}
                                aria-selected={isSelected}
                                className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-[var(--color-text-primary)] hover:bg-[#F3F4F6]"
                                onKeyDown={(e) => {
                                  if (e.key !== "Enter" && e.key !== " ")
                                    return;
                                  e.preventDefault();
                                  e.stopPropagation();
                                  // toggleAssignMember(
                                  //   String(member.value),
                                  //   member.text,
                                  // );
                                }}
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
                    name="assigned_team_member_ids"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </MultiSelectChipCombobox>
              </div>

              {watchedAssignTo && watchedAssignTo.length > 0 && (
                <>
                  <Controller
                    name="email_team_when_assigned"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionCheckbox
                        id="email-team-when-assigned"
                        checked={field.value}
                        change={(checked) => field.onChange(checked)}
                        label={formatMessage({
                          id: "addRequest.emailTeamWhenAssigned",
                        })}
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="email_team_when_assigned"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                  <Controller
                    name="team_reminder"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionSelect
                        id="team-reminder"
                        label={formatMessage({ id: "addRequest.teamReminder" })}
                        placeholder={formatMessage({
                          id: "addRequest.teamReminder.none",
                        })}
                        value={field.value}
                        change={(e: { value?: string }) =>
                          field.onChange(
                            (e as { value?: string })?.value ?? "none",
                          )
                        }
                        dataSource={TEAM_REMINDER_OPTIONS.map((opt) => ({
                          value: opt.value,
                          text: formatMessage({ id: opt.textKey }),
                        }))}
                        fields={{ value: "value", text: "text" }}
                        error={!!errors.team_reminder}
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="team_reminder"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </>
              )}

              <div className="border-t border-[#E5E7EB]" />

              <div className="space-y-3">
                <h3 className="add-visit-section-title text-lg font-medium leading-7 tracking-normal text-[#111827]">
                  {formatMessage({ id: "jobs.visits.scheduleSection" })}
                </h3>

                <label className="flex items-center gap-2 text-sm text-[#374151]">
                  <SyncfusionCheckbox
                    id="schedule-later"
                    disabled={false}
                    checked={schedule_later ?? false}
                    change={(checked: boolean) => {
                      setValue("schedule_later", checked ?? false, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      clearErrors(["start_date", "end_date"]);
                      if (!checked) {
                        setValue(
                          "start_date",
                          new Date().toISOString().split("T")[0],
                        );
                        setValue(
                          "end_date",
                          new Date().toISOString().split("T")[0],
                        );
                      } else {
                        setValue("schedule_anytime", true);
                        setValue("start_date", "");
                        setValue("end_date", "");
                        setValue("start_time", "");
                        setValue("end_time", "");
                        clearErrors([
                          "start_date",
                          "end_date",
                          "start_time",
                          "end_time",
                        ]);
                      }
                    }}
                    label={formatMessage({
                      id: "jobs.visits.scheduleLaterLabel",
                    })}
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <div className="flex flex-col gap-1">
                      <Controller
                        name="start_date"
                        control={control}
                        disabled={!!schedule_later}
                        rules={{
                          validate: (value, allValues) => {
                            if (allValues.schedule_later === true) return true;
                            const v = value == null ? "" : String(value).trim();
                            if (v === "") {
                              return formatMessage({
                                id: "addRequest.validation.scheduleStartDateRequired",
                              });
                            }
                            return true;
                          },
                        }}
                        render={({ field }) => (
                          <SyncfusionDatePicker
                            id="start-date"
                            placeholder={formatMessage({
                              id: "jobs.visits.startDate",
                            })}
                            error={!!errors.start_date}
                            disabled={!!schedule_later}
                            value={field.value}
                            change={(value: string) => {
                              field.onChange(value ?? "");
                              if (
                                new Date(watch("end_date")).getTime() <
                                new Date(value).getTime()
                              ) {
                                setValue("end_date", value ?? "");
                              }
                              void trigger("end_time");
                            }}
                          />
                        )}
                      />
                      <ErrorMessage
                        errors={errors}
                        name="start_date"
                        render={({ message }) => (
                          <FieldErrorMessage
                            message={message}
                            className="mt-1"
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="relative">
                    <div className="flex flex-col gap-1">
                      <Controller
                        name="end_date"
                        control={control}
                        disabled={!!schedule_later}
                        rules={{
                          validate: (value, allValues) => {
                            if (allValues.schedule_later === true) return true;
                            const v = value == null ? "" : String(value).trim();
                            if (v === "") {
                              return formatMessage({
                                id: "addRequest.validation.scheduleEndDateRequired",
                              });
                            }
                            const startRaw = allValues.start_date;
                            const startS =
                              startRaw == null ? "" : String(startRaw).trim();
                            if (startS !== "" && v < startS) {
                              return formatMessage({
                                id: "jobs.visits.end_dateValidation",
                                defaultMessage:
                                  "End date must be on or after start date.",
                              });
                            }
                            return true;
                          },
                        }}
                        render={({ field }) => (
                          <SyncfusionDatePicker
                            id="end-date"
                            placeholder={formatMessage({
                              id: "jobs.visits.endDate",
                            })}
                            error={!!errors.end_date}
                            minDate={endDateMin}
                            disabled={!!schedule_later}
                            value={field.value}
                            change={(value: string) => {
                              field.onChange(value ?? "");
                              void trigger("end_time");
                            }}
                          />
                        )}
                      />
                      <ErrorMessage
                        errors={errors}
                        name="end_date"
                        render={({ message }) => (
                          <FieldErrorMessage
                            message={message}
                            className="mt-1"
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-[#374151]">
                  <Controller
                    name="schedule_anytime"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionCheckbox
                        id="schedule_anytime"
                        disabled={!!schedule_later}
                        checked={field.value}
                        change={(checked: boolean) => {
                          field.onChange(checked);
                          setValue("start_time", "");
                          setValue("end_time", "");
                          clearErrors(["start_time", "end_time"]);
                          void trigger(["start_time", "end_time"]);
                        }}
                        label={formatMessage({
                          id: "jobs.visits.anytimeLabel",
                          defaultMessage: "schedule_anytime",
                        })}
                      />
                    )}
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <div className="flex flex-col gap-1">
                      <Controller
                        name="start_time"
                        control={control}
                        disabled={
                          schedule_later === true || schedule_anytime === true
                        }
                        rules={{
                          validate: (value, allValues) => {
                            if (
                              allValues.schedule_later === true ||
                              allValues.schedule_anytime === true
                            ) {
                              return true;
                            }
                            const v = value == null ? "" : String(value).trim();
                            if (v === "") {
                              return formatMessage({
                                id: "requiredField",
                              });
                            }
                            return true;
                          },
                        }}
                        render={({ field }) => (
                          <SyncfusionTimePicker
                            placeholder={formatMessage({
                              id: "jobs.visits.startTime",
                              defaultMessage: "Start time",
                            })}
                            error={!!errors.start_time}
                            disabled={
                              schedule_anytime === true ||
                              schedule_later === true
                            }
                            value={field.value}
                            change={(value: string) => {
                              field.onChange(value ?? "");
                              void trigger("end_time");
                            }}
                          />
                        )}
                      />
                      <ErrorMessage
                        errors={errors}
                        name="start_time"
                        render={({ message }) => (
                          <FieldErrorMessage
                            message={message}
                            className="mt-1"
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="relative">
                    <div className="flex flex-col gap-1">
                      <Controller
                        name="end_time"
                        control={control}
                        disabled={
                          schedule_later === true || schedule_anytime === true
                        }
                        rules={{
                          validate: (value, allValues) => {
                            if (
                              allValues.schedule_later === true ||
                              allValues.schedule_anytime === true
                            ) {
                              return true;
                            }
                            const v = value == null ? "" : String(value).trim();
                            if (v === "") {
                              return formatMessage({
                                id: "requiredField",
                              });
                            }
                            const startT = String(
                              allValues.start_time ?? "",
                            ).trim();
                            const sd = String(
                              allValues.start_date ?? "",
                            ).trim();
                            const ed = String(allValues.end_date ?? "").trim();
                            if (
                              sd !== "" &&
                              ed !== "" &&
                              sd === ed &&
                              startT !== "" &&
                              v <= startT
                            ) {
                              return formatMessage({
                                id: "jobs.visits.end_timeValidation",
                                defaultMessage:
                                  "End time must be later than start time.",
                              });
                            }
                            return true;
                          },
                        }}
                        render={({ field }) => (
                          <SyncfusionTimePicker
                            id="end-time"
                            placeholder={formatMessage({
                              id: "jobs.visits.endTime",
                              defaultMessage: "End time",
                            })}
                            error={!!errors.end_time}
                            disabled={
                              schedule_anytime === true ||
                              schedule_later === true
                            }
                            value={field.value}
                            change={(value: string) =>
                              field.onChange(value ?? "")
                            }
                          />
                        )}
                      />
                      <ErrorMessage
                        errors={errors}
                        name="end_time"
                        render={({ message }) => (
                          <FieldErrorMessage
                            message={message}
                            className="mt-1"
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* <div className="border-t border-[#E5E7EB]" />

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Controller
                    name="repeated"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionSwitch
                        checked={field.value}
                        disabled={false}
                        change={() => {
                          field.onChange(!field.value);
                        }}
                      />
                    )}
                  />
                  <span className="text-sm text-foreground">
                    {formatMessage({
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
                          label={formatMessage({
                            id: "jobs.visits.repeatEvery",
                            defaultMessage: "Repeat every",
                          })}
                          placeholder={formatMessage({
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
                    {watch("repeatMode") === "1" && (
                      <Controller
                        name="ends-after"
                        control={control}
                        render={({ field }) => (
                          <SyncfusionInput
                            id="ends-after"
                            type="number"
                            placeholder={formatMessage({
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
                    )}
                    {watch("repeatMode") === "2" && (
                      <Controller
                        name="ends-at"
                        control={control}
                        render={({ field }) => (
                          <SyncfusionDatePicker
                            id="ends-at"
                            placeholder={formatMessage({
                              id: "jobs.visits.endsAt",
                            })}
                            error={!!errors["ends-at"]}
                            disabled={getValues("schedule_later")}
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
              </div> */}
            </form>
          </FormProvider>
        </div>
      </Modal>
    </>
  );
}
