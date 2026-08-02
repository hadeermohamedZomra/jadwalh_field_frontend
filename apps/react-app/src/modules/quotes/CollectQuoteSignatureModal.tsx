import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { Modal } from "@jadwalh-field/ui";
import { SignatureComponent } from "@syncfusion/ej2-react-inputs";
import { useCollectQuoteSignatureMutation } from "@/services/quote-service";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { base64ToPngFile, isSignatureEmpty } from "./signature-utils";

const PRIMARY = "#000000";

const padShellClass =
  "relative h-[84px] w-full overflow-hidden rounded-lg border border-[#D1D5DB] bg-white";
const clearBtnClass =
  "absolute end-2 top-[6px] z-10 cursor-pointer rounded border border-[#D1D5DB] bg-white px-1.5 py-0.5 text-[11px] text-[#6B7280] hover:bg-gray-50";
const dashedLineClass =
  "pointer-events-none absolute inset-x-3 bottom-[22px] border-t border-dashed border-[#D1D5DB]";
const padHintClass =
  "pointer-events-none absolute bottom-[6px] left-1/2 z-[1] -translate-x-1/2 whitespace-nowrap text-center text-[11px] text-[#9CA3AF]";

function refreshSignaturePad(signature: SignatureComponent | null | undefined) {
  signature?.refresh();
}

/** Syncfusion defaults canvas to 300×150; refresh once the modal pad has real layout. */
function useSignaturePadLayout(
  signatureRef: RefObject<SignatureComponent | null>,
  containerRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    if (!enabled) return;

    const refresh = () => refreshSignaturePad(signatureRef.current);
    const timers = [0, 50, 150, 300].map((ms) => window.setTimeout(refresh, ms));

    const container = containerRef.current;
    const observer =
      container && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => refresh())
        : null;
    if (container) observer?.observe(container);

    return () => {
      timers.forEach(clearTimeout);
      observer?.disconnect();
    };
  }, [containerRef, enabled, signatureRef]);
}

function SignaturePadShell({
  containerRef,
  showClear,
  showHint,
  hint,
  onClear,
  clearLabel,
  children,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  showClear?: boolean;
  showHint?: boolean;
  hint?: string;
  onClear?: () => void;
  clearLabel?: string;
  children: ReactNode;
}) {
  return (
    <div ref={containerRef} className={padShellClass}>
      <div className="quote-collect-signature-pad absolute inset-0 z-0">
        {children}
      </div>
      {showClear && onClear ? (
        <button type="button" onClick={onClear} className={clearBtnClass}>
          {clearLabel}
        </button>
      ) : null}
      <div className={dashedLineClass} />
      {showHint && hint ? <span className={padHintClass}>{hint}</span> : null}
    </div>
  );
}

export interface CollectQuoteSignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  quoteId: number;
}

