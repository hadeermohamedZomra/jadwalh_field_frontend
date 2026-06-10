import { createPortal } from "react-dom";
import { FiUser } from "react-icons/fi";

interface CalendarDragPreviewPortalProps {
  dragPreview: { title: string; subtitle?: string } | null;
  dragPreviewElementRef: React.RefObject<HTMLDivElement | null>;
}

export function CalendarDragPreviewPortal({
  dragPreview,
  dragPreviewElementRef,
}: CalendarDragPreviewPortalProps) {
  if (!dragPreview) return null;

  return createPortal(
    <div
      ref={dragPreviewElementRef}
      className="calendar-event-drag-preview"
      style={{ transform: "translate3d(-9999px, -9999px, 0)" }}
      aria-hidden
    >
      <div className="calendar-event-drag-preview__card">
        {dragPreview.title.trim() ? (
          <div className="calendar-event-drag-preview__title">
            {dragPreview.title}
          </div>
        ) : null}
        {dragPreview.subtitle ? (
          <div className="calendar-event-drag-preview__subtitle">
            <FiUser className="h-3 w-3 shrink-0" aria-hidden />
            <span className="truncate">{dragPreview.subtitle}</span>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
