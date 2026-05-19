import { useIntl } from "react-intl";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  FieldErrorMessage,
  FormLabel,
  Modal,
  SyncfusionButton,
  SyncfusionInput,
  SyncfusionSelect,
} from "@jadwalh-field/ui";
import type { SelectOption } from "@jadwalh-field/ui";
import {
  ASSIGN_COLOR_DEFAULT,
  ASSIGN_COLOR_MODAL_COLUMNS,
  type ColorApplyMode,
  type ColorRule,
  type ColorRuleFormValues,
} from "./types";
import { IoCheckmark } from "react-icons/io5";

export interface TeamMemberOption {
  id: string;
  name: string;
}

export interface AssignColorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  teamMembers: TeamMemberOption[];
  editingRule: ColorRule | null;
  onSave: (rule: ColorRuleFormValues) => void | Promise<void>;
  /** Opens parent delete confirmation without closing this modal; parent closes this modal after a successful delete when applicable. */
  onRequestDelete?: () => void;
  isSubmitting?: boolean;
}

const ROWS = ASSIGN_COLOR_MODAL_COLUMNS[0]?.length ?? 6;
const COLS = ASSIGN_COLOR_MODAL_COLUMNS.length;

/** Canonical `#rrggbb` for grid + persisted rules (`rgb()`, `#rgb`, `#rrggbbaa`, etc.). */
function normalizePickerColor(value: string): string {
  const v = value.trim().toLowerCase();
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(v);
  if (rgb) {
    const clamp = (n: number) =>
      Math.max(0, Math.min(255, Math.round(Number(n))));
    const r = clamp(Number(rgb[1]));
    const g = clamp(Number(rgb[2]));
    const b = clamp(Number(rgb[3]));
    const h = (n: number) => n.toString(16).padStart(2, "0");
    return `#${h(r)}${h(g)}${h(b)}`;
  }
  if (!v.startsWith("#")) return v;
  let h = v.slice(1);
  if (/^[0-9a-f]{8}$/.test(h)) h = h.slice(0, 6);
  if (/^[0-9a-f]{3}$/.test(h))
    h = h
      .split("")
      .map((ch) => ch + ch)
      .join("");
  if (/^[0-9a-f]{6}$/.test(h)) return `#${h}`;
  return v;
}

function colorsMatch(a: string, b: string): boolean {
  return normalizePickerColor(a) === normalizePickerColor(b);
}

function ruleToDraft(rule: ColorRule | null): {
  color: string;
  applyMode: ColorApplyMode;
  userId: string;
  titleContains: string;
} {
  if (!rule) {
    return {
      color: ASSIGN_COLOR_DEFAULT,
      applyMode: "assignedTo",
      userId: "",
      titleContains: "",
    };
  }
  return {
    color: rule.color,
    applyMode:
      rule.apply_type === "title_contains" ? "titleContains" : "assignedTo",
    userId: rule.apply_type === "assigned_to" ? rule.apply_value : "",
    titleContains:
      rule.apply_type === "title_contains" ? rule.apply_value : "",
  };
}

