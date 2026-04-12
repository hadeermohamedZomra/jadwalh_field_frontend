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

  // Set aria-label on close icon for accessibility when closeButtonLabel is provided
  useEffect(() => {
    if (!isOpen || !closeButtonLabel || typeof document === "undefined") return;
    const setCloseLabel = () => {
      const closeBtn = document.querySelector(
        ".e-dialog.custom-modal-dialog .e-dlg-closeicon-btn",
      ) as HTMLElement;
      if (closeBtn) {
        closeBtn.setAttribute("aria-label", closeButtonLabel);
      }
    };
    setCloseLabel();
    const t = setTimeout(setCloseLabel, 100);
    return () => clearTimeout(t);
  }, [isOpen, closeButtonLabel]);

  const overlayClickHandlerRef = useRef<(() => void) | null>(null);

  // Force center positioning, button styles, and overlay click handler after dialog is opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(centerDialog, 0);
      setTimeout(centerDialog, 50);
      setTimeout(centerDialog, 100);

      const attachOverlayClick = () => {
        const overlay = document.querySelector(".e-dlg-overlay") as HTMLElement;
        if (
          overlay &&
          closeOnBackdropClick &&
          !overlay.dataset.modalOverlayBound
        ) {
          overlay.dataset.modalOverlayBound = "true";
          const handler = () => {
            onClose();
          };
          overlayClickHandlerRef.current = handler;
          overlay.addEventListener("click", handler);
        }
      };

      const t1 = setTimeout(attachOverlayClick, 50);
      const t2 = setTimeout(attachOverlayClick, 200);

      const observer = new MutationObserver(() => {
        centerDialog();
        attachOverlayClick();
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        observer.disconnect();
        const overlay = document.querySelector(".e-dlg-overlay") as HTMLElement;
        if (overlay && overlayClickHandlerRef.current) {
          overlay.removeEventListener("click", overlayClickHandlerRef.current);
          overlayClickHandlerRef.current = null;
          delete overlay.dataset.modalOverlayBound;
        }
      };
    }
  }, [isOpen, closeOnBackdropClick, onClose]);

  const centerDialog = () => {
    // Find the dialog element in the DOM - try multiple selectors
    let dialogElement = document.querySelector(
      ".e-dialog.custom-modal-dialog",
    ) as HTMLElement;
    if (!dialogElement) {
      dialogElement = document.querySelector(".e-dialog") as HTMLElement;
    }
    if (dialogElement) {
      // Use setProperty with important flag to override inline styles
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
      dialogElement.style.setProperty("position", "fixed", "important");
    }
  };

  const handleCreated = () => {
    setTimeout(centerDialog, 10);
  };

  const handleOpen = () => {
    setTimeout(centerDialog, 10);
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
            font-size: 16px !important;
            font-weight: 600 !important;
            line-height: 24px !important;
        }
        .e-dialog.custom-modal-dialog .e-dlg-closeicon-btn {
            float: ${isRTL ? "left" : "right"} !important;
      }
        .e-dialog.custom-modal-dialog .e-dlg-header-content {
          font-size: 16px !important;
          font-weight: 600 !important;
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
        target="body"
        position={{ X: "center", Y: "center" }}
      >
        <div className={`${contentClassName}`}>
          {children}
          {footer != null && (
            <div className="mt-4 pt-4 border-t border-[#E5E7EB] flex justify-end gap-3">
              {footer}
            </div>
          )}
        </div>
      </DialogComponent>
    </>
  );
}
