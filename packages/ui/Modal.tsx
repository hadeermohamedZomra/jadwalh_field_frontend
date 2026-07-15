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
  /**
   * Custom className for the modal container.
   * For a fixed header/footer with scrollable body, add `modal-scroll-layout` and
   * wrap children in `<div className="modal-scroll-body">` (optional `modal-scroll-body-x`).
   */
  className?: string;
  /** Custom className for the content area */
  contentClassName?: string;
  /** Buttons for the modal */
  buttons?: ButtonPropsModel[];
  /** Accessible label for the close icon button (e.g. "Close" / "إغلاق") */
  closeButtonLabel?: string;
}

/**
 * Margins applied when scrolling the focused input into the visible portion
 * of the modal so the keyboard never crops the field the user is typing in.
 */
const FOCUS_TOP_MARGIN_PX = 24;
const FOCUS_BOTTOM_MARGIN_PX = 24;
/**
 * Tall textareas should not be scrolled fully into view — only keep the top
 * portion visible so focusing a message field doesn't jump the modal wildly.
 */
const TEXTAREA_FOCUS_VISIBLE_PX = 140;
/**
 * iOS Safari may report the final `visualViewport.height` a beat after
 * `focusin` fires, so we retry the scroll a couple of times.
 */
const FOCUS_SCROLL_RETRY_DELAYS_MS = [0, 120, 260, 500];

function isEditableElement(element: Element | null) {
  if (!(element instanceof HTMLElement)) return false;
  const tagName = element.tagName.toLowerCase();
  if (element.isContentEditable) return true;
  if (tagName === "textarea" || tagName === "select") return true;
  if (tagName === "input") {
    const type = (element as HTMLInputElement).type?.toLowerCase() ?? "text";
    // Toggles and non-text inputs should not trigger keyboard scroll-into-view.
    if (
      type === "checkbox" ||
      type === "radio" ||
      type === "button" ||
      type === "submit" ||
      type === "reset" ||
      type === "file" ||
      type === "hidden"
    ) {
      return false;
    }
    return true;
  }
  if (
    element.getAttribute("role") === "checkbox" ||
    element.getAttribute("role") === "radio" ||
    element.classList.contains("e-check") ||
    element.closest(".e-checkbox-wrapper, .syncfusion-checkbox-wrapper")
  ) {
    return false;
  }
  return false;
}

function getScrollFocusRect(
  scrollTarget: HTMLElement,
  focusedElement: HTMLElement,
): DOMRect {
  const rect = scrollTarget.getBoundingClientRect();
  const focusingTextarea =
    focusedElement.tagName === "TEXTAREA" &&
    (scrollTarget === focusedElement || scrollTarget.contains(focusedElement));
  if (focusingTextarea && rect.height > TEXTAREA_FOCUS_VISIBLE_PX) {
    return new DOMRect(rect.x, rect.y, rect.width, TEXTAREA_FOCUS_VISIBLE_PX);
  }
  return rect;
}

/**
 * Scroll the focused element into the *visible* viewport (the area not
 * covered by the keyboard). We scroll the nearest scrollable ancestor inside
 * the modal so the modal itself doesn't have to move.
 */
