import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { HiXMark } from "react-icons/hi2";
import { useQuickCreateState } from "./hooks/useQuickCreateState";
import { useQuickCreateSubmit } from "./hooks/useQuickCreateSubmit";
import { QuickCreateFormBody } from "./QuickCreateFormBody";
import { SlotHighlight } from "./SlotHighlight";
import { ClientChooserModal } from "./ClientChooserModal";
import { AddClientModal } from "@/modules/requests/components/AddClientModal";
import { AddPropertyModal } from "@/modules/clients/components/addProperty/AddProperty";
import { clientService, useAddPropertyAddress } from "@/services/client-service";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import type { PropertyAddress } from "@/modules/clients/types";
import type { QuickCreateTriggerState } from "./types";
import { slotScheduleFromDragDrop } from "./hooks/useQuickCreateState";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMediaQuery } from "usehooks-ts";
import { useModalKeyboardScroll, useVisualViewportKeyboardInset } from "@jadwalh-field/ui";
import { fetchNextJobNumber } from "@/services/jobs-service";

const POPOVER_WIDTH = 420;
const VIEWPORT_MARGIN = 8;
/** Below this width the popover renders as a full-width bottom sheet instead of a floating, draggable card. */
const MOBILE_BREAKPOINT_QUERY = "(max-width: 640px)";

interface PopoverPosition {
  x: number;
  y: number;
}

function samePosition(a: PopoverPosition, b: PopoverPosition): boolean {
  return a.x === b.x && a.y === b.y;
}

function clampPosition(
  left: number,
  top: number,
  width: number,
  height: number,
): PopoverPosition {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return {
    x: Math.max(VIEWPORT_MARGIN, Math.min(left, vw - width - VIEWPORT_MARGIN)),
    y: Math.max(VIEWPORT_MARGIN, Math.min(top, vh - height - VIEWPORT_MARGIN)),
  };
}

/** Initial horizontal clamp — vertical will be corrected after render. */
function initialPosition(left: number, top: number): PopoverPosition {
  return clampPosition(left, top, POPOVER_WIDTH, 0);
}

interface QuickCreatePopoverProps {
  trigger: QuickCreateTriggerState;
  onClose: () => void;
  scheduleRef: React.RefObject<ScheduleComponent | null>;
  currentView: string;
}

