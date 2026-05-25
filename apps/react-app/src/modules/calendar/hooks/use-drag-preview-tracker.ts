import { useEffect } from "react";
import { getPointerClientPosition } from "../utils/pointer";

export function useDragPreviewTracker(
  dragPreview: { title: string; subtitle?: string } | null,
  dragPreviewElementRef: React.RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    if (!dragPreview) return;

    const handlePointerMove = (event: PointerEvent | MouseEvent | TouchEvent) => {
      const pointerEvent = event as MouseEvent | TouchEvent;
      const pointerPosition = getPointerClientPosition(pointerEvent);
      if (!pointerPosition) return;

      const previewElement = dragPreviewElementRef.current;
      if (previewElement) {
        previewElement.style.transform = `translate3d(${pointerPosition.x}px, ${pointerPosition.y}px, 0)`;
      }
    };

    document.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("touchmove", handlePointerMove, { passive: true });
    document.addEventListener("dragover", handlePointerMove, { passive: true });

    return () => {
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("touchmove", handlePointerMove);
      document.removeEventListener("dragover", handlePointerMove);
    };
  }, [dragPreview, dragPreviewElementRef]);
}
