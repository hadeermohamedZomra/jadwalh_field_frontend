import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { useIntl } from "react-intl";
import {
  FieldErrorMessage,
  FormLabel,
  SyncfusionButton,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { InsertVariableDropdown } from "./InsertVariableDropdown";
import type { EmailTemplateVariableGroup } from "../emailTemplateVariables";

type FocusedField = "subject" | "body";

export interface TemplateEditorHandle {
  insertAtCaret: (placeholder: string) => void;
}

export interface TemplateEditorProps {
  subject: string;
  body: string;
  activeLang: "en" | "ar";
  variableGroups: EmailTemplateVariableGroup[];
  onSubjectChange: (value: string) => void;
  onBodyChange: (value: string) => void;
  onReset: () => void;
  showValidation?: boolean;
  disabled?: boolean;
}

interface SelectionRange {
  start: number;
  end: number;
}

function insertTextAtSelection(
  value: string,
  text: string,
  start: number,
  end: number,
): { newValue: string; newCaret: number } {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const newValue = before + text + after;
  return { newValue, newCaret: start + text.length };
}

function setCaretWithoutScroll(
  element: HTMLInputElement | HTMLTextAreaElement,
  start: number,
  end: number = start,
  scrollTop?: number,
) {
  if (document.activeElement !== element) {
    element.focus({ preventScroll: true });
  }
  element.setSelectionRange(start, end);
  if (scrollTop !== undefined) {
    element.scrollTop = scrollTop;
  }
}

function readSelection(
  element: HTMLInputElement | HTMLTextAreaElement | null,
): SelectionRange {
  if (!element) return { start: 0, end: 0 };
  return {
    start: element.selectionStart ?? 0,
    end: element.selectionEnd ?? 0,
  };
}

function useFieldUndoRedo(
  value: string,
  onChange: (value: string) => void,
  resetKey: string,
) {
  const undoRef = useRef<string[]>([]);
  const redoRef = useRef<string[]>([]);
  const isApplyingHistoryRef = useRef(false);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    undoRef.current = [];
    redoRef.current = [];
  }, [resetKey]);

  const commit = useCallback(
    (nextValue: string) => {
      if (isApplyingHistoryRef.current) {
        onChange(nextValue);
        return;
      }
      if (nextValue !== valueRef.current) {
        undoRef.current.push(valueRef.current);
        redoRef.current = [];
      }
      onChange(nextValue);
    },
    [onChange],
  );

  const finishHistoryApply = useCallback(() => {
    queueMicrotask(() => {
      isApplyingHistoryRef.current = false;
    });
  }, []);

  const undo = useCallback(() => {
    const previous = undoRef.current.pop();
    if (previous === undefined) return false;
    redoRef.current.push(valueRef.current);
    isApplyingHistoryRef.current = true;
    onChange(previous);
    finishHistoryApply();
    return true;
  }, [finishHistoryApply, onChange]);

  const redo = useCallback(() => {
    const next = redoRef.current.pop();
    if (next === undefined) return false;
    undoRef.current.push(valueRef.current);
    isApplyingHistoryRef.current = true;
    onChange(next);
    finishHistoryApply();
    return true;
  }, [finishHistoryApply, onChange]);

  const clearHistory = useCallback(() => {
    undoRef.current = [];
    redoRef.current = [];
  }, []);

  return { commit, undo, redo, clearHistory };
}

export const TemplateEditor = forwardRef<
  TemplateEditorHandle,
  TemplateEditorProps
