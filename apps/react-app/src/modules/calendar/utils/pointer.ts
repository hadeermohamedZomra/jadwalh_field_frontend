export interface Point {
  x: number;
  y: number;
}

export function getPointerClientPosition(
  event?: MouseEvent | TouchEvent,
): Point | null {
  if (!event) return null;

  if ("clientX" in event) {
    return { x: event.clientX, y: event.clientY };
  }

  if ("touches" in event && event.touches[0]) {
    return {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  }

  if ("changedTouches" in event && event.changedTouches[0]) {
    return {
      x: event.changedTouches[0].clientX,
      y: event.changedTouches[0].clientY,
    };
  }

  return null;
}

export function isPointerOverElement(
  element: HTMLElement | null,
  event?: MouseEvent | TouchEvent,
): boolean {
  if (!element || !event) return false;

  const position = getPointerClientPosition(event);
  if (!position) return false;

  const rect = element.getBoundingClientRect();
  return (
    position.x >= rect.left &&
    position.x <= rect.right &&
    position.y >= rect.top &&
    position.y <= rect.bottom
  );
}
