import { createPortal } from "react-dom";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import { useSlotHighlight } from "./hooks/useSlotHighlight";
import type { SlotDragResult } from "./hooks/useSlotHighlight";

interface SlotHighlightProps {
  scheduleRef: React.RefObject<ScheduleComponent | null>;
  currentView: string;
  startDate: string;
  startTime: string;
  onDragEnd: (result: SlotDragResult) => void;
}

export function SlotHighlight({
  scheduleRef,
  currentView,
  startDate,
  startTime,
  onDragEnd,
}: SlotHighlightProps) {
  const { slotRect, isDragging, dragRect, handleMouseDown } = useSlotHighlight({
    scheduleRef,
    currentView,
    startDate,
    startTime,
    onDragEnd,
  });

  if (!slotRect) return null;

  const activeRect = isDragging && dragRect ? dragRect : slotRect;

  const overlay = (
    <>
      {/* Main highlight cell */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          position: "fixed",
          left: slotRect.left,
          top: slotRect.top,
          width: slotRect.width,
          height: slotRect.height,
          zIndex: 8000,
          pointerEvents: isDragging ? "none" : "auto",
          cursor: "grab",
        }}
        className="rounded border-2 border-[#4F46E5] bg-[#4F46E5]/10 transition-none"
        aria-hidden
      />

      {/* Drag-follow ghost — only shown when actively dragging to a new cell */}
      {isDragging && dragRect && dragRect !== slotRect && (
        <div
          style={{
            position: "fixed",
            left: activeRect.left,
            top: activeRect.top,
            width: activeRect.width,
            height: activeRect.height,
            zIndex: 8001,
            pointerEvents: "none",
          }}
          className="rounded border-2 border-[#4F46E5] bg-[#4F46E5]/20"
          aria-hidden
        />
      )}

      {/* Transparent full-screen capture layer during drag */}
      {isDragging && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 7999,
            cursor: "grabbing",
          }}
          aria-hidden
        />
      )}
    </>
  );

  return createPortal(overlay, document.body);
}
