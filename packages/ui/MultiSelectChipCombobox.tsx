import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
  type SyntheticEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { createPortal } from "react-dom";
import { HiXMark } from "react-icons/hi2";

export interface MultiSelectChipComboboxChip {
  id: string;
  label: string;
}

export interface MultiSelectChipComboboxProps {
  /** `id` on the combobox trigger (use with label `htmlFor`). */
  comboboxId: string;
  /** `id` on the listbox panel for `aria-controls`. */
  listboxId: string;
  label: ReactNode;
  /** Optional label styling; defaults to secondary label styles used in forms. */
  labelClassName?: string;
  onLabelClick?: (e: ReactMouseEvent<HTMLLabelElement>) => void;
  error?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chips: MultiSelectChipComboboxChip[];
  onRemoveChip: (id: string, event: ReactMouseEvent | SyntheticEvent) => void;
  removeChipAriaLabel: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  placeholder: string;
  /**
   * Static dropdown panel (same `searchValue` as the input). Prefer `renderDropdown` in heavy hosts
   * (e.g. Syncfusion modal + portal) so the list filters on the same in-component string as the input.
   */
  dropdown?: ReactNode;
  /** Build the open panel from the live filter text (updated synchronously with the input). */
  renderDropdown?: (filterQuery: string) => ReactNode;
  children?: ReactNode;
  className?: string;
  /** When true, the filter input is read-only (e.g. view-only forms). */
  searchInputReadOnly?: boolean;
  /**
   * `portal` (default): list is fixed under `document.body` (avoids clipping in overflow containers).
   * `inline`: list is absolutely positioned under the anchor (same React tree; use inside Syncfusion/RTL modals where portal children can lag).
   */
  dropdownPlacement?: "portal" | "inline";
}

const defaultLabelClass =
  "block text-sm font-medium text-[#374151] cursor-pointer select-none";

const comboboxClassBase =
  "flex min-h-[38px] min-w-0 flex-wrap items-center gap-2 rounded border bg-[#F3F4F6] px-3 py-0 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus-within:ring-0";

const PORTAL_Z = 2147483000;

function isScrollableElement(element: HTMLElement) {
  const style = getComputedStyle(element);
  return /(auto|scroll|overlay)/.test(
    `${style.overflow}${style.overflowY}${style.overflowX}`,
  );
}

/** Walk up from the anchor so we can listen to every scrollable parent (scroll does not bubble to `window`). */
function getScrollableAncestors(element: HTMLElement | null): HTMLElement[] {
  const ancestors: HTMLElement[] = [];
  let current = element?.parentElement ?? null;
  while (current) {
    if (isScrollableElement(current)) {
      ancestors.push(current);
    }
    current = current.parentElement;
  }
  return ancestors;
}

/** After opening, ignore outside mousedown / focus churn so modal focus traps do not close the list immediately. */
const OPEN_OUTSIDE_GUARD_MS = 200;

const inlineDropdownClass =
  "absolute left-0 right-0 top-full z-[1001] mt-1 max-h-[min(40vh,280px)] min-w-0 overflow-y-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg";

/**
 * Accessible multi-select pattern: chip list + filter input + optional dropdown.
 * Default: dropdown portaled under `body` with `position: fixed`.
 * Use `dropdownPlacement="inline"` in heavy modals (e.g. Syncfusion RTL) so the list updates with the filter.
 */