export function QuickCreatePopover({
  trigger,
  onClose,
  scheduleRef,
  currentView,
}: QuickCreatePopoverProps) {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT_QUERY);
  // On mobile the popover is a bottom sheet anchored to `bottom: 0`. iOS keeps
  // `position: fixed` against the layout viewport, so the sheet would hide
  // behind the virtual keyboard. Lift it by the keyboard overlap instead.
  const keyboardInset = useVisualViewportKeyboardInset(isMobile);

  // ── Modal states ────────────────────────────────────────────────────────────
  const [chooserOpen, setChooserOpen] = useState(false);
  const [addClientOpen, setAddClientOpen] = useState(false);
  const [addPropertyOpen, setAddPropertyOpen] = useState(false);

  /**
   * Holds the client chosen in the chooser (or just-created via AddClientModal)
   * while we wait for the user to also pick/create an address.
   */
  const pendingClientRef = useRef<{ id: number; name: string } | null>(null);

  const addPropertyMutation = useAddPropertyAddress();

  // ── Positioning ────────────────────────────────────────────────────────────
  const popoverRef = useRef<HTMLDivElement>(null);
  const scrollContentRef = useRef<HTMLDivElement>(null);
  useModalKeyboardScroll({
    enabled: true,
    rootRef: popoverRef,
    fallbackScrollRef: scrollContentRef,
  });
  const [position, setPosition] = useState(() =>
    initialPosition(trigger.anchorLeft, trigger.anchorTop),
  );

  const clampCurrentPosition = useCallback(() => {
    const el = popoverRef.current;
    if (!el) return;

    setPosition((prev) => {
      const next = clampPosition(prev.x, prev.y, el.offsetWidth, el.offsetHeight);
      return samePosition(prev, next) ? prev : next;
    });
  }, []);

  // When a new slot opens the popover, place it at the slot and correct for
  // the measured height before paint.
  useLayoutEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    const next = clampPosition(
      trigger.anchorLeft,
      trigger.anchorTop,
      el.offsetWidth,
      el.offsetHeight,
    );
    setPosition((prev) => (samePosition(prev, next) ? prev : next));
  }, [trigger.anchorLeft, trigger.anchorTop]);

  // Keep the popover within the viewport as optional fields, assignments, and
  // line items change its height after it has opened.
  useLayoutEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    clampCurrentPosition();

    const observer = new ResizeObserver(clampCurrentPosition);
    observer.observe(el);
    window.addEventListener("resize", clampCurrentPosition);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", clampCurrentPosition);
    };
  }, [clampCurrentPosition]);

  // ── Drag ───────────────────────────────────────────────────────────────────
  const [isDragging, setIsDragging] = useState(false);
  const dragOffsetRef = useRef<{ x: number; y: number } | null>(null);

  const handleHeaderMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    const rect = popoverRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragOffsetRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    setIsDragging(true);
  };

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragOffsetRef.current) return;
      const el = popoverRef.current;
      const popoverW = el?.offsetWidth ?? POPOVER_WIDTH;
      const popoverH = el?.offsetHeight ?? 400;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setPosition({
        x: Math.max(VIEWPORT_MARGIN, Math.min(e.clientX - dragOffsetRef.current.x, vw - popoverW - VIEWPORT_MARGIN)),
        y: Math.max(VIEWPORT_MARGIN, Math.min(e.clientY - dragOffsetRef.current.y, vh - popoverH - VIEWPORT_MARGIN)),
      });
    };
    const onUp = () => {
      if (!dragOffsetRef.current) return;
      dragOffsetRef.current = null;
      setIsDragging(false);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, []);

  // ── Form state ─────────────────────────────────────────────────────────────
  const {
    state,
    setMode,
    setClientAddress,
    setTitle,
    setJobNumber,
    toggleInstructions,
    setInstructions,
    addLineItem,
    removeLineItem,
    setAssignedUserIds,
    setSchedule,
    resetSchedule,
    reset,
  } = useQuickCreateState(
    trigger.slot,
    trigger.initialMode ?? "request",
    trigger.prefillAssignedUserIds ?? [],
  );

  const handleSaveSuccess = () => {
    reset(null);
    onClose();
  };

  const { isSaving, validationError, jobNumberError, jobNumberErrorMessage, scheduleErrors, resetScheduleValidation, revalidateSchedule, handleSave, handleMoreOptions } =
    useQuickCreateSubmit(handleSaveSuccess);

  const handleScheduleChange = useCallback(
    (patch: Partial<typeof state.schedule>) => {
      const nextSchedule = { ...state.schedule, ...patch };
      setSchedule(patch);
      revalidateSchedule(nextSchedule);
    },
    [revalidateSchedule, setSchedule, state.schedule],
  );

  const handleScheduleReset = useCallback(() => {
    resetScheduleValidation();
    resetSchedule();
  }, [resetScheduleValidation, resetSchedule]);

  const handleClose = useCallback(() => {
    resetScheduleValidation();
    onClose();
  }, [onClose, resetScheduleValidation]);

  useEffect(() => {
    if (state.mode !== "job" || state.jobNumber.trim() !== "") return;

    let cancelled = false;
    void fetchNextJobNumber()
      .then((next) => {
        if (!cancelled) setJobNumber(next);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [state.mode, state.jobNumber, setJobNumber]);

  const tabs = [
    { label: formatMessage({ id: "calendar.quickCreate.tabRequest" }), disabled: false },
    { label: formatMessage({ id: "sidebar.jobs" }), disabled: false },
  ];

  const activeTab = state.mode === "job" ? 1 : 0;
  const handleTabChange = (idx: number) => {
    setMode(idx === 1 ? "job" : "request");
  };

  // ── Chooser / create flow ──────────────────────────────────────────────────

  /** User clicked "Create Client or Address" in the search dropdown. */
  const handleOpenChooser = () => setChooserOpen(true);

  /**
   * User selected an existing client in the chooser.
   * Store the client in the ref only — do NOT update form state yet.
   * The form state is only updated once the user also saves a property.
   */
  const handleChooserSelectClient = (clientId: number, clientName: string) => {
    pendingClientRef.current = { id: clientId, name: clientName };
    setChooserOpen(false);
    setAddPropertyOpen(true);
  };

  /**
   * User clicked "+ Create new client" in the chooser.
   * Close the chooser and open AddClientModal.
   */
  const handleChooserCreateNew = () => {
    setChooserOpen(false);
    setAddClientOpen(true);
  };

  /**
   * AddClientModal succeeded.
   * Chain into AddPropertyModal for the newly created client.
   */
  const handleClientCreated = ({
    clientId,
    clientName,
    propertyId,
    propertyDisplayText,
  }: {
    clientId: number;
    clientName: string;
    propertyId?: number;
    propertyDisplayText?: string;
  }) => {
    setAddClientOpen(false);

    if (propertyId && propertyDisplayText) {
      // The add-client API returned an address automatically — use it directly.
      setClientAddress(
        String(clientId),
        String(propertyId),
        clientName,
        propertyDisplayText,
      );
    } else {
      // No address yet — store the client in the ref only and open AddPropertyModal.
      // Form state is only updated once the user saves a property.
      pendingClientRef.current = { id: clientId, name: clientName };
      setAddPropertyOpen(true);
    }
  };

  /**
   * AddPropertyModal saved.
   * Awaits the mutation directly (more reliable in React Query v5 than per-call onSuccess)
   * then writes the API-returned address id + text back into form state.
   */
  const handlePropertySave = async (address: PropertyAddress) => {
    const pending = pendingClientRef.current;
    const clientIdNum = pending?.id ?? (state.clientId ? Number(state.clientId) : 0);
    if (!clientIdNum) return;

    const addrText =
      address.title?.trim() ||
      [address.street, address.city, address.province].filter(Boolean).join(", ");
    const clientName = pending?.name ?? state.clientName;

    try {
      const responseData = await addPropertyMutation.mutateAsync({
        clientId: clientIdNum,
        dto: address,
      });

      // Try to extract the new address ID from the mutation response.
      // Handles flat ({ id }) and wrapped ({ data: { id } }) shapes.
      const raw = responseData as Record<string, unknown> | null;
      let newId: number | undefined =
        (raw?.id as number | undefined) ??
        ((raw?.data as Record<string, unknown> | undefined)?.id as number | undefined);

      // Fallback: if the response didn't expose the id, re-fetch the client's
      // address list and take the entry with the highest id (most recently added).
      if (newId == null) {
        try {
          const list = await clientService.getAllPropertyAddresses(clientIdNum);
          const addrs = (list?.addresses ?? []) as Array<{ id: number }>;
          newId = addrs.reduce<number | undefined>(
            (max, a) => (max == null || a.id > max ? a.id : max),
            undefined,
          );
        } catch {
          // Ignore fetch errors — modal still closes, property id will be empty.
        }
      }

      setClientAddress(
        String(clientIdNum),
        newId != null ? String(newId) : "",
        clientName,
        addrText,
      );
      // useAddPropertyAddress already invalidates ["property-addresses"] on success.
      pendingClientRef.current = null;
      setAddPropertyOpen(false);
    } catch {
      // Errors are surfaced via the useAddPropertyAddress mutation's toast handler.
    }
  };

  // ── Popover JSX ────────────────────────────────────────────────────────────
  const popoverStyle: React.CSSProperties = isMobile
    ? {
        position: "fixed",
        left: 0,
        right: 0,
        bottom: keyboardInset,
        width: "100%",
        maxHeight: `calc(var(--app-viewport-height, 100vh) - ${VIEWPORT_MARGIN * 2}px)`,
        zIndex: 9000,
        transition: "bottom 0.15s ease-out",
      }
    : {
        position: "fixed",
        left: position.x,
        top: position.y,
        width: POPOVER_WIDTH,
        maxHeight: `calc(var(--app-viewport-height, 100vh) - ${VIEWPORT_MARGIN * 2}px)`,
        zIndex: 9000,
        userSelect: isDragging ? "none" : undefined,
      };

  const popover = (
    <>
      {/* Backdrop — only on small screens where the popover is a bottom sheet */}
      {isMobile && (
        <div
          className="fixed inset-0 z-[8999] bg-black/30"
          onClick={handleClose}
          aria-hidden
        />
      )}

      <div
        ref={popoverRef}
        style={popoverStyle}
        className={`flex flex-col border border-[#E5E7EB] bg-white shadow-lg ${
          isMobile ? "rounded-t-2xl" : "rounded-lg"
        }`}
      >
      {/* Header — drag handle (desktop) / grab pill (mobile) + close */}
      <div
        onMouseDown={isMobile ? undefined : handleHeaderMouseDown}
        className={`relative flex items-center justify-between border-b border-[#E5E7EB] px-4 py-2.5 select-none ${
          isMobile ? "" : isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {isMobile ? (
          <>
            <span
              className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-[#D1D5DB]"
              aria-hidden
            />
            <div className="w-9" />
          </>
        ) : (
          <div className="flex flex-col gap-0.5 opacity-40">
            <div className="flex gap-0.5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-1 w-1 rounded-full bg-[#6B7280]" />
              ))}
            </div>
            <div className="flex gap-0.5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-1 w-1 rounded-full bg-[#6B7280]" />
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleClose}
          aria-label={formatMessage({ id: "calendar.quickCreate.close" })}
          className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-foreground transition-colors"
        >
          <HiXMark className="h-5 w-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-[#E5E7EB] px-5">
        <div className="flex">
          {tabs.map((tab, i) => (
            <button
              key={tab.label}
              type="button"
              disabled={tab.disabled}
              onClick={() => handleTabChange(i)}
              className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                tab.disabled
                  ? "cursor-not-allowed border-transparent text-[#D1D5DB]"
                  : activeTab === i
                  ? "border-[#4F46E5] text-[#4F46E5]"
                  : "border-transparent text-[#6B7280] hover:text-label"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable form body */}
      <div ref={scrollContentRef} className="min-h-0 flex-1 overflow-y-auto">
        <QuickCreateFormBody
          state={state}
          validationError={validationError}
          jobNumberError={jobNumberError}
          jobNumberErrorMessage={jobNumberErrorMessage}
          scheduleErrors={scheduleErrors}
          onClientChange={setClientAddress}
          onTitleChange={setTitle}
          onJobNumberChange={setJobNumber}
          onToggleInstructions={toggleInstructions}
          onInstructionsChange={setInstructions}
          onAddLineItem={addLineItem}
          onRemoveLineItem={removeLineItem}
          onAssignChange={setAssignedUserIds}
          onScheduleChange={handleScheduleChange}
          onScheduleReset={handleScheduleReset}
          onOpenChooser={handleOpenChooser}
        />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-3">
        <button
          type="button"
          onClick={() => handleMoreOptions(state)}
          className="rounded-md border border-[#D1D5DB] bg-white px-4 py-2 text-sm font-medium text-label hover:bg-[#F9FAFB] transition-colors"
        >
          {formatMessage({ id: "calendar.quickCreate.moreOptions" })}
        </button>

        <button
          type="button"
          onClick={() => handleSave(state)}
          disabled={isSaving}
          className="app-btn-focus-ring-primary rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {isSaving
            ? formatMessage({ id: "loading" })
            : formatMessage({ id: "calendar.quickCreate.save" })}
        </button>
      </div>
      </div>
    </>
  );

  const calendarView = trigger.slot?.calendarView ?? currentView;

  const handleSlotDragEnd = (result: { date: Date; startTime?: string; endTime?: string }) => {
    const patch = slotScheduleFromDragDrop(
      result.date,
      result.startTime,
      result.endTime,
      calendarView,
    );
    clearScheduleErrors();
    setSchedule(patch);
  };

  return (
    <>
      {createPortal(popover, document.body)}

      {/* Draggable slot highlight — only when a date is selected */}
      {state.schedule.startDate && (
        <SlotHighlight
          scheduleRef={scheduleRef}
          currentView={calendarView}
          startDate={state.schedule.startDate}
          startTime={state.schedule.startTime}
          onDragEnd={handleSlotDragEnd}
        />
      )}

      {/* 1. Chooser: always opens first when user clicks "Create Client or Address" */}
      <ClientChooserModal
        isOpen={chooserOpen}
        onClose={() => setChooserOpen(false)}
        onSelectClient={handleChooserSelectClient}
        onCreateNewClient={handleChooserCreateNew}
      />

      {/* 2. Add Client: opened from chooser when user wants to create a new client */}
      {addClientOpen && (
        <AddClientModal
          isOpen={addClientOpen}
          onClose={() => setAddClientOpen(false)}
          onSuccess={handleClientCreated}
        />
      )}

      {/* 3. Add Property: opened after client is chosen/created */}
      {addPropertyOpen && pendingClientRef.current?.id && (
        <AddPropertyModal
          isOpen={addPropertyOpen}
          onClose={() => {
            if (addPropertyMutation.isPending) return;
            // User closed without saving a property — discard the pending client entirely.
            pendingClientRef.current = null;
            setClientAddress("", "", "", "");
            setAddPropertyOpen(false);
          }}
          clientId={pendingClientRef.current.id}
          onSave={handlePropertySave}
          isSubmitting={addPropertyMutation.isPending}
        />
      )}
    </>
  );
}