export function AssignColorsModal({
  isOpen,
  onClose,
  teamMembers,
  editingRule,
  onSave,
  onRequestDelete,
  isSubmitting = false,
}: AssignColorsModalProps) {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";

  const [color, setColor] = useState<string>(ASSIGN_COLOR_DEFAULT);
  const [applyMode, setApplyMode] = useState<ColorApplyMode>("assignedTo");
  const [userId, setUserId] = useState("");
  const [titleContains, setTitleContains] = useState("");
  const [userError, setUserError] = useState(false);
  const [titleError, setTitleError] = useState(false);

  /** Locked when the dialog opens so the header does not flip to "add" if `editingRule` clears before `isOpen` during close. */
  const [headerIsEditMode, setHeaderIsEditMode] = useState(false);
  const wasOpenRef = useRef(false);

  useLayoutEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setHeaderIsEditMode(Boolean(editingRule));
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, editingRule]);

  useEffect(() => {
    if (!isOpen) {
      const empty = ruleToDraft(null);
      setColor(normalizePickerColor(empty.color));
      setApplyMode(empty.applyMode);
      setUserId(empty.userId);
      setTitleContains(empty.titleContains);
      setUserError(false);
      setTitleError(false);
      return;
    }
    const d = ruleToDraft(editingRule);
    setColor(normalizePickerColor(d.color));
    setApplyMode(d.applyMode);
    setUserId(d.userId);
    setTitleContains(d.titleContains);
    setUserError(false);
    setTitleError(false);
  }, [isOpen, editingRule]);

  const userOptions: SelectOption[] = useMemo(
    () =>
      teamMembers.map((u) => ({
        value: u.id,
        text: u.name?.trim() || u.id,
      })),
    [teamMembers],
  );

  const applyConditionOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "assignedTo",
        text: intl.formatMessage({ id: "settings.calendar.whenAssignedTo" }),
      },
      {
        value: "titleContains",
        text: intl.formatMessage({
          id: "settings.calendar.whenTitleContains",
        }),
      },
    ],
    [intl],
  );

  const handleSave = useCallback(async () => {
    if (isSubmitting) return;
    setUserError(false);
    setTitleError(false);
    if (applyMode === "assignedTo") {
      if (!userId.trim()) {
        setUserError(true);
        return;
      }
    } else {
      const t = titleContains.trim();
      if (t.length < 1 || t.length > 100) {
        setTitleError(true);
        return;
      }
    }

    try {
      await Promise.resolve(
        onSave({
          ...(editingRule ? { id: editingRule.id } : {}),
          color: normalizePickerColor(color),
          applyMode,
          userId: applyMode === "assignedTo" ? userId : "",
          titleContains:
            applyMode === "titleContains"
              ? titleContains.trim().slice(0, 100)
              : "",
        }),
      );
      onClose();
    } catch {
      // Parent persistence failed — keep modal open so the user can retry.
    }
  }, [
    applyMode,
    color,
    editingRule,
    isSubmitting,
    onClose,
    onSave,
    titleContains,
    userId,
  ]);

  const showDelete = headerIsEditMode && Boolean(onRequestDelete);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({
        id: headerIsEditMode
          ? "settings.calendar.editColorRuleTitle"
          : "settings.calendar.assignColorTitle",
      })}
      maxWidth="560px"
      closeButtonLabel={intl.formatMessage({
        id: "settings.calendar.modalClose",
      })}
      footer={
        <div
          className={`flex w-full flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-4 ${
            showDelete ? "justify-between" : "justify-end"
          }`}
        >
          {showDelete ? (
            <SyncfusionButton
              type="button"
              variant="outline"
              className="border-red-200 text-red-600 hover:bg-red-50"
              disabled={isSubmitting}
              onClick={() => onRequestDelete?.()}
            >
              {intl.formatMessage({ id: "settings.calendar.deleteRule" })}
            </SyncfusionButton>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <SyncfusionButton
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
            >
              {intl.formatMessage({ id: "settings.calendar.cancel" })}
            </SyncfusionButton>
            <SyncfusionButton
              type="button"
              variant="primary"
              disabled={isSubmitting}
              onClick={() => void handleSave()}
            >
              {intl.formatMessage({ id: "settings.calendar.save" })}
            </SyncfusionButton>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div>
          <FormLabel className="mb-2 block text-sm font-semibold text-[#111827]">
            {intl.formatMessage({ id: "settings.calendar.chooseColorLabel" })}
          </FormLabel>
          <div className="rounded-xl border border-[#EEF2F6] bg-[#FAFBFC] p-3">
            <div className="flex justify-center">
              <div
                className="inline-grid gap-2 sm:gap-2"
                style={{
                  gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: ROWS }, (_, rowIdx) =>
                  ASSIGN_COLOR_MODAL_COLUMNS.map((column, colIdx) => {
                    const hex = column[rowIdx]!;
                    const selected = colorsMatch(color, hex);
                    return (
                      <button
                        key={`${colIdx}-${rowIdx}`}
                        type="button"
                        title={hex}
                        aria-label={hex}
                        onClick={() => setColor(normalizePickerColor(hex))}
                        className={`cursor-pointer relative box-border size-6 shrink-0 overflow-hidden rounded-[3px] border shadow-sm transition hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#111827] ${
                          selected
                            ? "z-[1] border-[#111827] ring-2 ring-inset ring-[#111827]/35"
                            : "z-0 border-black/10 hover:border-black/25"
                        }`}
                        style={{ backgroundColor: hex }}
                      >
                        {selected ? (
                          <span
                            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center font-light text-[15px] leading-none text-white [-webkit-text-stroke:0.04em_rgba(0,0,0,0.45)] drop-shadow-[0_0_1px_rgba(0,0,0,0.8)]"
                            aria-hidden="true"
                          >
                            <IoCheckmark className="w-4 h-4" />
                          </span>
                        ) : null}
                      </button>
                    );
                  }),
                ).flat()}
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:[&>*]:min-w-0">
            <SyncfusionSelect
              label={intl.formatMessage({
                id: "settings.calendar.applyColorSection",
              })}
              dataSource={applyConditionOptions}
              fields={{ text: "text", value: "value" }}
              value={applyMode}
              change={(e: { value?: string | null }) => {
                const v = String(e?.value ?? "assignedTo") as ColorApplyMode;
                setApplyMode(
                  v === "titleContains" ? "titleContains" : "assignedTo",
                );
                setUserError(false);
                setTitleError(false);
              }}
              enableRtl={isRTL}
              zIndex={2147483001}
              fullScreenMode={true}
              repositionPopupOnOpen
              expandPopupToContentWidth={false}
            />
            {applyMode === "assignedTo" ? (
              <div>
                <SyncfusionSelect
                  placeholder={intl.formatMessage({
                    id: "settings.calendar.selectUserPlaceholder",
                  })}
                  label={intl.formatMessage({
                    id: "settings.calendar.assignToLabel",
                  })}
                  dataSource={userOptions}
                  fields={{ text: "text", value: "value" }}
                  value={userId}
                  change={(e: { value?: string | null }) => {
                    setUserId(String(e?.value ?? ""));
                    setUserError(false);
                  }}
                  enableRtl={isRTL}
                  error={userError}
                  zIndex={2147483001}
                  fullScreenMode={true}
                  repositionPopupOnOpen
                  expandPopupToContentWidth={false}
                />
                {userError ? (
                  <FieldErrorMessage
                    className="mt-1"
                    message={intl.formatMessage({
                      id: "settings.calendar.validation.selectUser",
                    })}
                  />
                ) : null}
              </div>
            ) : (
              <div>
                <SyncfusionInput
                  type="text"
                  label={intl.formatMessage({
                    id: "settings.calendar.titleContainsFieldLabel",
                  })}
                  value={titleContains}
                  change={(e: { value?: string }) => {
                    setTitleContains(String(e?.value ?? ""));
                    setTitleError(false);
                  }}
                  maxLength={100}
                  fullWidth
                  error={titleError}
                  placeholder={intl.formatMessage({
                    id: "settings.calendar.titleContainsPlaceholder",
                  })}
                />
                {titleError ? (
                  <FieldErrorMessage
                    className="mt-1"
                    message={intl.formatMessage({
                      id: "settings.calendar.validation.fillText",
                    })}
                  />
                ) : null}
              </div>
            )}
          </div>
        </div>

        <p className="rounded-lg border border-[#EDE6D8] bg-[#FAF8F2] px-4 py-3 text-sm leading-relaxed text-[#5C4A32]">
          {intl.formatMessage({ id: "settings.calendar.lastColorWinsHint" })}
        </p>
      </div>
    </Modal>
  );
}

