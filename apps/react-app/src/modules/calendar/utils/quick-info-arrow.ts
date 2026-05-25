export function resolveQuickInfoPopup(element: HTMLElement): HTMLElement {
  return element.classList.contains("e-quick-popup-wrapper")
    ? element
    : ((element.closest(".e-quick-popup-wrapper") as HTMLElement | null) ?? element);
}

export function resolveQuickInfoTarget(target: HTMLElement): HTMLElement {
  return (target.closest(".e-appointment") as HTMLElement | null) ?? target;
}

export function ensureQuickInfoArrow(popup: HTMLElement): void {
  if (popup.querySelector(".calendar-quick-info-arrow")) return;

  const arrow = document.createElement("span");
  arrow.className = "calendar-quick-info-arrow";
  arrow.setAttribute("aria-hidden", "true");
  popup.insertBefore(arrow, popup.firstChild);
}

export function updateQuickInfoArrow(popup: HTMLElement, target: HTMLElement): void {
  const anchor = resolveQuickInfoTarget(target);
  const popupRect = popup.getBoundingClientRect();
  const targetRect = anchor.getBoundingClientRect();

  if (popupRect.width === 0 || popupRect.height === 0 || targetRect.width === 0) {
    return;
  }

  popup.classList.remove("arrow-left", "arrow-right", "arrow-top", "arrow-bottom");

  let side: "left" | "right" | "top" | "bottom";
  if (popupRect.left >= targetRect.right - 1) {
    side = "left";
  } else if (popupRect.right <= targetRect.left + 1) {
    side = "right";
  } else if (popupRect.top >= targetRect.bottom - 1) {
    side = "top";
  } else {
    side = "bottom";
  }

  popup.classList.add(`arrow-${side}`);

  const isVertical = side === "left" || side === "right";
  const eventCenter = isVertical
    ? targetRect.top + targetRect.height / 2 - popupRect.top
    : targetRect.left + targetRect.width / 2 - popupRect.left;
  const max = isVertical ? popupRect.height : popupRect.width;
  const clamped = Math.min(Math.max(eventCenter, 16), max - 16);
  popup.style.setProperty("--arrow-offset", `${clamped}px`);
}