export function CollectQuoteSignatureModal({
  isOpen,
  onClose,
  quoteId,
}: CollectQuoteSignatureModalProps) {
  const intl = useIntl();
  const collectMutation = useCollectQuoteSignatureMutation();
  const signatureRef = useRef<SignatureComponent>(null);
  const drawPadContainerRef = useRef<HTMLDivElement>(null);
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);

  useSignaturePadLayout(signatureRef, drawPadContainerRef, isOpen);

  const handleSignatureCreated = useCallback(() => {
    window.setTimeout(() => refreshSignaturePad(signatureRef.current), 0);
  }, []);

  const resetState = useCallback(() => {
    setHasDrawnSignature(false);
    signatureRef.current?.clear();
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetState();
    }
  }, [isOpen, resetState]);

  const handleClose = useCallback(() => {
    if (collectMutation.isPending) return;
    onClose();
  }, [collectMutation.isPending, onClose]);

  const handleClear = useCallback(() => {
    signatureRef.current?.clear();
    setHasDrawnSignature(false);
  }, []);

  const handleSignatureChange = useCallback(() => {
    setHasDrawnSignature(!isSignatureEmpty(signatureRef.current));
  }, []);

  const resolveSignatureFile = useCallback((): File | null => {
    const signature = signatureRef.current;
    if (!signature || isSignatureEmpty(signature)) {
      return null;
    }
    const base64 = signature.getSignature("Png");
    if (!base64) return null;
    return base64ToPngFile(base64);
  }, []);

  const isSaveDisabled = collectMutation.isPending || !hasDrawnSignature;

  const handleSave = useCallback(() => {
    if (collectMutation.isPending || !hasDrawnSignature) {
      if (!hasDrawnSignature) {
        toast.error(
          intl.formatMessage({ id: "quotes.detail.collectSignatureRequired" }),
        );
      }
      return;
    }

    let signatureFile: File | null = null;
    try {
      signatureFile = resolveSignatureFile();
    } catch {
      toast.error(
        intl.formatMessage({ id: "quotes.detail.collectSignatureError" }),
      );
      return;
    }

    if (!signatureFile) {
      toast.error(
        intl.formatMessage({ id: "quotes.detail.collectSignatureRequired" }),
      );
      return;
    }

    collectMutation.mutate(
      { quoteId, signatureFile },
      {
        onSuccess: () => {
          toast.success(
            intl.formatMessage({ id: "quotes.detail.collectSignatureSuccess" }),
          );
          onClose();
        },
        onError: (error: unknown) => {
          toast.error(
            getBackendErrorMessage(error) ||
              intl.formatMessage({ id: "quotes.detail.collectSignatureError" }),
          );
        },
      },
    );
  }, [
    collectMutation,
    hasDrawnSignature,
    intl,
    onClose,
    quoteId,
    resolveSignatureFile,
  ]);

  const footerButtons = useMemo(
    () => [
      {
        click: handleClose,
        buttonModel: {
          content: intl.formatMessage({ id: "cancel" }),
          disabled: collectMutation.isPending,
        },
      },
      {
        click: handleSave,
        buttonModel: {
          isPrimary: true,
          content: collectMutation.isPending
            ? intl.formatMessage({ id: "quotes.detail.collectSignatureSaving" })
            : intl.formatMessage({ id: "quotes.detail.collectSignatureSave" }),
          disabled: isSaveDisabled,
        },
      },
    ],
    [collectMutation.isPending, handleClose, handleSave, intl, isSaveDisabled],
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={intl.formatMessage({
        id: "quotes.detail.collectSignatureModalTitle",
      })}
      maxWidth="440px"
      className="collect-quote-signature-modal"
      contentClassName="bg-white"
      closeButtonLabel={intl.formatMessage({ id: "cancel" })}
      buttons={footerButtons}
    >
      <style>{`
        .e-dialog.custom-modal-dialog.collect-quote-signature-modal,
        .e-dialog.custom-modal-dialog.collect-quote-signature-modal .e-dlg-header,
        .e-dialog.custom-modal-dialog.collect-quote-signature-modal .e-dlg-header-content,
        .e-dialog.custom-modal-dialog.collect-quote-signature-modal .e-dlg-content,
        .e-dialog.custom-modal-dialog.collect-quote-signature-modal .e-dlg-footer,
        .e-dialog.custom-modal-dialog.collect-quote-signature-modal .e-dlg-footer-content {
          background-color: #ffffff !important;
        }
        .quote-collect-signature-pad {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }
        .quote-collect-signature-pad .e-signature {
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          min-width: 100% !important;
        }
        .quote-collect-signature-pad .e-signature canvas {
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          min-width: 100% !important;
          touch-action: none;
          border: none !important;
          border-radius: 0 !important;
          background: transparent !important;
        }
      `}</style>

      <SignaturePadShell
        containerRef={drawPadContainerRef}
        showClear
        showHint={!hasDrawnSignature}
        hint={intl.formatMessage({
          id: "quotes.detail.collectSignatureWriteHint",
        })}
        onClear={handleClear}
        clearLabel={intl.formatMessage({
          id: "quotes.detail.collectSignatureClear",
        })}
      >
        <SignatureComponent
          ref={signatureRef}
          id="quote-collect-signature"
          backgroundColor="#ffffff"
          strokeColor={PRIMARY}
          saveWithBackground={false}
          change={handleSignatureChange}
          created={handleSignatureCreated}
        />
      </SignaturePadShell>
    </Modal>
  );
}
