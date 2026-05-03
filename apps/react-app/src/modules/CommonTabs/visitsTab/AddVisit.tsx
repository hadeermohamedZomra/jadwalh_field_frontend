import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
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
import {
  Controller,
  FormProvider,
  useForm,
  type FieldErrors,
  type SubmitErrorHandler,
  type SubmitHandler,
} from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import type { User } from "@/services/types";
import { useGetAllTeamMembers } from "@/services/team-service";
import { HiCheck } from "react-icons/hi2";
import { TEAM_REMINDER_OPTIONS } from "@/modules/requests/components/addRequest/constants";
import { parseTimeToMinutes } from "@/utils/date";

/** `/users/list` rows are typed as `User` but often include `full_name` / Latin names like team roster payloads. */
type TeamListMemberRow = User & { full_name?: string };

const VISIT_FORM_ERROR_SCROLL_ORDER: (keyof VisitRecord)[] = [
  "title",
  "instructions",
  "user_ids",
  "reminder",
  "start_date",
  "end_date",
  "start_time",
  "end_time",
];

const VISIT_FORM_FIELD_ANCHOR_ID: Partial<Record<keyof VisitRecord, string>> = {
  title: "title",
  instructions: "visit-instructions-field",
  user_ids: "assign-to-input",
  reminder: "team-reminder",
  start_date: "start-date",
  end_date: "end-date",
  start_time: "start-time",
  end_time: "end-time",
};

function scrollVisitFormToFirstError(formErrors: FieldErrors<VisitRecord>) {
  const tryKey = (key: keyof VisitRecord) => {
    if (formErrors[key] == null) return false;
    const id = VISIT_FORM_FIELD_ANCHOR_ID[key];
    if (!id) return false;
    const el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    return true;
  };
  for (const key of VISIT_FORM_ERROR_SCROLL_ORDER) {
    if (tryKey(key)) return;
  }
  for (const key of Object.keys(formErrors) as (keyof VisitRecord)[]) {
    if (tryKey(key)) return;
  }
}