function scrollFocusedElementIntoVisibleViewport(
  scrollContainer: HTMLElement,
  focusedElement: HTMLElement,
) {
  const containerRect = scrollContainer.getBoundingClientRect();
  // Prefer a marked field wrapper (e.g. email chips) so the whole control
  // stays visible, not only the caret/input at the end of a wrapped row.
  const scrollTarget =
    focusedElement.closest<HTMLElement>("[data-keyboard-scroll-target]") ??
    focusedElement;
  const focusedRect = getScrollFocusRect(scrollTarget, focusedElement);

  // Bound the visible region by both the scroll container and the visual
  // viewport (i.e. the part of the page actually shown above the keyboard).
  const vv = window.visualViewport;
  const visibleTop = vv ? vv.offsetTop : 0;
  const visibleBottom = vv
    ? vv.offsetTop + vv.height
    : window.innerHeight;

  const topBound = Math.max(containerRect.top, visibleTop) + FOCUS_TOP_MARGIN_PX;
  const bottomBound =
    Math.min(containerRect.bottom, visibleBottom) - FOCUS_BOTTOM_MARGIN_PX;

  if (bottomBound <= topBound) return;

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
  const disableFocusScroll = cssClass.includes("modal-no-focus-scroll");

  const dialogRef = useRef<DialogComponent>(null);
  /** rAF id used to coalesce focus-driven scroll-into-view work. */
  const focusScrollRafRef = useRef<number | null>(null);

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

  /**
   * Scroll the currently-focused input inside this dialog into the visible
   * viewport (the part above the keyboard). The modal itself never moves —
   * it is sized and centered purely via CSS using the `--app-viewport-height`
   * variable maintained by `ViewportHeightSync`. The only job of this
   * function is to make sure the field the user is typing in is not hidden
   * by the keyboard.
   */
  const scrollFocusedInputIntoView = () => {
    if (disableFocusScroll) return;
    if (!isOpen) return;
    const dialogElement = getDialogElement();
    const contentElement = getDialogContentElement();
    if (!dialogElement || !contentElement) return;

    const activeElement = document.activeElement;
    if (
      !(activeElement instanceof HTMLElement) ||
      !dialogElement.contains(activeElement) ||
      !isEditableElement(activeElement)
    ) {
      return;
    }

    const scrollContainer = getFocusableScrollContainer(
      dialogElement,
      activeElement,
      contentElement,
    );

    // iOS Safari may report a stale `visualViewport.height` for a few frames
    // after `focusin`. Retry on a small ladder so the final scroll uses the
    // post-keyboard viewport.
    FOCUS_SCROLL_RETRY_DELAYS_MS.forEach((delayMs) => {
      window.setTimeout(() => {
        if (document.activeElement === activeElement) {
          scrollFocusedElementIntoVisibleViewport(scrollContainer, activeElement);
        }
      }, delayMs);
    });
  };

  /**
   * Anchor the dialog at the default centered position. Vertical centering is
   * keyboard-aware via the `top: calc(var(--app-viewport-height,100vh) / 2)`
   * rule in the inline `<style>` block below — when the keyboard opens,
   * `ViewportHeightSync` shrinks `--app-viewport-height` and the modal
   * re-centers + caps its height automatically. We only set inline styles
   * here because Syncfusion's internal `refreshPosition` writes inline
   * `top:50%/left:50%` and we want to make sure both axes get re-applied
   * after Syncfusion runs.
   */
  const centerDialog = () => {
    const dialogElement = getDialogElement();
    if (!dialogElement) return;
    dialogElement.style.setProperty(
      "top",
      "calc(var(--app-viewport-height, 100vh) / 2)",
      "important",
    );
    dialogElement.style.setProperty("left", "50%", "important");
    dialogElement.style.setProperty(
      "transform",
      "translate(-50%, -50%)",
      "important",
    );
    dialogElement.style.setProperty("margin", "0", "important");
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
    const cancelFocusScroll = () => {
      if (focusScrollRafRef.current != null) {
        cancelAnimationFrame(focusScrollRafRef.current);
        focusScrollRafRef.current = null;
      }
    };

    if (!isOpen || disableFocusScroll) {
      cancelFocusScroll();
      return;
    }

    const scheduleScroll = () => {
      cancelFocusScroll();
      focusScrollRafRef.current = requestAnimationFrame(() => {
        focusScrollRafRef.current = null;
        scrollFocusedInputIntoView();
      });
    };

    // Run once after open so any input pre-focused by the form is brought
    // into view, then react to keyboard show/hide and focus moves between
    // inputs in the same modal.
    scheduleScroll();
    window.visualViewport?.addEventListener("resize", scheduleScroll);
    window.visualViewport?.addEventListener("scroll", scheduleScroll);
    window.addEventListener("orientationchange", scheduleScroll);
    document.addEventListener("focusin", scheduleScroll);

    return () => {
      cancelFocusScroll();
      window.visualViewport?.removeEventListener("resize", scheduleScroll);
      window.visualViewport?.removeEventListener("scroll", scheduleScroll);
      window.removeEventListener("orientationchange", scheduleScroll);
      document.removeEventListener("focusin", scheduleScroll);
    };
  }, [isOpen, disableFocusScroll]);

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
    if (!disableFocusScroll) {
      setTimeout(scrollFocusedInputIntoView, 60);
    }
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
          /*
           * Center the dialog inside the *visible* viewport rather than the
           * full layout viewport. \`--app-viewport-height\` is maintained by
           * ViewportHeightSync on iOS (where Safari does not natively shrink
           * vh when the keyboard opens) and falls back to 100vh elsewhere,
           * where the browser already shrinks the layout viewport when the
           * virtual keyboard appears. The dialog therefore stays centered
           * above the keyboard without any JS reposition.
           */
          top: calc(var(--app-viewport-height, 100vh) / 2) !important;
          left: 50% !important;
          transform: translate(-50%, -50%) !important;
          margin: 0 !important;
          margin-top: 0 !important;
          margin-left: 0 !important;
          margin-right: 0 !important;
          margin-bottom: 0 !important;
          position: fixed !important;
          /*
           * Cap height to the visible viewport (minus a small inset) so the
           * modal never extends behind the keyboard. The content area is
           * scrollable, so anything that doesn't fit can be scrolled to —
           * including the focused input (handled in scrollFocusedInputIntoView).
           */
          max-height: min(720px, calc(var(--app-viewport-height, 100vh) - 24px)) !important;
          max-width: calc(100vw - 24px) !important;
          transition: top 200ms ease-out, max-height 200ms ease-out;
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
          border-bottom: 1px solid #E5E7EB !important;
          background-color: #ffffff !important;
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
          /*
           * Match the dialog's keyboard-aware max-height, minus a rough
           * allowance for header + footer. The dialog's outer max-height
           * (above) is the hard upper bound; this just ensures the content
           * region uses overflow-y: auto when the form is taller than the
           * visible viewport.
           */
          max-height: calc(min(720px, var(--app-viewport-height, 100vh) - 24px) - 132px) !important;
          overflow-y: auto !important;
          pointer-events: auto !important;
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
          -webkit-overflow-scrolling: touch !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-content::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
        /* Add Service/Product + text-only: solid white shell (Syncfusion default can read as gray/transparent) */
        .e-dialog.custom-modal-dialog.add-service-product-modal,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-header,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-header-content,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-content,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-footer,
        .e-dialog.custom-modal-dialog.add-service-product-modal .e-dlg-footer-content,
        .e-dialog.custom-modal-dialog.add-text-only-line-modal,
        .e-dialog.custom-modal-dialog.add-text-only-line-modal .e-dlg-header,
        .e-dialog.custom-modal-dialog.add-text-only-line-modal .e-dlg-header-content,
        .e-dialog.custom-modal-dialog.add-text-only-line-modal .e-dlg-content,
        .e-dialog.custom-modal-dialog.add-text-only-line-modal .e-dlg-footer,
        .e-dialog.custom-modal-dialog.add-text-only-line-modal .e-dlg-footer-content {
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
         * Generic scroll layout: add modal-scroll-layout on Modal and wrap
         * children in a div.modal-scroll-body. Footer stays fixed.
         * Optional modal-scroll-body-x enables horizontal overflow (wide tables).
         */
        .e-dialog.e-popup.e-popup-open.custom-modal-dialog.modal-scroll-layout,
        .e-dialog.custom-modal-dialog.modal-scroll-layout {
          height: auto !important;
          /*
           * Use --app-viewport-height (not 90dvh): on iOS, dvh does not shrink
           * when the virtual keyboard opens, so the dialog would extend behind
           * the keyboard and push the focused field (e.g. send-invoice To)
           * above the visible viewport.
           */
          max-height: min(720px, calc(var(--app-viewport-height, 100vh) - 24px)) !important;
          min-height: 0 !important;
          display: flex !important;
          flex-direction: column !important;
          overflow: hidden !important;
        }
        .e-dialog.custom-modal-dialog.modal-scroll-layout .e-dlg-header-content {
          flex-shrink: 0 !important;
        }
        .e-dialog.custom-modal-dialog.modal-scroll-layout .e-dlg-content {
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
        .e-dialog.custom-modal-dialog.modal-scroll-layout .e-dlg-content > div {
          display: flex !important;
          flex: 1 1 auto !important;
          min-height: 0 !important;
          flex-direction: column !important;
          overflow: hidden !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        .e-dialog.custom-modal-dialog.modal-scroll-layout .modal-scroll-body {
          flex: 1 1 auto !important;
          min-height: 0 !important;
          overflow-x: hidden !important;
          overflow-y: auto !important;
          overscroll-behavior: contain !important;
          scrollbar-width: thin !important;
          -ms-overflow-style: auto !important;
          margin: 0 !important;
        }
        .e-dialog.custom-modal-dialog.modal-scroll-layout .modal-scroll-body-x {
          overflow-x: auto !important;
        }
        .e-dialog.custom-modal-dialog.modal-scroll-layout
          .modal-scroll-body::-webkit-scrollbar {
          display: block !important;
          width: 8px !important;
          height: 0 !important;
        }
        .e-dialog.custom-modal-dialog.modal-scroll-layout
          .modal-scroll-body::-webkit-scrollbar-thumb {
          background-color: #d1d5db !important;
          border-radius: 9999px !important;
        }
        .e-dialog.custom-modal-dialog.modal-scroll-layout
          .modal-scroll-footer {
          flex-shrink: 0 !important;
          margin-top: 0 !important;
          padding: 16px !important;
          border-top: 1px solid #e5e7eb !important;
        }
        /*
         * Select jobs to invoice: fixed shell height so expanding visit rows
         * scroll inside the body instead of growing the dialog (re-center jump).
         */
        .e-dialog.e-popup.e-popup-open.custom-modal-dialog.select-jobs-to-invoice-modal,
        .e-dialog.custom-modal-dialog.select-jobs-to-invoice-modal {
          height: min(720px, calc(var(--app-viewport-height, 100vh) - 24px)) !important;
        }
        /*
         * Add / edit visit: cap height (not full viewport); short forms stay compact, long forms
         * scroll inside .e-dlg-content. Flex + min-height:0 keeps the body as the scroll region.
         */
        .e-dialog.e-popup.e-popup-open.custom-modal-dialog.add-visit-modal,
        .e-dialog.custom-modal-dialog.add-visit-modal {
          height: auto !important;
          max-height: min(720px, calc(var(--app-viewport-height, 100vh) - 24px)) !important;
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
          max-height: min(700px, calc(var(--app-viewport-height, 100vh) - 24px)) !important;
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
          max-height: min(720px, calc(var(--app-viewport-height, 100vh) - 24px)) !important;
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
            <div className="modal-scroll-footer shrink-0 border-t border-[#E5E7EB] px-4 py-4 flex justify-end gap-3">
              {footer}
            </div>
          )}
        </div>
      </DialogComponent>
    </>
  );
}