>(function TemplateEditor(
  {
    subject,
    body,
    activeLang,
    variableGroups,
    onSubjectChange,
    onBodyChange,
    onReset,
    showValidation = false,
    disabled = false,
  },
  ref,
) {
  const intl = useIntl();
  const subjectContainerRef = useRef<HTMLDivElement>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const lastFocusedFieldRef = useRef<FocusedField>("body");
  const subjectSelectionRef = useRef<SelectionRange>({
    start: subject.length,
    end: subject.length,
  });
  const bodySelectionRef = useRef<SelectionRange>({
    start: body.length,
    end: body.length,
  });
  const pendingCaretRef = useRef<{
    field: FocusedField;
    start: number;
    end: number;
    /** Only restore scrollTop after insert/undo — not on every keystroke. */
    scrollTop?: number;
  } | null>(null);
  /** Ignore DOM selection updates while a controlled-value re-render may jump the caret. */
  const ignoreSelectionCaptureRef = useRef(false);
  const bodyScrollTopRef = useRef(0);
  /** Snapshot of the modal body scroll before focus, to undo Safari's jump. */
  const modalScrollLockRef = useRef<number | null>(null);

  const subjectHistory = useFieldUndoRedo(
    subject,
    onSubjectChange,
    activeLang,
  );
  const bodyHistory = useFieldUndoRedo(body, onBodyChange, activeLang);

  const getSubjectInput = useCallback(
    () => subjectContainerRef.current?.querySelector("input") ?? null,
    [],
  );

  const getBodyTextarea = useCallback(
    () => bodyTextareaRef.current,
    [],
  );

  const getModalScrollBody = useCallback((): HTMLElement | null => {
    const root =
      bodyTextareaRef.current ?? subjectContainerRef.current ?? null;
    return root?.closest(".modal-scroll-body") ?? null;
  }, []);

  const lockModalScroll = useCallback(() => {
    const scrollBody = getModalScrollBody();
    if (scrollBody) {
      modalScrollLockRef.current = scrollBody.scrollTop;
    }
  }, [getModalScrollBody]);

  const restoreModalScroll = useCallback(() => {
    const saved = modalScrollLockRef.current;
    if (saved == null) return;
    const scrollBody = getModalScrollBody();
    if (scrollBody && Math.abs(scrollBody.scrollTop - saved) > 1) {
      scrollBody.scrollTop = saved;
    }
  }, [getModalScrollBody]);

  /** Undo Safari/iOS focus scroll-into-view without blocking caret placement. */
  const holdModalScrollOnFocus = useCallback(() => {
    // Prefer the scrollTop captured on pointerdown (before Safari jumps).
    // Only snapshot now if focus arrived without a prior pointerdown (e.g. Tab).
    if (modalScrollLockRef.current == null) {
      lockModalScroll();
    }
    restoreModalScroll();
    requestAnimationFrame(() => {
      restoreModalScroll();
      requestAnimationFrame(restoreModalScroll);
    });
    window.setTimeout(restoreModalScroll, 50);
    window.setTimeout(restoreModalScroll, 120);
    window.setTimeout(() => {
      restoreModalScroll();
      modalScrollLockRef.current = null;
    }, 280);
  }, [lockModalScroll, restoreModalScroll]);

  const captureSubjectSelection = useCallback(() => {
    if (ignoreSelectionCaptureRef.current) return;
    const input = getSubjectInput();
    if (!input || document.activeElement !== input) return;
    subjectSelectionRef.current = readSelection(input);
    lastFocusedFieldRef.current = "subject";
  }, [getSubjectInput]);

  const persistSubjectSelection = useCallback(() => {
    const input = getSubjectInput();
    if (!input) return;
    subjectSelectionRef.current = readSelection(input);
    lastFocusedFieldRef.current = "subject";
  }, [getSubjectInput]);

  const captureBodySelection = useCallback(() => {
    if (ignoreSelectionCaptureRef.current) return;
    const textarea = getBodyTextarea();
    // Only trust live selection while the textarea is focused. Controlled
    // re-renders (and some blur paths) briefly report caret-at-end and would
    // otherwise overwrite the last real insert position.
    if (!textarea || document.activeElement !== textarea) return;
    bodyScrollTopRef.current = textarea.scrollTop;
    bodySelectionRef.current = readSelection(textarea);
    lastFocusedFieldRef.current = "body";
  }, [getBodyTextarea]);

  const persistBodySelection = useCallback(() => {
    const textarea = getBodyTextarea();
    if (!textarea) return;
    bodyScrollTopRef.current = textarea.scrollTop;
    // At blur time the browser still exposes the pre-blur caret.
    bodySelectionRef.current = readSelection(textarea);
    lastFocusedFieldRef.current = "body";
  }, [getBodyTextarea]);

  const insertAtCaret = useCallback(
    (placeholder: string) => {
      const field = lastFocusedFieldRef.current;
      const selection =
        field === "subject"
          ? subjectSelectionRef.current
          : bodySelectionRef.current;
      const currentValue = field === "subject" ? subject : body;
      const { newValue, newCaret } = insertTextAtSelection(
        currentValue,
        placeholder,
        selection.start,
        selection.end,
      );

      // Lock selection captures until we restore the caret after React commits
      // the new controlled value (which otherwise jumps selection to the end).
      ignoreSelectionCaptureRef.current = true;
      const textarea = field === "body" ? getBodyTextarea() : null;
      if (textarea) {
        bodyScrollTopRef.current = textarea.scrollTop;
      }
      pendingCaretRef.current = {
        field,
        start: newCaret,
        end: newCaret,
        scrollTop: field === "body" ? bodyScrollTopRef.current : undefined,
      };

      if (field === "subject") {
        subjectSelectionRef.current = { start: newCaret, end: newCaret };
        subjectHistory.commit(newValue);
      } else {
        bodySelectionRef.current = { start: newCaret, end: newCaret };
        bodyHistory.commit(newValue);
      }
    },
    [body, bodyHistory, getBodyTextarea, subject, subjectHistory],
  );

  const handleUndoRedo = useCallback(
    (event: KeyboardEvent | React.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;

      const field = lastFocusedFieldRef.current;
      const history = field === "subject" ? subjectHistory : bodyHistory;
      const isRedo =
        (event.key === "z" && event.shiftKey) ||
        (event.key === "y" && !event.shiftKey);
      const isUndo = event.key === "z" && !event.shiftKey;

      if (!isUndo && !isRedo) return;

      event.preventDefault();
      const textarea = getBodyTextarea();
      if (field === "body" && textarea) {
        bodyScrollTopRef.current = textarea.scrollTop;
        pendingCaretRef.current = {
          field: "body",
          start: textarea.selectionStart ?? 0,
          end: textarea.selectionEnd ?? 0,
          scrollTop: bodyScrollTopRef.current,
        };
      }
      const applied = isUndo ? history.undo() : history.redo();
      if (!applied) {
        pendingCaretRef.current = null;
      }
    },
    [bodyHistory, getBodyTextarea, subjectHistory],
  );

  const handleReset = useCallback(() => {
    subjectHistory.clearHistory();
    bodyHistory.clearHistory();
    onReset();
  }, [bodyHistory, onReset, subjectHistory]);

  useImperativeHandle(ref, () => ({ insertAtCaret }), [insertAtCaret]);

  useLayoutEffect(() => {
    const pending = pendingCaretRef.current;
    pendingCaretRef.current = null;

    if (!pending) return;

    const element =
      pending.field === "subject" ? getSubjectInput() : getBodyTextarea();
    if (!element) {
      queueMicrotask(() => {
        ignoreSelectionCaptureRef.current = false;
      });
      return;
    }

    const max = element.value.length;
    const start = Math.min(pending.start, max);
    const end = Math.min(pending.end, max);
    setCaretWithoutScroll(element, start, end, pending.scrollTop);

    if (pending.field === "subject") {
      subjectSelectionRef.current = { start, end };
    } else {
      bodySelectionRef.current = { start, end };
      if (pending.scrollTop !== undefined) {
        bodyScrollTopRef.current = pending.scrollTop;
      }
    }

    // Allow selection capture again on the next tick, after any synthetic
    // select/focus events from setSelectionRange have settled.
    queueMicrotask(() => {
      ignoreSelectionCaptureRef.current = false;
    });
  }, [subject, body, getSubjectInput, getBodyTextarea]);

  const subjectError =
    showValidation && subject.trim() === ""
      ? intl.formatMessage({
          id: "settings.emailsTextMessages.fieldRequired",
        })
      : null;
  const bodyError =
    showValidation && body.trim() === ""
      ? intl.formatMessage({
          id: "settings.emailsTextMessages.fieldRequired",
        })
      : null;
  const isArabic = activeLang === "ar";
  const textDir = isArabic ? "rtl" : "ltr";
  const textAlignClass = isArabic ? "text-right" : "text-left";
  const labelClassName = isArabic
    ? "email-template-field-label block w-full text-right"
    : undefined;
  const errorClassName = isArabic
    ? "mt-1 text-right [&>li]:flex-row-reverse [&>li]:justify-end"
    : "mt-1";

  return (
    <div
      dir={textDir}
      className="flex min-h-0 flex-1 flex-col gap-4"
    >
      <div
        ref={subjectContainerRef}
        onPointerDown={lockModalScroll}
        onMouseUp={captureSubjectSelection}
        onKeyUp={captureSubjectSelection}
        onBlur={persistSubjectSelection}
      >
        <SyncfusionInput
          id={`email-template-subject-${activeLang}`}
          label={intl.formatMessage({
            id: "settings.emailsTextMessages.subject",
          })}
          labelClassName={
            isArabic
              ? "email-template-field-label block w-full text-right"
              : undefined
          }
          value={subject}
          disabled={disabled}
          error={Boolean(subjectError)}
          enableRtl={isArabic}
          className={isArabic ? "email-template-ar-input" : undefined}
          htmlAttributes={{
            dir: textDir,
            ...(isArabic ? { style: "text-align: right" } : {}),
          }}
          input={(args: { value?: string }) =>
            subjectHistory.commit(String(args.value ?? ""))
          }
          focus={() => {
            holdModalScrollOnFocus();
            captureSubjectSelection();
          }}
          keydown={(args: { event?: KeyboardEvent }) => {
            if (args.event) handleUndoRedo(args.event);
          }}
        />
        {subjectError ? (
          <FieldErrorMessage message={subjectError} className={errorClassName} />
        ) : null}
      </div>

      <div className="flex min-h-[220px] flex-1 flex-col gap-1">
        <FormLabel
          htmlFor={`email-template-body-${activeLang}`}
          className={labelClassName}
        >
          {intl.formatMessage({
            id: "settings.emailsTextMessages.message",
          })}
        </FormLabel>
        <textarea
          ref={bodyTextareaRef}
          id={`email-template-body-${activeLang}`}
          value={body}
          disabled={disabled}
          rows={10}
          dir={textDir}
          onPointerDown={lockModalScroll}
          onChange={(event) => {
            const el = event.target;
            bodyScrollTopRef.current = el.scrollTop;
            bodySelectionRef.current = {
              start: el.selectionStart ?? el.value.length,
              end: el.selectionEnd ?? el.value.length,
            };
            lastFocusedFieldRef.current = "body";
            bodyHistory.commit(el.value);
          }}
          onFocus={(event) => {
            // Don't capture selection on focus alone — iOS often reports the
            // previous caret before the tap position is applied. Let click/
            // select/keyup record the real position instead.
            lastFocusedFieldRef.current = "body";
            bodyScrollTopRef.current = event.currentTarget.scrollTop;
            holdModalScrollOnFocus();
          }}
          onClick={captureBodySelection}
          onKeyUp={captureBodySelection}
          onSelect={captureBodySelection}
          onBlur={persistBodySelection}
          onScroll={(event) => {
            bodyScrollTopRef.current = event.currentTarget.scrollTop;
          }}
          onKeyDown={handleUndoRedo}
          style={
            isArabic
              ? {
                  direction: "rtl",
                  textAlign: "right",
                  unicodeBidi: "plaintext",
                }
              : {
                  direction: "ltr",
                  textAlign: "left",
                  unicodeBidi: "plaintext",
                }
          }
          className={`email-template-message-textarea min-h-[220px] w-full flex-1 resize-y rounded-lg border bg-[#F9FAFB] px-3 py-3 text-sm leading-relaxed text-[#111827] outline-none focus:border-[#060606] focus:ring-0 ${textAlignClass} ${
            bodyError ? "border-red-500" : "border-[#D1D5DB]"
          }`}
        />
        {bodyError ? (
          <FieldErrorMessage message={bodyError} className={errorClassName} />
        ) : null}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
        <SyncfusionButton
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={handleReset}
          className="email-template-reset-btn"
        >
          {intl.formatMessage({ id: "settings.emailsTextMessages.reset" })}
        </SyncfusionButton>
        <InsertVariableDropdown
          activeLang={activeLang}
          groups={variableGroups}
          onSelect={insertAtCaret}
          disabled={disabled}
        />
      </div>

      <style>{`
        .email-template-ar-input.syncfusion-input-wrapper .e-input-group,
        .email-template-ar-input.syncfusion-input-wrapper .e-textbox,
        .email-template-ar-input.syncfusion-input-wrapper .e-input-group .e-input,
        .email-template-ar-input.syncfusion-input-wrapper .e-input-group input,
        .email-template-ar-input.syncfusion-input-wrapper .e-input-group .e-input-in-wrap {
          direction: rtl !important;
          text-align: right !important;
        }
        .email-template-ar-input.syncfusion-input-wrapper input {
          direction: rtl !important;
          text-align: right !important;
        }
        .email-template-reset-btn .e-btn {
          color: #DC2626;
          border-color: #D1D5DB;
        }
        .email-template-reset-btn .e-btn:hover:not(:disabled) {
          background: #FEF2F2;
        }
      `}</style>
    </div>
  );
});
