import {
  DialogComponent,
  type ButtonPropsModel,
} from "@syncfusion/ej2-react-popups";
import { type ReactNode, useEffect, useRef, useState } from "react";

export interface ModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Callback when modal should close */
  onClose: () => void;
  /** Modal title */
  title?: string;
  /** Modal content */
  children: ReactNode;
  /** Footer content (buttons, etc.) */
  footer?: ReactNode;
  /** Maximum width of the modal */
  maxWidth?: string;
  /** Height of the modal */
  height?: string;
  /** Whether to close modal when clicking backdrop */
  closeOnBackdropClick?: boolean;
  /** Custom className for the modal container */
  className?: string;
  /** Custom className for the content area */
  contentClassName?: string;
  /** Buttons for the modal */
  buttons?: ButtonPropsModel[];
  /** Accessible label for the close icon button (e.g. "Close" / "إغلاق") */
  closeButtonLabel?: string;
}

const KEYBOARD_THRESHOLD_PX = 160;
const MOBILE_KEYBOARD_TOP_GAP_PX = 12;
const MOBILE_KEYBOARD_BOTTOM_GAP_PX = 12;
const MOBILE_KEYBOARD_CONTENT_BOTTOM_PADDING_PX = 20;
const MOBILE_MIN_DIALOG_HEIGHT_PX = 240;
const MOBILE_MIN_CONTENT_HEIGHT_PX = 140;
const MOBILE_DIALOG_SIDE_GAP_PX = 12;
const FOCUS_TOP_MARGIN_PX = 20;
const FOCUS_BOTTOM_MARGIN_PX = 20;
const FOCUS_SCROLL_RETRY_DELAYS_MS = [0, 120, 260];

function isEditableElement(element: Element | null) {
  if (!(element instanceof HTMLElement)) return false;
  const tagName = element.tagName.toLowerCase();
  return (
    element.isContentEditable ||
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select"
  );
}

