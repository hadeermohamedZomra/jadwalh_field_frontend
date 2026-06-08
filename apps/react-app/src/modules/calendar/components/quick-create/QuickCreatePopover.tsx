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
import { useAddPropertyAddress } from "@/services/client-service";
import { useQueryClient } from "@tanstack/react-query";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import type { PropertyAddress } from "@/modules/clients/types";
import type { QuickCreateTriggerState } from "./types";
import { slotScheduleFromDragDrop } from "./hooks/useQuickCreateState";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const POPOVER_WIDTH = 420;
const VIEWPORT_MARGIN = 8;

/** Initial horizontal clamp — vertical will be corrected after render. */
function initialPosition(left: number, top: number): { x: number; y: number } {
  const vw = window.innerWidth;
  return {
    x: Math.max(VIEWPORT_MARGIN, Math.min(left, vw - POPOVER_WIDTH - VIEWPORT_MARGIN)),
    y: Math.max(VIEWPORT_MARGIN, top),
  };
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
  const queryClient = useQueryClient();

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
  const [position, setPosition] = useState(() =>
    initialPosition(trigger.anchorLeft, trigger.anchorTop),
  );

  // After first render measure the real height and shift up if clipped.
  useLayoutEffect(() => {
    const el = popoverRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    let { x, y } = position;
    if (y + rect.height > vh - VIEWPORT_MARGIN) {
      y = Math.max(VIEWPORT_MARGIN, vh - rect.height - VIEWPORT_MARGIN);
    }
    if (x + rect.width > vw - VIEWPORT_MARGIN) {
      x = Math.max(VIEWPORT_MARGIN, vw - rect.width - VIEWPORT_MARGIN);
    }
    setPosition((prev) => (prev.x === x && prev.y === y ? prev : { x, y }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger.anchorLeft, trigger.anchorTop]);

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
    toggleInstructions,
    setInstructions,
    addLineItem,
    removeLineItem,
    setAssignedUserIds,
    setSchedule,
    resetSchedule,
    reset,
  } = useQuickCreateState(trigger.slot);

  const handleSaveSuccess = () => {
    reset(null);
    onClose();
  };

  const { isSaving, validationError, handleSave, handleMoreOptions } =
    useQuickCreateSubmit(handleSaveSuccess);

  const tabs = [
    { label: formatMessage({ id: "calendar.quickCreate.tabRequest" }), disabled: false },
    { label: formatMessage({ id: "calendar.quickCreate.tabJob" }), disabled: true },
  ];

  // Job tab is disabled; always stay on request mode.
  const activeTab = 0;
  const handleTabChange = (idx: number) => { if (idx === 0) setMode("request"); };

  // ── Chooser / create flow ──────────────────────────────────────────────────

  /** User clicked "Create Client or Address" in the search dropdown. */
  const handleOpenChooser = () => setChooserOpen(true);

  /**
   * User selected an existing client in the chooser.
   * Store the client, close the chooser, open AddPropertyModal.
   */
  const handleChooserSelectClient = (clientId: number, clientName: string) => {
    pendingClientRef.current = { id: clientId, name: clientName };
    // Pre-set the client so AddPropertyModal knows which client to use.
    setClientAddress(String(clientId), "", clientName, "");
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
      // No address yet — store the client and open AddPropertyModal.
      pendingClientRef.current = { id: clientId, name: clientName };
      setClientAddress(String(clientId), "", clientName, "");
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

      // Extract the new address ID from the API response.
      // Handles both flat ({ id: 123 }) and wrapped ({ data: { id: 123 } }) shapes.
      const raw = responseData as Record<string, unknown> | null;
      const newId: number | undefined =
        (raw?.id as number | undefined) ??
        ((raw?.data as Record<string, unknown> | undefined)?.id as number | undefined);

      setClientAddress(
        String(clientIdNum),
        newId != null ? String(newId) : "",
        clientName,
        addrText,
      );
      queryClient.invalidateQueries({
        queryKey: ["property-addresses", "all", clientIdNum],
      });
      pendingClientRef.current = null;
      setAddPropertyOpen(false);
    } catch {
      // Errors are surfaced via the useAddPropertyAddress mutation's toast handler.
    }
  };

  // ── Popover JSX ────────────────────────────────────────────────────────────
  const popover = (
    <div
      ref={popoverRef}
      style={{
        position: "fixed",
        left: position.x,
        top: position.y,
        width: POPOVER_WIDTH,
        maxHeight: `calc(100dvh - ${VIEWPORT_MARGIN * 2}px)`,
        zIndex: 9000,
        userSelect: isDragging ? "none" : undefined,
      }}
      className="flex flex-col rounded-lg border border-[#E5E7EB] bg-white shadow-lg"
    >
      {/* Drag handle — no title, just dots + close */}
      <div
        onMouseDown={handleHeaderMouseDown}
        className={`flex items-center justify-between border-b border-[#E5E7EB] px-4 py-2.5 select-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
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

        <button
          type="button"
          onClick={onClose}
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
      <div className="min-h-0 flex-1 overflow-y-auto">
        <QuickCreateFormBody
          state={state}
          validationError={validationError}
          onClientChange={setClientAddress}
          onTitleChange={setTitle}
          onToggleInstructions={toggleInstructions}
          onInstructionsChange={setInstructions}
          onAddLineItem={addLineItem}
          onRemoveLineItem={removeLineItem}
          onAssignChange={setAssignedUserIds}
          onScheduleChange={setSchedule}
          onScheduleReset={resetSchedule}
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
  );

  const calendarView = trigger.slot?.calendarView ?? currentView;

  const handleSlotDragEnd = (result: { date: Date; startTime?: string; endTime?: string }) => {
    const patch = slotScheduleFromDragDrop(
      result.date,
      result.startTime,
      result.endTime,
      calendarView,
    );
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
      {addPropertyOpen && state.clientId && (
        <AddPropertyModal
          isOpen={addPropertyOpen}
          onClose={() => {
            if (addPropertyMutation.isPending) return;
            pendingClientRef.current = null;
            setAddPropertyOpen(false);
          }}
          clientId={
            pendingClientRef.current?.id ?? Number(state.clientId) ?? undefined
          }
          onSave={handlePropertySave}
          isSubmitting={addPropertyMutation.isPending}
        />
      )}
    </>
  );
}