export function MultiSelectChipCombobox({
  comboboxId,
  listboxId,
  label,
  labelClassName = defaultLabelClass,
  onLabelClick,
  error = false,
  open,
  onOpenChange,
  chips,
  onRemoveChip,
  removeChipAriaLabel,
  searchValue,
  onSearchChange,
  placeholder,
  dropdown,
  renderDropdown,
  children,
  className = "",
  searchInputReadOnly = false,
  dropdownPlacement = "portal",
}: MultiSelectChipComboboxProps) {
  const usePortal = dropdownPlacement === "portal";
  const usesLiveFilter = typeof renderDropdown === "function";

  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const onSearchChangeRef = useRef(onSearchChange);
  onSearchChangeRef.current = onSearchChange;
  const onRemoveChipRef = useRef(onRemoveChip);
  onRemoveChipRef.current = onRemoveChip;
  /** Dedupe when native `input`, React `onChange`, and React `onInput` all fire for one keystroke. */
  const lastPumpedSearchRef = useRef<string | null>(null);
  const suppressOutsideCloseUntilRef = useRef(0);
  const blurCloseRaf1Ref = useRef<number | null>(null);
  const blurCloseRaf2Ref = useRef<number | null>(null);

  const [draftSearch, setDraftSearch] = useState(searchValue);

  const pumpSearchFromInput = useCallback(
    (v: string) => {
      if (lastPumpedSearchRef.current === v) return;
      lastPumpedSearchRef.current = v;
      if (usesLiveFilter) setDraftSearch(v);
      onSearchChangeRef.current(v);
    },
    [usesLiveFilter],
  );

  /**
   * With `renderDropdown`, the list uses `draftSearch` (updated via `pumpSearchFromInput`).
   * Do not mirror every `searchValue` from the parent (Syncfusion can lag one frame).
   * Only reset when the parent clears the query.
   */
  useLayoutEffect(() => {
    if (usesLiveFilter) {
      if (searchValue === "") {
        lastPumpedSearchRef.current = "";
        setDraftSearch("");
      }
      return;
    }
    setDraftSearch(searchValue);
  }, [searchValue, usesLiveFilter]);

  /**
   * Some modal stacks skip React's synthetic `onChange` for text inputs; native `input` still fires.
   */
  useEffect(() => {
    if (!usesLiveFilter) return;
    const el = inputRef.current;
    if (!el) return;
    const onNativeInput = () => {
      pumpSearchFromInput(el.value);
    };
    el.addEventListener("input", onNativeInput, true);
    return () => el.removeEventListener("input", onNativeInput, true);
  }, [usesLiveFilter, pumpSearchFromInput]);

  const bumpOutsideCloseGuard = useCallback(() => {
    const now =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    suppressOutsideCloseUntilRef.current = now + OPEN_OUTSIDE_GUARD_MS;
  }, []);

  const isOutsideGuardActive = useCallback(() => {
    const now =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    return now < suppressOutsideCloseUntilRef.current;
  }, []);

  const [portalPos, setPortalPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const syncPortalPosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const innerW = typeof window !== "undefined" ? window.innerWidth : 0;
    let width = Math.max(r.width, 200);
    let left = r.left;
    if (innerW > 0 && left + width > innerW - 8) {
      left = Math.max(8, innerW - width - 8);
    }
    if (left < 8) left = 8;
    setPortalPos({
      top: r.bottom + 4,
      left,
      width,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPortalPos(null);
      return;
    }
    if (!usePortal) {
      setPortalPos(null);
      return;
    }
    syncPortalPosition();
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      syncPortalPosition();
      raf2 = requestAnimationFrame(() => {
        syncPortalPosition();
      });
    });
    const t0 = window.setTimeout(() => syncPortalPosition(), 0);
    const t50 = window.setTimeout(() => syncPortalPosition(), 100);
    // Intentionally omit `searchValue`: re-running layout sync on every keystroke
    // can interrupt the controlled filter input in heavy hosts (e.g. modal dialogs).
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.clearTimeout(t0);
      window.clearTimeout(t50);
    };
  }, [open, chips.length, error, syncPortalPosition, usePortal]);

  useEffect(() => {
    if (!open || !usePortal) return;
    const anchor = anchorRef.current;
    if (!anchor) return;
    const scrollParents = getScrollableAncestors(anchor);
    const onReposition = () => syncPortalPosition();
    window.addEventListener("resize", onReposition);
    // Capture on window does not see scrolls on non-bubbling scrollable divs; attach to each ancestor.
    scrollParents.forEach((el) => {
      el.addEventListener("scroll", onReposition, { passive: true });
    });
    const vv = window.visualViewport;
    vv?.addEventListener("scroll", onReposition);
    vv?.addEventListener("resize", onReposition);
    return () => {
      window.removeEventListener("resize", onReposition);
      scrollParents.forEach((el) => {
        el.removeEventListener("scroll", onReposition);
      });
      vv?.removeEventListener("scroll", onReposition);
      vv?.removeEventListener("resize", onReposition);
    };
  }, [open, syncPortalPosition, usePortal]);

  useEffect(() => {
    if (!open || !usePortal) return;
    const el = anchorRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      syncPortalPosition();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, syncPortalPosition, usePortal]);

  useEffect(() => {
    if (!open) return;

    bumpOutsideCloseGuard();

    function isInsideUi(target: Node | null) {
      if (!target) return false;
      const root = rootRef.current;
      const drop = dropdownRef.current;
      return Boolean(
        (root && root.contains(target)) || (drop && drop.contains(target)),
      );
    }

    function handleClickOutside(event: globalThis.MouseEvent) {
      if (isOutsideGuardActive()) return;
      const target = event.target as Node;
      if (!isInsideUi(target)) {
        onOpenChangeRef.current(false);
      }
    }

    const mousedownTimer = window.setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside, false);
    }, 0);
    return () => {
      window.clearTimeout(mousedownTimer);
      document.removeEventListener("mousedown", handleClickOutside, false);
    };
  }, [open, bumpOutsideCloseGuard, isOutsideGuardActive]);

  /**
   * React 17+ dispatches `pointer`/`click` in the root bubble after native events. Blur on the
   * combobox input and state updates can unmount the list before the synthetic handler runs.
   * A native `pointerdown` (capture) on the list + `preventDefault` on `button` targets defers
   * focus and keeps the list mounted so host handlers still run. Sync/modal UIs: prefer
   * `dropdownPlacement="inline"`; still attach when portaled.
   */
  useLayoutEffect(() => {
    if (!open) return;
    const el = dropdownRef.current;
    if (!el) return;
    const onPointerDownCapture = (e: PointerEvent) => {
      if (e.defaultPrevented) return;
      const raw = e.target;
      if (!(raw instanceof Node) || !el.contains(raw)) return;
      const from = raw instanceof Element ? raw : raw.parentElement;
      if (from?.closest("button")) e.preventDefault();
    };
    el.addEventListener("pointerdown", onPointerDownCapture, { capture: true });
    return () => {
      el.removeEventListener("pointerdown", onPointerDownCapture, { capture: true });
    };
  }, [open, usePortal, portalPos]);

  const runBlurCloseIfNeeded = useCallback(() => {
    const root = rootRef.current;
    const drop = dropdownRef.current;
    const ae = document.activeElement;
    if (ae === inputRef.current) return;
    if (root?.contains(ae)) return;
    if (drop?.contains(ae)) return;
    onOpenChangeRef.current(false);
  }, []);

  const clearBlurCloseAnimation = useCallback(() => {
    if (blurCloseRaf1Ref.current != null) {
      cancelAnimationFrame(blurCloseRaf1Ref.current);
      blurCloseRaf1Ref.current = null;
    }
    if (blurCloseRaf2Ref.current != null) {
      cancelAnimationFrame(blurCloseRaf2Ref.current);
      blurCloseRaf2Ref.current = null;
    }
  }, []);

  const handleInputBlur = useCallback(
    (e: FocusEvent<HTMLInputElement>) => {
      const related = e.relatedTarget;
      const drop = dropdownRef.current;
      if (related instanceof Node && drop?.contains(related)) {
        return;
      }
      // Portaled list: mousedown on an option often fires blur with relatedTarget=null
      // before the option receives focus, so a single rAF/timeout can unmount the list
      // before the click. Double rAF lets focus/activeElement catch up, then we close
      // only if focus is truly outside the combobox + list.
      clearBlurCloseAnimation();
      blurCloseRaf1Ref.current = requestAnimationFrame(() => {
        blurCloseRaf1Ref.current = null;
        blurCloseRaf2Ref.current = requestAnimationFrame(() => {
          blurCloseRaf2Ref.current = null;
          runBlurCloseIfNeeded();
        });
      });
    },
    [clearBlurCloseAnimation, runBlurCloseIfNeeded],
  );

  useLayoutEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    const onPointerDownCapture = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const raw = e.target;
      if (!(raw instanceof Node) || !el.contains(raw)) return;
      const from = raw instanceof Element ? raw : raw.parentElement;
      if (!from) return;
      const removeBtn = from.closest(
        "button[data-mscb-chip-remove]",
      ) as HTMLButtonElement | null;
      if (removeBtn && el.contains(removeBtn)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const id = removeBtn.getAttribute("data-mscb-remove-id");
        if (id != null && id !== "")
          onRemoveChipRef.current(id, e as unknown as ReactMouseEvent);
        return;
      }
      if (from.closest("button")) return;
      bumpOutsideCloseGuard();
      onOpenChangeRef.current(true);
      const inputEl = inputRef.current;
      if (
        inputEl &&
        raw !== inputEl &&
        !(raw instanceof Node && inputEl.contains(raw))
      ) {
        queueMicrotask(() => inputEl.focus());
      }
    };
    el.addEventListener("pointerdown", onPointerDownCapture, { capture: true });
    return () => {
      el.removeEventListener("pointerdown", onPointerDownCapture, { capture: true });
    };
  }, [bumpOutsideCloseGuard]);

  const handleContainerClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if ((e.target as Element | null)?.closest("button")) return;
    bumpOutsideCloseGuard();
    onOpenChange(true);
    inputRef.current?.focus();
  };

  const handleInputFocus = () => {
    clearBlurCloseAnimation();
    bumpOutsideCloseGuard();
    onOpenChange(true);
  };

  const comboboxBorderClass = error
    ? "border-red-400 focus-within:border-red-500"
    : "border-[#D1D5DB] focus-within:border-[#060606]";

  useEffect(
    () => () => {
      if (blurCloseRaf1Ref.current != null) {
        cancelAnimationFrame(blurCloseRaf1Ref.current);
      }
      if (blurCloseRaf2Ref.current != null) {
        cancelAnimationFrame(blurCloseRaf2Ref.current);
      }
    },
    [],
  );

  const resolvedPanel = usesLiveFilter
    ? renderDropdown?.(draftSearch) ?? null
    : (dropdown ?? null);

  const portal =
    usePortal &&
    open &&
    portalPos != null &&
    typeof document !== "undefined" &&
    createPortal(
      <div
        ref={dropdownRef}
        className="rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
        style={{
          position: "fixed",
          top: portalPos.top,
          left: portalPos.left,
          width: portalPos.width,
          zIndex: PORTAL_Z,
          maxHeight: "min(40vh, 280px)",
          overflowY: "auto",
        }}
        data-multi-select-chip-combobox-portal=""
      >
        {/* No key=filterQuery: remounting the panel on every keystroke drops native listeners
            and can break list actions in modals; children still receive updated filter via props. */}
        <div className="min-w-0">
          {resolvedPanel}
        </div>
      </div>,
      document.body,
    );

  const inlinePanel =
    !usePortal && open ? (
      <div ref={dropdownRef} className={inlineDropdownClass}>
        <div className="min-w-0">
          {resolvedPanel}
        </div>
      </div>
    ) : null;

  return (
    <div ref={rootRef} className={`flex flex-col gap-1 ${className}`.trim()}>
      <label
        htmlFor={comboboxId}
        className={labelClassName}
        onClick={onLabelClick}
      >
        {label}
      </label>
      <div className="relative w-full min-w-0">
        <div
          ref={anchorRef}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleContainerClick}
          className={`${comboboxClassBase} ${comboboxBorderClass}`}
        >
          {chips.map((chip) => (
            <span
              key={chip.id}
              className="inline-flex h-[34px] min-h-[34px] items-center gap-1.5 rounded border border-[#E5E7EB] bg-white pl-2.5 pr-1 text-sm text-[var(--color-text-primary)] shadow-sm"
            >
              {chip.label}
              <button
                type="button"
                data-mscb-chip-remove=""
                data-mscb-remove-id={chip.id}
                aria-label={removeChipAriaLabel}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--color-text-secondary)] hover:bg-[#E5E7EB] hover:text-[var(--color-text-primary)]"
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  e.stopPropagation();
                  onRemoveChip(chip.id, e);
                }}
              >
                <HiXMark className="h-3.5 w-3.5 shrink-0" />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            id={comboboxId}
            type="text"
            name={comboboxId}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            role="combobox"
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-controls={listboxId}
            readOnly={searchInputReadOnly}
            value={usesLiveFilter ? draftSearch : searchValue}
            onChange={(e) => pumpSearchFromInput(e.target.value)}
            onInput={(e) => pumpSearchFromInput(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              e.stopPropagation();
            }}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            placeholder={placeholder}
            className="min-w-[120px] flex-1 border-0 bg-transparent py-0.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] outline-none"
            aria-autocomplete="list"
            aria-activedescendant={undefined}
          />
        </div>
        {inlinePanel}
      </div>
      {portal}
      {children}
    </div>
  );
}