interface VisitModalProps {
  isOpen: boolean;
  visit: VisitRecord | null;
  /** When set, modal shows the edit title while `visit` is still loading. */
  isEditingVisit?: boolean;
  /** Stabilises form sync while the GET visit is in flight; omit or null for "add" only. */
  editingVisitId?: string | null;
  teamMemberOptions?: SearchableSelectOption[];
  onClose: () => void;
  onSubmit: (visit: VisitRecord) => void;
  onSwitchToEdit?: () => void;
  isFetching: boolean;
  isSubmitting: boolean;
  /** Matches parent `visitFormSession` so the instructions field remounts only on each new dialog open, not on every re-render. */
  formInstanceKey: number;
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
  isEditingVisit = false,
  editingVisitId = null,
  teamMemberOptions = [],
  onClose,
  onSubmit,
  isSubmitting,
  formInstanceKey,
}: VisitModalProps): ReactNode {
  const { formatMessage } = useIntl();

  const methods = useForm<VisitRecord>({
    defaultValues: createEmptyVisit(),
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldFocusError: true,
    shouldUnregister: false,
  });

  const { data: teamMembersFromApi } = useGetAllTeamMembers({ enabled: isOpen });

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    reset,
    watch,
    trigger,
    clearErrors,
    setFocus,
    formState: { errors },
  } = methods;
  /** RHF can give a new `reset` function identity when any field changes; do not use `reset` in useEffect deps or effects re-run every keystroke and can clobber `instructions`. */
  const resetRef = useRef(reset);
  resetRef.current = reset;

  const is_schedule_later = watch("is_schedule_later");
  const is_any_time = watch("is_any_time");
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
  /** Syncfusion / modal timing can make `getElementById` miss the node on Save; ref always tracks the real textarea. */
  const instructionsTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  /** Last value from the textarea onChange; survives if the field unmounts before submit. */
  const instructionsDraftRef = useRef<string>("");
  /** Touch/pen: run save/cancel on pointerdown so first tap works while a field still has focus; skip duplicate click. */
  const saveCoarsePointerRef = useRef(false);
  const cancelCoarsePointerRef = useRef(false);
  const readInstructionsFromDom = useCallback((): string | undefined => {
    const n = instructionsTextareaRef.current;
    if (n && n.isConnected) return n.value;
    if (typeof document === "undefined") return undefined;
    const byId = document.getElementById(
      "visit-instructions-field",
    ) as HTMLTextAreaElement | null;
    if (byId?.isConnected) return byId.value;
    return undefined;
  }, []);

  const watchedAssignTo = watch("user_ids");

  /**
   * End date picker `min`: when start is set, use that calendar day (including past dates).
   * When start is empty, use today so the user cannot pick an end without a start in the deep past.
   */
  const endDateMin = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const raw = start_date_w == null ? "" : String(start_date_w).trim();
    if (raw === "") return today;
    const s = new Date(raw + "T00:00:00");
    if (Number.isNaN(s.getTime())) return today;
    s.setHours(0, 0, 0, 0);
    return s;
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

  /**
   * Display name by every id shape the job/visit API might send (`id`, `user_id`, string vs number).
   * Built from the raw list (not only `apiTeamMemberOptions`) so we never key only on the wrong id.
   */
  const apiMemberLabelById = useMemo(() => {
    const map = new Map<string, string>();
    const list = teamMembersFromApi;
    if (!Array.isArray(list)) return map;
    for (const raw of list) {
      const u = raw as TeamListMemberRow & {
        user_id?: string | number;
        member_id?: string | number;
      };
      const label =
        String(u.name ?? "").trim() ||
        String(u.full_name ?? "").trim() ||
        `${String(u.first_name ?? "").trim()} ${String(u.last_name ?? "").trim()}`.trim() ||
        String(u.email ?? "").trim() ||
        "";
      if (!label) continue;
      const keys = new Set<string>();
      for (const k of [u.id, u.user_id, u.member_id]) {
        if (k == null || k === "") continue;
        const s = String(k).trim();
        if (!s) continue;
        keys.add(s);
        if (Number.isFinite(Number(s))) {
          keys.add(String(Number(s)));
        }
      }
      for (const k of keys) {
        if (!map.has(k)) map.set(k, label);
      }
    }
    for (const row of apiTeamMemberOptions) {
      const id = String(row?.value ?? "").trim();
      if (!id) continue;
      const t = String(row.text ?? "").trim();
      if (t && t !== id) map.set(id, t);
    }
    return map;
  }, [teamMembersFromApi, apiTeamMemberOptions]);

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
      const fromRosterById = (uid: string) =>
        apiMemberLabelById.get(uid) ??
        (Number.isFinite(Number(uid))
          ? apiMemberLabelById.get(String(Number(uid)))
          : undefined);
      const storedLooksLikeIdOnly =
        !stored ||
        stored === id ||
        /^member\s+\d+$/i.test(stored);
      const label =
        (storedLooksLikeIdOnly ? "" : stored) ||
        fromPool ||
        fromRosterById(id) ||
        stored ||
        id;
      return { id, label };
    });
  }, [watchedAssignTo, effectiveTeamMemberOptions, apiMemberLabelById]);

  /**
   * Visit GET often returns `user_ids` as bare ids; roster loads async. Once team members are
   * available, merge display names into `user_ids` so chips and the payload are not id-only.
   */
  useEffect(() => {
    if (!isOpen) return;
    if (apiMemberLabelById.size === 0) return;
    const current = toAssigneeRowList(watchedAssignTo);
    if (current.length === 0) return;
    const lookup = (uid: string) =>
      apiMemberLabelById.get(uid) ??
      (Number.isFinite(Number(uid))
        ? apiMemberLabelById.get(String(Number(uid)))
        : undefined) ??
      "";
    let changed = false;
    const next: VisitAssignee[] = current.map((a) => {
      const id = String(a.id);
      const rawName = String(a.name ?? "").trim();
      /** `normalizeAssignees` used `Member N` when the API omitted `name`/`full_name` — still merge from roster. */
      const looksLikeMemberPlaceholder = /^member\s+\d+$/i.test(rawName);
      const hasRealName =
        rawName.length > 0 && rawName !== id && !looksLikeMemberPlaceholder;
      if (hasRealName) return a;
      const label = lookup(id);
      if (!label || label.trim() === id) return a;
      if (rawName === label.trim()) return a;
      changed = true;
      return { ...a, name: label.trim() };
    });
    if (changed) {
      setValue("user_ids", next, {
        shouldValidate: true,
        shouldDirty: false,
        shouldTouch: false,
      });
    }
  }, [isOpen, watchedAssignTo, apiMemberLabelById, setValue]);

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
    const current = toAssigneeRowList(getValues("user_ids"));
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
    setValue("user_ids", next, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const removeAssignMember = (
    memberId: string,
    e: { stopPropagation: () => void },
  ) => {
    e.stopPropagation();
    const current = toAssigneeRowList(getValues("user_ids"));
    setValue(
      "user_ids",
      current.filter((a) => a.id !== String(memberId)),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const clearAllAssignees = () => {
    setValue("user_ids", [], {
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

  /**
   * Form identity: in edit mode, `editingVisitId` must win over `visit?.id` or a stale `visit` from
   * the previous open makes the form keep the first visit until the second payload arrives.
   */
  const visitFormSyncKey =
    String(
      (isEditingVisit && editingVisitId
        ? String(editingVisitId)
        : visit?.id != null && String(visit.id).trim() !== ""
          ? String(visit.id)
          : editingVisitId) ?? "",
    ).trim() || "";

  const lastServerVisitHydratedIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isOpen) {
      lastVisitFormSyncKeyRef.current = null;
      lastServerVisitHydratedIdRef.current = null;
      setAssignSearchText("");
      setTeamDropdownOpen(false);
      instructionsDraftRef.current = "";
      resetRef.current(createEmptyVisit());
      return;
    }
    if (lastVisitFormSyncKeyRef.current === visitFormSyncKey) {
      return;
    }

    setAssignSearchText("");
    setTeamDropdownOpen(false);
    if (visitFormSyncKey === "") {
      /* Parent `key` remounts this screen with fresh RHF; only align ref — do not `reset` here. */
      lastVisitFormSyncKeyRef.current = visitFormSyncKey;
      return;
    } else if (isEditingVisit) {
      const v = visitRef.current;
      const needClear =
        v == null ||
        String(v.id).trim() === "" ||
        String(v.id) !== String(visitFormSyncKey);
      if (needClear) {
        resetRef.current(createEmptyVisit());
        lastServerVisitHydratedIdRef.current = null;
        instructionsDraftRef.current = "";
      }
    }
    lastVisitFormSyncKeyRef.current = visitFormSyncKey;
  }, [isOpen, visitFormSyncKey, isEditingVisit]);

  /** One-time `reset(visit)` when a server visit row arrives; ignore later parent ref churn (same `id`) so user edits are not cleared. */
  useEffect(() => {
    if (!isOpen) {
      lastServerVisitHydratedIdRef.current = null;
      return;
    }
    if (!isEditingVisit) {
      return;
    }
    const v = visitRef.current;
    if (v == null || v.id == null || String(v.id).trim() === "") return;
    const id = String(v.id);
    if (
      isEditingVisit &&
      editingVisitId != null &&
      String(editingVisitId).trim() !== "" &&
      id !== String(editingVisitId)
    ) {
      return;
    }
    if (lastServerVisitHydratedIdRef.current === id) return;
    lastServerVisitHydratedIdRef.current = id;
    setAssignSearchText("");
    setTeamDropdownOpen(false);
    const instr = String(v.instructions ?? "").trim();
    resetRef.current(
      {
        ...createEmptyVisit(),
        ...v,
        instructions: instr,
      },
      { keepDirtyValues: true },
    );
    instructionsDraftRef.current = instr;
  }, [isOpen, visit, isEditingVisit, editingVisitId]);

  useEffect(() => {
    if (!isOpen) {
      saveCoarsePointerRef.current = false;
      cancelCoarsePointerRef.current = false;
    }
  }, [isOpen]);

  const onInvalid: SubmitErrorHandler<VisitRecord> = useCallback(
    (formErrors) => {
      requestAnimationFrame(() => {
        scrollVisitFormToFirstError(formErrors);
        for (const key of VISIT_FORM_ERROR_SCROLL_ORDER) {
          if (formErrors[key] != null) {
            void setFocus(key, { shouldSelect: false });
            return;
          }
        }
        const k = Object.keys(formErrors)[0] as keyof VisitRecord | undefined;
        if (k) void setFocus(k, { shouldSelect: false });
      });
    },
    [setFocus],
  );

  const submitVisit: SubmitHandler<VisitRecord> = () => {
    const fromDom = readInstructionsFromDom();
    const instructionsText = String(
      fromDom ?? getValues("instructions") ?? instructionsDraftRef.current ?? "",
    ).trim();
    setValue("instructions", instructionsText, {
      shouldValidate: true,
      shouldDirty: true,
    });
    const data = getValues();
    onSubmit({
      ...data,
      title: String(data.title ?? "").trim(),
      instructions: instructionsText,
      user_ids: (data.user_ids ?? []).map((member) =>
        typeof member === "number" ? member : Number(member.id),
      ),
    } as VisitRecord);
  };

  const {
    onChange: registerInstructionsOnChange,
    onBlur: registerInstructionsOnBlur,
    name: registerInstructionsName,
    ref: registerInstructionsRef,
  } = register("instructions", { maxLength: 500 });

  if (!isOpen) return null;

  const title =
    visit?.id || isEditingVisit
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
      >
        <div className="space-y-4">
          <FormProvider {...methods}>
            <form
              onSubmit={handleSubmit(submitVisit, onInvalid)}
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
                <div className="flex flex-col gap-1">
                  <label
                    className="text-sm font-medium text-[#374151]"
                    htmlFor="visit-instructions-field"
                  >
                    {formatMessage({ id: "jobs.visits.instructions" })}
                  </label>
                  {/*
                    Controlled Controller + RHF re-sync was clearing the textarea when other
                    fields changed. Uncontrolled register + per-open key keeps the DOM as source of
                    display until submit reads getValues.
                  */}
                  <textarea
                    key={`visit-instructions-${formInstanceKey}`}
                    id="visit-instructions-field"
                    name={registerInstructionsName}
                    onBlur={registerInstructionsOnBlur}
                    onChange={(e) => {
                      instructionsDraftRef.current = e.target.value;
                      registerInstructionsOnChange(e);
                    }}
                    ref={(el) => {
                      registerInstructionsRef(el);
                      instructionsTextareaRef.current = el;
                    }}
                    maxLength={500}
                    rows={4}
                    className={`w-full h-[80px] px-3 py-2 text-sm border rounded-lg outline-none resize-none text-label placeholder:text-[#9CA3AF] transition-colors ${errors.instructions ? "border-red-400 focus:border-red-500" : "border-[#D1D5DB] focus:border-[#6B7280]"}`}
                  />
                </div>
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
                  dropdownPlacement="portal"
                  className="relative"
                  label={formatMessage({ id: "jobs.visits.assignTo" })}
                  onLabelClick={(e) => {
                    e.preventDefault();
                    closeAssignDropdownIfOpen();
                  }}
                  error={!!errors.user_ids}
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
                    name="user_ids"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </MultiSelectChipCombobox>
              </div>

              {watchedAssignTo && watchedAssignTo.length > 0 ? (
                <>
                  <Controller
                    name="reminder"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionSelect
                        id="team-reminder"
                        label={formatMessage({ id: "addRequest.teamReminder" })}
                        placeholder={formatMessage({
                          id: "addRequest.teamReminder.none",
                        })}
                        value={field.value ?? 0}
                        change={(e: { value?: string | number }) => {
                          const raw = (e as { value?: string | number })?.value;
                          if (raw === "" || raw === undefined) {
                            field.onChange(null);
                            return;
                          }
                          const n = typeof raw === "number" ? raw : Number(raw);
                          field.onChange(Number.isFinite(n) ? n : null);
                        }}
                        dataSource={TEAM_REMINDER_OPTIONS.map((opt) => ({
                          value: opt.value,
                          text: formatMessage({ id: opt.textKey }),
                        }))}
                        fields={{ value: "value", text: "text" }}
                        error={!!errors.reminder}
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="reminder"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </>
              ) : null}

              <div className="border-t border-[#E5E7EB]" />

              <div className="space-y-3">
                <h3 className="add-visit-section-title text-lg font-medium leading-7 tracking-normal text-[#111827]">
                  {formatMessage({ id: "jobs.visits.scheduleSection" })}
                </h3>

                <label className="flex items-center gap-2 text-sm text-[#374151]">
                  <SyncfusionCheckbox
                    id="schedule-later"
                    disabled={false}
                    checked={is_schedule_later ?? false}
                    change={(checked: boolean) => {
                      setValue("is_schedule_later", checked ?? false, {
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
                        setValue("is_any_time", true);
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
                        disabled={!!is_schedule_later}
                        rules={{
                          validate: (value, allValues) => {
                            if (allValues.is_schedule_later === true)
                              return true;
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
                            disabled={!!is_schedule_later}
                            value={field.value}
                            change={(value: string) => {
                              field.onChange(value ?? "");
                              if (
                                new Date(watch("end_date")).getTime() <
                                new Date(value).getTime()
                              ) {
                                setValue("end_date", value ?? "");
                              }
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
                        disabled={!!is_schedule_later}
                        rules={{
                          validate: (value, allValues) => {
                            if (allValues.is_schedule_later === true)
                              return true;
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
                            disabled={!!is_schedule_later}
                            value={field.value}
                            change={(value: string) => {
                              field.onChange(value ?? "");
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
                    name="is_any_time"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionCheckbox
                        id="is_any_time"
                        disabled={!!is_schedule_later}
                        checked={field.value}
                        change={(checked: boolean) => {
                          field.onChange(checked);
                          clearErrors(["start_time", "end_time"]);
                          if (!checked) {
                            setValue("start_time", "09:00");
                            setValue("end_time", "10:00");
                          } else {
                            setValue("start_time", "");
                            setValue("end_time", "");
                          }
                        }}
                        label={formatMessage({
                          id: "jobs.visits.anytimeLabel",
                          defaultMessage: "is_any_time",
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
                        rules={{
                          validate: (value, allValues) => {
                            if (
                              allValues.is_schedule_later === true ||
                              allValues.is_any_time === true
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
                            id="start-time"
                            placeholder={formatMessage({
                              id: "jobs.visits.startTime",
                              defaultMessage: "Start time",
                            })}
                            error={!!errors.start_time}
                            disabled={
                              is_any_time === true || is_schedule_later === true
                            }
                            value={field.value}
                            change={(value: string) => {
                              field.onChange(value ?? "");
                              clearErrors(["start_time"]);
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
                        rules={{
                          validate: (value) => {
                            if (
                              is_any_time === true ||
                              is_schedule_later === true
                            )
                              return true;
                            const v = value == null ? "" : String(value).trim();
                            if (v === "") {
                              return formatMessage({
                                id: "addRequest.validation.scheduleEndTimeRequired",
                              });
                            }
                            const all = getValues();
                            const startT =
                              all.start_time == null
                                ? ""
                                : String(all.start_time).trim();
                            const startM = parseTimeToMinutes(startT);
                            const endM = parseTimeToMinutes(v);
                            if (
                              startT &&
                              startM != null &&
                              endM != null &&
                              endM <= startM
                            ) {
                              return formatMessage({
                                id: "addRequest.validation.endTimeMustBeAfterStartTime",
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
                              is_any_time === true || is_schedule_later === true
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
                            disabled={getValues("is_schedule_later")}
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
              <div className="flex w-full shrink-0 flex-wrap items-center justify-end gap-3 border-t border-[#E5E7EB] pt-4">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
                    if (isSubmitting || !e.isPrimary) return;
                    if (e.pointerType === "touch" || e.pointerType === "pen") {
                      cancelCoarsePointerRef.current = true;
                      onClose();
                      return;
                    }
                    cancelCoarsePointerRef.current = false;
                  }}
                  onClick={() => {
                    if (isSubmitting) return;
                    if (cancelCoarsePointerRef.current) {
                      cancelCoarsePointerRef.current = false;
                      return;
                    }
                    onClose();
                  }}
                  className="touch-manipulation inline-flex h-[34px] min-w-[72px] items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white"
                >
                  {formatMessage({ id: "settings.cancel" })}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
                    if (isSubmitting || !e.isPrimary) return;
                    if (e.pointerType === "touch" || e.pointerType === "pen") {
                      saveCoarsePointerRef.current = true;
                      void handleSubmit(submitVisit, onInvalid)();
                      return;
                    }
                    saveCoarsePointerRef.current = false;
                  }}
                  onClick={() => {
                    if (isSubmitting) return;
                    if (saveCoarsePointerRef.current) {
                      saveCoarsePointerRef.current = false;
                      return;
                    }
                    void handleSubmit(submitVisit, onInvalid)();
                  }}
                  className="touch-manipulation inline-flex h-[34px] min-w-[72px] items-center justify-center rounded-lg border border-black bg-black px-3.5 text-sm font-medium text-white hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-black"
                >
                  {isSubmitting
                    ? formatMessage({ id: "loading" })
                    : formatMessage({ id: "settings.save" })}
                </button>
              </div>
            </form>
          </FormProvider>
        </div>
      </Modal>
    </>
  );
}