function isLikelyMobileBrowser() {
  if (typeof window === "undefined") return false;
  const coarsePointer = window.matchMedia(
    "(hover: none) and (pointer: coarse)",
  ).matches;
  return coarsePointer || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function scrollFocusedElementIntoView(
  scrollContainer: HTMLElement,
  focusedElement: HTMLElement,
) {
  const containerRect = scrollContainer.getBoundingClientRect();
  const focusedRect = focusedElement.getBoundingClientRect();
  const topBound = containerRect.top + FOCUS_TOP_MARGIN_PX;
  const bottomBound = containerRect.bottom - FOCUS_BOTTOM_MARGIN_PX;

  if (focusedRect.bottom > bottomBound) {
    scrollContainer.scrollTop += focusedRect.bottom - bottomBound;
    return;
  }

  if (focusedRect.top < topBound) {
    scrollContainer.scrollTop += focusedRect.top - topBound;
  }
}

function isScrollableContainer(element: HTMLElement) {
  const style = window.getComputedStyle(element);
  const overflowY = style.overflowY;
  const canScroll =
    overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";
  return canScroll && element.scrollHeight - element.clientHeight > 2;
}

function getFocusableScrollContainer(
  dialogElement: HTMLElement,
  focusedElement: HTMLElement,
  fallback: HTMLElement,
) {
  let current: HTMLElement | null = focusedElement;
  while (current && current !== dialogElement) {
    if (isScrollableContainer(current)) {
      return current;
    }
    current = current.parentElement;
  }
  return fallback;
}

/**
 * Reusable Modal component using Syncfusion DialogComponent
 *
 * @example
 * ```tsx
 * <Modal
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   title="Edit Schedule"
 *   footer={
 *     <>
 *       <button onClick={onClose}>Cancel</button>
 *       <button onClick={onSave}>Save</button>
 *     </>
 *   }
 * >
 *   <p>Modal content here</p>
 * </Modal>
 * ```
 */
export function Modal({
  isOpen,
  onClose,
  title,
  children,
  buttons,
  footer,
  maxWidth = "600px",
  height,
  closeOnBackdropClick = true,
  className = "",
  contentClassName = "",
  closeButtonLabel,
}: ModalProps) {
  const dialogTarget =
    typeof document !== "undefined" && document.getElementById("root")
      ? "#root"
      : "body";

  // Detect RTL from document direction (set by IntlProvider)
  const [isRTL, setIsRTL] = useState(() => {
    if (typeof document !== "undefined") {
      return document.documentElement.dir === "rtl";
    }
    return false;
  });

  // Update RTL when document direction changes
  useEffect(() => {
    const updateRTL = () => {
      if (typeof document !== "undefined") {
        setIsRTL(document.documentElement.dir === "rtl");
      }
    };

    // Check on mount and when direction changes
    updateRTL();

    // Observe changes to document direction
    const observer = new MutationObserver(() => {
      updateRTL();
    });

    if (typeof document !== "undefined") {
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["dir"],
      });
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  // Filter out empty className values to prevent DOMTokenList errors
  const cssClass = ["custom-modal-dialog", className]
    .filter(Boolean)
    .join(" ")
    .trim();

  const dialogRef = useRef<DialogComponent>(null);
  const isKeyboardAdjustedRef = useRef(false);
  /**
   * Last keyboard-aware geometry we wrote to the dialog. Re-asserting the same
   * `!important` top/left/max-height on every focus change made iOS WebKit
   * recompute caret position against stale layout — the caret would land near
   * the previously-focused input. We skip the write when geometry is unchanged.
   */
  const lastKeyboardGeometryRef = useRef<{
    dialogTop: number;
    dialogLeft: number;
    availableDialogHeight: number;
    contentMaxHeight: number;
  } | null>(null);
  /**
   * Pending teardown timer used while moving focus between two inputs in the
   * same modal. `focusout` fires with `document.activeElement === body` for a
   * tick, which would otherwise tear down the keyboard layout and force iOS
   * to rebuild it on the next `focusin` — that round-trip is what put the
   * caret on the previously-focused input. We delay the teardown so the next
   * `focusin` can cancel it.
   */
  const pendingResetTimerRef = useRef<number | null>(null);
  /** Defer focus-driven layout so footer clicks (e.g. Save) are not lost when the dialog recenters. */
  const focusLayoutSyncRafRef = useRef<number | null>(null);
  const cancelPendingReset = () => {
    if (pendingResetTimerRef.current != null) {
      window.clearTimeout(pendingResetTimerRef.current);
      pendingResetTimerRef.current = null;
    }
  };

  /**
   * Resolve THIS dialog's own DOM nodes via the Syncfusion ref instead of
   * `document.querySelector`. With nested modals (e.g. Add Service/Product
   * opening Add Product Service), the global selectors used to pick the
   * wrong dialog/overlay and leave stale state on body — which broke the
   * catalog ComboBox click-to-open wiring after the inner modal closed.
   */
  const getDialogElement = (): HTMLElement | null => {
    const inst = dialogRef.current as unknown as
      | { element?: HTMLElement }
      | null;
    return inst?.element ?? null;
  };

  const getOwnOverlay = (): HTMLElement | null => {
    const dialogEl = getDialogElement();
    const container = dialogEl?.parentElement ?? null;
    if (!container) return null;
    return container.querySelector<HTMLElement>(":scope > .e-dlg-overlay");
  };

  const getDialogContentElement = (): HTMLElement | null => {
    return (
      getDialogElement()?.querySelector<HTMLElement>(".e-dlg-content") ?? null
    );
  };

  const resetKeyboardAdjustedLayout = () => {
    const dialogElement = getDialogElement();
    const contentElement = getDialogContentElement();

    if (dialogElement) {
      dialogElement.style.removeProperty("top");
      dialogElement.style.removeProperty("left");
      dialogElement.style.removeProperty("transform");
      dialogElement.style.removeProperty("margin");
      dialogElement.style.removeProperty("margin-top");
      dialogElement.style.removeProperty("margin-left");
      dialogElement.style.removeProperty("right");
      dialogElement.style.removeProperty("bottom");
      dialogElement.style.removeProperty("position");
      dialogElement.style.removeProperty("max-height");
      dialogElement.style.removeProperty("max-width");
    }

    if (contentElement) {
      contentElement.style.removeProperty("max-height");
      contentElement.style.removeProperty("padding-bottom");
      contentElement.style.removeProperty("overflow-y");
    }

    isKeyboardAdjustedRef.current = false;
    lastKeyboardGeometryRef.current = null;
  };

  const syncKeyboardAwareModalLayout = () => {
    if (!isOpen || !isLikelyMobileBrowser()) {
      if (isKeyboardAdjustedRef.current) {
        cancelPendingReset();
        resetKeyboardAdjustedLayout();
      }
      return;
    }

    const viewport = window.visualViewport;
    const dialogElement = getDialogElement();
    const contentElement = getDialogContentElement();
    const activeElement = document.activeElement;
    const dialogInstance = dialogRef.current as unknown as
      | { refreshPosition?: () => void }
      | null;

    if (!viewport || !dialogElement || !contentElement) {
      if (isKeyboardAdjustedRef.current) {
        cancelPendingReset();
        resetKeyboardAdjustedLayout();
      }
      return;
    }

    dialogInstance?.refreshPosition?.();

    const isActiveInDialog =
      activeElement instanceof HTMLElement &&
      dialogElement.contains(activeElement) &&
      isEditableElement(activeElement);

    const viewportHeight = Math.round(viewport.height ?? window.innerHeight);
    const keyboardInset = Math.max(
      0,
      Math.round(window.innerHeight - viewport.height - viewport.offsetTop),
    );
    const keyboardFromInset = keyboardInset > KEYBOARD_THRESHOLD_PX;
    const keyboardFromScreen =
      window.screen.height - viewportHeight > KEYBOARD_THRESHOLD_PX;
    const keyboardLikelyVisible = keyboardFromInset || keyboardFromScreen;
    const isKeyboardOpen = isActiveInDialog && keyboardLikelyVisible;

    if (!isKeyboardOpen) {
      if (isKeyboardAdjustedRef.current) {
        // Defer teardown: when moving focus between two inputs in the same
        // modal, `document.activeElement` is briefly `body`. Tearing down here
        // and rebuilding on the next `focusin` is what mis-positions the iOS
        // caret. The next `syncLayout` (from `focusin`) cancels this timer.
        if (keyboardLikelyVisible && pendingResetTimerRef.current == null) {
          pendingResetTimerRef.current = window.setTimeout(() => {
            pendingResetTimerRef.current = null;
            const stillFocused =
              document.activeElement instanceof HTMLElement &&
              dialogElement.contains(document.activeElement) &&
              isEditableElement(document.activeElement);
            if (!stillFocused) {
              resetKeyboardAdjustedLayout();
              window.setTimeout(centerDialog, 0);
            }
          }, 120);
          return;
        }
        cancelPendingReset();
        resetKeyboardAdjustedLayout();
        window.setTimeout(centerDialog, 0);
      }
      return;
    }

    cancelPendingReset();
    isKeyboardAdjustedRef.current = true;

    const dialogHeader = dialogElement.querySelector<HTMLElement>(
      ".e-dlg-header-content",
    );
    const dialogFooter = dialogElement.querySelector<HTMLElement>(
      ".e-dlg-footer-content, .e-footer-content",
    );
    const dialogRect = dialogElement.getBoundingClientRect();
    const layoutViewportWidth = Math.round(window.innerWidth);
    const maxDialogWidth = Math.max(
      0,
      layoutViewportWidth - MOBILE_DIALOG_SIDE_GAP_PX * 2,
    );
    const dialogWidth =
      maxDialogWidth > 0
        ? Math.min(dialogRect.width, maxDialogWidth)
        : dialogRect.width;
    const centeredLeft = Math.round((layoutViewportWidth - dialogWidth) / 2);
    const maxLeft = Math.max(
      MOBILE_DIALOG_SIDE_GAP_PX,
      layoutViewportWidth - MOBILE_DIALOG_SIDE_GAP_PX - dialogWidth,
    );

    const dialogTop = Math.max(
      MOBILE_KEYBOARD_TOP_GAP_PX,
      Math.round(viewport.offsetTop + MOBILE_KEYBOARD_TOP_GAP_PX),
    );
    const dialogLeft = Math.min(
      maxLeft,
      Math.max(MOBILE_DIALOG_SIDE_GAP_PX, centeredLeft),
    );
    const availableDialogHeight = Math.max(
      MOBILE_MIN_DIALOG_HEIGHT_PX,
      viewportHeight - MOBILE_KEYBOARD_TOP_GAP_PX - MOBILE_KEYBOARD_BOTTOM_GAP_PX,
    );
    const contentMaxHeight = Math.max(
      MOBILE_MIN_CONTENT_HEIGHT_PX,
      availableDialogHeight -
        (dialogHeader?.offsetHeight ?? 0) -
        (dialogFooter?.offsetHeight ?? 0),
    );

    const last = lastKeyboardGeometryRef.current;
    const geometryUnchanged =
      last !== null &&
      last.dialogTop === dialogTop &&
      last.dialogLeft === dialogLeft &&
      last.availableDialogHeight === availableDialogHeight &&
      last.contentMaxHeight === contentMaxHeight;

    /**
     * Skip the style writes when nothing changed — re-asserting the same
     * `!important` values on every focusin shifts iOS WebKit's cached caret
     * position to the previously-focused input.
     */
    if (!geometryUnchanged) {
      dialogElement.style.setProperty("top", `${dialogTop}px`, "important");
      dialogElement.style.setProperty("left", `${dialogLeft}px`, "important");
      // iOS/WebKit can draw the native caret at stale coordinates when a focused
      // input lives under a transformed fixed dialog.
      dialogElement.style.setProperty("transform", "none", "important");
      dialogElement.style.setProperty("margin", "0", "important");
      dialogElement.style.setProperty("margin-top", "0", "important");
      dialogElement.style.setProperty("margin-left", "0", "important");
      dialogElement.style.setProperty("right", "auto", "important");
      dialogElement.style.setProperty("bottom", "auto", "important");
      dialogElement.style.setProperty("position", "fixed", "important");
      dialogElement.style.setProperty(
        "max-width",
        `calc(100vw - ${MOBILE_DIALOG_SIDE_GAP_PX * 2}px)`,
        "important",
      );
      dialogElement.style.setProperty(
        "max-height",
        `${availableDialogHeight}px`,
        "important",
      );

      contentElement.style.setProperty(
        "max-height",
        `${contentMaxHeight}px`,
        "important",
      );
      contentElement.style.setProperty("overflow-y", "auto", "important");
      contentElement.style.setProperty(
        "padding-bottom",
        `${MOBILE_KEYBOARD_CONTENT_BOTTOM_PADDING_PX}px`,
        "important",
      );

      lastKeyboardGeometryRef.current = {
        dialogTop,
        dialogLeft,
        availableDialogHeight,
        contentMaxHeight,
      };
    }

    if (activeElement instanceof HTMLElement && isActiveInDialog) {
      const scrollContainer = getFocusableScrollContainer(
        dialogElement,
        activeElement,
        contentElement,
      );
      FOCUS_SCROLL_RETRY_DELAYS_MS.forEach((delayMs) => {
        window.setTimeout(() => {
          if (
            document.activeElement instanceof HTMLElement &&
            document.activeElement === activeElement
          ) {
            scrollFocusedElementIntoView(scrollContainer, activeElement);
          }
        }, delayMs);
      });
    }
  };

  const centerDialog = () => {
    if (isKeyboardAdjustedRef.current) return;
    const dialogElement = getDialogElement();
    if (!dialogElement) return;
    dialogElement.style.setProperty("top", "50%", "important");
    dialogElement.style.setProperty("left", "50%", "important");
    dialogElement.style.setProperty(
      "transform",
      "translate(-50%, -50%)",
      "important",
    );
    dialogElement.style.setProperty("margin", "0", "important");
    dialogElement.style.setProperty("margin-top", "0", "important");
    dialogElement.style.setProperty("margin-left", "0", "important");
    dialogElement.style.setProperty("right", "auto", "important");
    dialogElement.style.setProperty("bottom", "auto", "important");
    dialogElement.style.setProperty("position", "fixed", "important");
  };

  // Set aria-label on close icon for accessibility when closeButtonLabel is provided
  useEffect(() => {
    if (!isOpen || !closeButtonLabel || typeof document === "undefined") return;
    const setCloseLabel = () => {
      const dialogEl = getDialogElement();
      const closeBtn = dialogEl?.querySelector(
        ".e-dlg-closeicon-btn",
      ) as HTMLElement | null;
      if (closeBtn) {
        closeBtn.setAttribute("aria-label", closeButtonLabel);
      }
    };
    setCloseLabel();
    const t = setTimeout(setCloseLabel, 100);
    return () => clearTimeout(t);
  }, [isOpen, closeButtonLabel]);

  useEffect(() => {
    const cancelFocusLayoutSync = () => {
      if (focusLayoutSyncRafRef.current != null) {
        cancelAnimationFrame(focusLayoutSyncRafRef.current);
        focusLayoutSyncRafRef.current = null;
      }
    };

    if (!isOpen) {
      cancelPendingReset();
      cancelFocusLayoutSync();
      resetKeyboardAdjustedLayout();
      return;
    }

    const syncLayout = () => {
      syncKeyboardAwareModalLayout();
    };

    const scheduleFocusLayoutSync = () => {
      cancelFocusLayoutSync();
      focusLayoutSyncRafRef.current = requestAnimationFrame(() => {
        focusLayoutSyncRafRef.current = null;
        syncKeyboardAwareModalLayout();
      });
    };

    syncLayout();
    window.visualViewport?.addEventListener("resize", syncLayout);
    window.visualViewport?.addEventListener("scroll", syncLayout);
    window.addEventListener("orientationchange", syncLayout);
    document.addEventListener("focusin", scheduleFocusLayoutSync);
    document.addEventListener("focusout", scheduleFocusLayoutSync);

    return () => {
      cancelFocusLayoutSync();
      window.visualViewport?.removeEventListener("resize", syncLayout);
      window.visualViewport?.removeEventListener("scroll", syncLayout);
      window.removeEventListener("orientationchange", syncLayout);
      document.removeEventListener("focusin", scheduleFocusLayoutSync);
      document.removeEventListener("focusout", scheduleFocusLayoutSync);
      cancelPendingReset();
      resetKeyboardAdjustedLayout();
    };
  }, [isOpen]);

  const overlayClickHandlerRef = useRef<(() => void) | null>(null);
  const boundOverlayRef = useRef<HTMLElement | null>(null);

  // Force center positioning and overlay click handler after dialog is opened
  useEffect(() => {
    if (!isOpen) return;

    setTimeout(centerDialog, 0);
    setTimeout(centerDialog, 50);
    setTimeout(centerDialog, 100);

    const attachOverlayClick = () => {
      const overlay = getOwnOverlay();
      if (!overlay || !closeOnBackdropClick) return;
      // Already bound for this exact element
      if (boundOverlayRef.current === overlay) return;
      // Cleanup any previously bound overlay before rebinding
      if (boundOverlayRef.current && overlayClickHandlerRef.current) {
        boundOverlayRef.current.removeEventListener(
          "click",
          overlayClickHandlerRef.current,
        );
      }
      const handler = () => {
        onClose();
      };
      overlayClickHandlerRef.current = handler;
      boundOverlayRef.current = overlay;
      overlay.addEventListener("click", handler);
    };

    const t1 = setTimeout(attachOverlayClick, 50);
    const t2 = setTimeout(attachOverlayClick, 200);

    /**
     * Observe the dialog's own container instead of the entire document.body.
     * Body-wide observation re-fired on every Syncfusion popup mount (combo,
     * datepicker, etc.) and made nested modals more likely to clobber each
     * other's centering and overlay binding.
     */
    const dialogEl = getDialogElement();
    const observerTarget = dialogEl?.parentElement ?? null;
    let observer: MutationObserver | null = null;
    if (observerTarget) {
      observer = new MutationObserver(() => {
        centerDialog();
        attachOverlayClick();
      });
      observer.observe(observerTarget, { childList: true, subtree: false });
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      observer?.disconnect();
      if (boundOverlayRef.current && overlayClickHandlerRef.current) {
        boundOverlayRef.current.removeEventListener(
          "click",
          overlayClickHandlerRef.current,
        );
      }
      boundOverlayRef.current = null;
      overlayClickHandlerRef.current = null;
    };
  }, [isOpen, closeOnBackdropClick, onClose]);

  const handleCreated = () => {
    setTimeout(centerDialog, 10);
  };

  const handleOpen = () => {
    setTimeout(centerDialog, 10);
    setTimeout(syncKeyboardAwareModalLayout, 20);
  };

  const handleBeforeClose = (args: any) => {
    // Prevent closing if closeOnBackdropClick is false and the close was triggered by backdrop click
    if (!closeOnBackdropClick && args.event) {
      const target = args.event.target as HTMLElement;
      if (
        target?.classList.contains("e-dlg-overlay") ||
        target?.classList.contains("e-overlay")
      ) {
        args.cancel = true;
      }
    }
    // Don't prevent closing if the event came from a button click inside the footer
    if (args.event) {
      const target = args.event.target as HTMLElement;
      // Check if click is from a button or inside the footer area
      if (
        target?.closest("button") ||
        target?.closest(".e-btn") ||
        target?.tagName === "BUTTON"
      ) {
        return;
      }
    }
  };

  const handleOverlayClick = () => {
    if (closeOnBackdropClick) {
      onClose();
    }
  };

  return (
    <>
      <style>{`
        .e-dialog.custom-modal-dialog,
        .e-dialog.custom-modal-dialog.e-dialog,
        body .e-dialog.custom-modal-dialog,
        body .e-dialog.custom-modal-dialog.e-dialog {
          border-radius: 8px !important;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04) !important;
          top: 50% !important;
          left: 50% !important;
          transform: translate(-50%, -50%) !important;
          margin: 0 !important;
          margin-top: 0 !important;
          margin-left: 0 !important;
          margin-right: 0 !important;
          margin-bottom: 0 !important;
          position: fixed !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-header {
            padding-top: 0 !important;
            padding-left: 0px !important;
            padding-right: 0px !important;
            font-size: var(--font-size-modal-title, 18px) !important;
            font-weight: 600 !important;
            line-height: var(--line-height-modal-title, 28px) !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-closeicon-btn {
            float: ${isRTL ? "left" : "right"} !important;
      }
        .e-dialog.custom-modal-dialog .e-dlg-header-content {
          font-size: var(--font-size-modal-title, 18px) !important;
          font-weight: 600 !important;
          line-height: var(--line-height-modal-title, 28px) !important;
          color: var(--color-text-primary) !important;
          padding: 16px !important;
        }
        .e-dialog.custom-modal-dialog .e-icon-dlg-close {
          color: #9CA3AF !important;
          font-size: 16px !important;
          width: 16px !important;
          height: 16px !important;
        }
        .e-dialog.custom-modal-dialog .e-icon-dlg-close:hover {
          color: var(--color-text-secondary) !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-content {
          padding: 16px !important;
          max-height: 70vh !important;
          overflow-y: auto !important;
          pointer-events: auto !important;
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-content::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
        /* Add Service/Product: solid white shell (Syncfusion default can read as gray/transparent) */
        .e-dialog.custom-modal-dialog.add-service-product-modal,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-header,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-header-content,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-content,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-footer,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-footer-content {
          background-color: #ffffff !important;
        }
        /* Body z-index 20 so in-dialog popups paint above the bar; footer is raised separately so Save/Cancel stay clickable. */
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-content {
          position: relative !important;
          z-index: 20 !important;
          overflow: visible !important;
          overflow-y: visible !important;
        }
        /* Footer above content (z-index 20): avoids hit targets from the body stealing footer clicks. */
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-footer-content,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-footer-content {
          position: relative !important;
          z-index: 30 !important;
        }
        /* Add tag: suggestions render in a body portal; keep dialog body from scrolling for overflow */
        .e-dialog.custom-modal-dialog.add-tag-modal .e-dlg-content {
          overflow: visible !important;
          overflow-y: visible !important;
          max-height: none !important;
        }
        .e-dialog.custom-modal-dialog.visit-details-modal .e-dlg-content {
          max-height: none !important;
          overflow: hidden !important;
          overflow-y: hidden !important;
        }
        /*
         * Add contact: cap dialog height; form scrolls; footer (native Cancel/Save) stays fixed below.
         */
        .e-dialog.e-popup.e-popup-open.custom-modal-dialog.add-contact-modal-dialog,
        .e-dialog.custom-modal-dialog.add-contact-modal-dialog {
          height: auto !important;
          max-height: min(90dvh, 720px) !important;
          min-height: 0 !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
        }
        .e-dialog.custom-modal-dialog.add-contact-modal-dialog .e-dlg-header-content {
          flex-shrink: 0 !important;
        }
        .e-dialog.custom-modal-dialog.add-contact-modal-dialog .e-dlg-content {
          flex: 1 1 auto !important;
          min-height: 0 !important;
          max-height: none !important;
          overflow: hidden !important;
          overflow-y: hidden !important;
          display: flex !important;
          flex-direction: column !important;
          padding: 0 !important;
          -webkit-overflow-scrolling: touch !important;
        }
        .e-dialog.custom-modal-dialog.add-contact-modal-dialog .e-dlg-content > div {
          display: flex !important;
          flex: 1 1 auto !important;
          min-height: 0 !important;
          flex-direction: column !important;
          overflow: hidden !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        .e-dialog.custom-modal-dialog.add-contact-modal-dialog .add-contact-modal-scroll {
          flex: 1 1 auto !important;
          min-height: 0 !important;
          overflow-x: hidden !important;
          overflow-y: auto !important;
          overscroll-behavior: contain !important;
          scrollbar-width: thin !important;
          -ms-overflow-style: auto !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        /* Footer row: horizontal inset only; scroll track stays flush to dialog edge. */
        .e-dialog.custom-modal-dialog.add-contact-modal-dialog
          .e-dlg-content
          > div
          > div:nth-child(2) {
          padding-left: 16px !important;
          padding-right: 16px !important;
          padding-bottom: 16px !important;
        }
        .e-dialog.custom-modal-dialog.add-contact-modal-dialog
          .add-contact-modal-scroll::-webkit-scrollbar {
          width: 8px !important;
        }
        .e-dialog.custom-modal-dialog.add-contact-modal-dialog
          .add-contact-modal-scroll::-webkit-scrollbar-thumb {
          background-color: #d1d5db !important;
          border-radius: 9999px !important;
        }
        /*
         * Add / edit visit: cap height (not full viewport); short forms stay compact, long forms
         * scroll inside .e-dlg-content. Flex + min-height:0 keeps the body as the scroll region.
         */
        .e-dialog.e-popup.e-popup-open.custom-modal-dialog.add-visit-modal,
        .e-dialog.custom-modal-dialog.add-visit-modal {
          height: auto !important;
          max-height: min(90dvh, 720px) !important;
          min-height: 0 !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
        }
        .e-dialog.custom-modal-dialog.add-visit-modal .e-dlg-header-content,
        .e-dialog.custom-modal-dialog.add-visit-modal .e-footer-content {
          flex-shrink: 0 !important;
        }
        .e-dialog.custom-modal-dialog.add-visit-modal .e-dlg-content {
          flex: 1 1 auto !important;
          min-height: 0 !important;
          max-height: none !important;
          overflow-y: auto !important;
          overflow-x: hidden !important;
          -webkit-overflow-scrolling: touch !important;
          scrollbar-width: thin !important;
          -ms-overflow-style: auto !important;
        }
        .e-dialog.custom-modal-dialog.add-visit-modal .e-dlg-content::-webkit-scrollbar {
          display: block !important;
          width: 8px !important;
          height: 0 !important;
        }
        /*
         * New custom field: outer .e-dlg-content must not scroll as a block — keep header + action row
         * visible; only the inner form region scrolls.
         */
        .e-dialog.e-popup.e-popup-open.custom-modal-dialog.new-custom-field-modal,
        .e-dialog.custom-modal-dialog.new-custom-field-modal {
          max-height: min(90vh, 700px) !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
          min-height: 0 !important;
        }
        .e-dialog.custom-modal-dialog.new-custom-field-modal .e-dlg-header,
        .e-dialog.custom-modal-dialog.new-custom-field-modal .e-dlg-header-content {
          flex-shrink: 0 !important;
        }
        .e-dialog.custom-modal-dialog.new-custom-field-modal .e-dlg-content {
          display: flex !important;
          flex-direction: column !important;
          flex: 1 1 auto !important;
          min-height: 0 !important;
          max-height: none !important;
          overflow: hidden !important;
          overflow-y: hidden !important;
          -webkit-overflow-scrolling: auto !important;
          /* Scrollbar on inner region flush with dialog edge (no 16px content inset). */
          padding: 0 !important;
        }
        .e-dialog.custom-modal-dialog.new-custom-field-modal .e-dlg-content > div {
          display: flex !important;
          flex: 1 1 auto !important;
          min-height: 0 !important;
          flex-direction: column !important;
          overflow: hidden !important;
        }
        /*
         * Add / edit product & service (settings): body scroll flush with dialog edge.
         */
        .e-dialog.e-popup.e-popup-open.custom-modal-dialog.add-product-service-settings-modal,
        .e-dialog.custom-modal-dialog.add-product-service-settings-modal {
          max-height: min(90vh, 720px) !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
          min-height: 0 !important;
        }
        .e-dialog.custom-modal-dialog.add-product-service-settings-modal .e-dlg-header,
        .e-dialog.custom-modal-dialog.add-product-service-settings-modal .e-dlg-header-content {
          flex-shrink: 0 !important;
        }
        .e-dialog.custom-modal-dialog.add-product-service-settings-modal .e-dlg-content {
          display: flex !important;
          flex-direction: column !important;
          flex: 1 1 auto !important;
          min-height: 0 !important;
          max-height: none !important;
          overflow: hidden !important;
          overflow-y: hidden !important;
          -webkit-overflow-scrolling: auto !important;
          padding: 0 !important;
        }
        .e-dialog.custom-modal-dialog.add-product-service-settings-modal .e-dlg-content > div {
          display: flex !important;
          flex: 1 1 auto !important;
          min-height: 0 !important;
          flex-direction: column !important;
          overflow: hidden !important;
        }
          .e-dialog .e-footer-content {
            text-align: ${!isRTL ? "right" : "left"} !important;
}
        .e-dialog.custom-modal-dialog .e-dlg-footer-content {
          padding: 16px !important;
          border-top: 1px solid #E5E7EB !important;
          display: flex !important;
          justify-content: flex-end !important;
          gap: 12px !important;
          pointer-events: auto !important;
          z-index: 10 !important;
          position: relative !important;
        }

        .e-dialog.custom-modal-dialog .e-footer-content .e-btn.e-primary {
          margin-left: 0 !important;
          border: 1px solid #000000 !important;
          background: #000000 !important;
          color: #ffffff !important;
        }
        .e-dialog.custom-modal-dialog .e-footer-content .e-btn.e-primary:disabled {
          opacity: 0.5 !important;
          cursor: not-allowed !important;
        }
        /* Scope to Syncfusion modal dialog only. Global .e-dlg-overlay breaks mobile
           DatePicker/TimePicker: they reuse the same class inside *-mob-popup-wrap with a
           low z-index; !important here was painting the scrim above the picker. */
        .e-dlg-container .e-overlay,
        .e-dlg-container .e-dlg-overlay {
          background-color: rgba(0, 0, 0, 0.5) !important;
          z-index: 999998 !important;
          cursor: pointer !important;
          pointer-events: auto !important;
        }
        .e-dialog.custom-modal-dialog {
          z-index: 999999 !important;
        }
      `}</style>

      <DialogComponent
        ref={dialogRef}
        visible={isOpen}
        width={maxWidth}
        height={height}
        header={title}
        showCloseIcon={true}
        closeOnEscape={true}
        isModal={true}
        allowDragging={false}
        close={onClose}
        overlayClick={handleOverlayClick}
        buttons={footer ? undefined : buttons}
        beforeClose={handleBeforeClose}
        created={handleCreated}
        open={handleOpen}
        cssClass={cssClass}
        target={dialogTarget}
        position={{ X: "center", Y: "center" }}
      >
        <div className={`${contentClassName}`}>
          {children}
          {footer != null && (
            <div className="mt-4 shrink-0 border-t border-[#E5E7EB] pt-4 flex justify-end gap-3">
              {footer}
            </div>
          )}
        </div>
      </DialogComponent>
    </>
  );
}
