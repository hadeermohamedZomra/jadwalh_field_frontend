import { useCallback, useEffect, useRef, useState } from "react";

const SESSION_KEY = "jadwalh_qc_popover_pos";

interface PopoverPosition {
  x: number;
  y: number;
}

function readSessionPosition(): PopoverPosition | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as PopoverPosition;
    if (typeof p.x === "number" && typeof p.y === "number") return p;
    return null;
  } catch {
    return null;
  }
}

function writeSessionPosition(pos: PopoverPosition): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(pos));
  } catch {
    // ignore
  }
}

export interface DraggablePopoverOptions {
  /** Initial position when no session position exists (e.g. near the Add button) */
  defaultLeft: number;
  defaultTop: number;
  popoverWidth: number;
  popoverHeight: number;
}

export interface DraggablePopoverResult {
  popoverRef: React.RefObject<HTMLDivElement | null>;
  dragHandleRef: React.RefObject<HTMLDivElement | null>;
  position: PopoverPosition;
  isDragging: boolean;
}

export function useDraggablePopover({
  defaultLeft,
  defaultTop,
  popoverWidth,
  popoverHeight,
}: DraggablePopoverOptions): DraggablePopoverResult {
  const sessionPos = readSessionPosition();

  const clampPosition = useCallback(
    (x: number, y: number): PopoverPosition => {
      const maxX = Math.max(0, window.innerWidth - popoverWidth - 16);
      const maxY = Math.max(0, window.innerHeight - popoverHeight - 16);
      return {
        x: Math.min(Math.max(x, 8), maxX),
        y: Math.min(Math.max(y, 8), maxY),
      };
    },
    [popoverWidth, popoverHeight],
  );

  const [position, setPosition] = useState<PopoverPosition>(
    () =>
      sessionPos ??
      clampPosition(
        defaultLeft - popoverWidth / 2,
        defaultTop + 8,
      ),
  );

  const [isDragging, setIsDragging] = useState(false);

  const popoverRef = useRef<HTMLDivElement | null>(null);
  const dragHandleRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; posX: number; posY: number } | null>(null);

  useEffect(() => {
    const handle = dragHandleRef.current;
    if (!handle) return;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      dragStartRef.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        posX: position.x,
        posY: position.y,
      };
      setIsDragging(true);
    };

    handle.addEventListener("mousedown", onMouseDown);
    return () => {
      handle.removeEventListener("mousedown", onMouseDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position]);

  useEffect(() => {
    if (!isDragging) return;

    const onMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return;
      const dx = e.clientX - dragStartRef.current.mouseX;
      const dy = e.clientY - dragStartRef.current.mouseY;
      const next = clampPosition(
        dragStartRef.current.posX + dx,
        dragStartRef.current.posY + dy,
      );
      setPosition(next);
    };

    const onMouseUp = () => {
      setIsDragging(false);
      if (dragStartRef.current) {
        const { posX, posY, mouseX, mouseY } = dragStartRef.current;
        const finalPos = clampPosition(
          posX + (window.event instanceof MouseEvent ? (window.event as MouseEvent).clientX - mouseX : 0),
          posY + (window.event instanceof MouseEvent ? (window.event as MouseEvent).clientY - mouseY : 0),
        );
        writeSessionPosition(finalPos);
      }
      dragStartRef.current = null;
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [isDragging, clampPosition]);

  useEffect(() => {
    writeSessionPosition(position);
  }, [position]);

  return { popoverRef, dragHandleRef, position, isDragging };
}
