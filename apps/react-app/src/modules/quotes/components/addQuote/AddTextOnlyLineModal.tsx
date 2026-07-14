import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { FieldErrorMessage, FormLabel, Modal } from "@jadwalh-field/ui";

export interface AddTextOnlyLineModalProps {
  isOpen: boolean;
  initialText?: string;
  onClose: () => void;
  onSave: (text: string) => void;
}

export function AddTextOnlyLineModal({
  isOpen,
  initialText,
  onClose,
  onSave,
}: AddTextOnlyLineModalProps) {
  const { formatMessage } = useIntl();
  const isEditMode = Boolean(initialText?.trim());
  const [text, setText] = useState(initialText ?? "");
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const textFieldId = "quote-text-only-line";

  useEffect(() => {
    if (isOpen) {
      setText(initialText ?? "");
      setError(null);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  }, [isOpen, initialText]);

  const submitSave = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError(
        formatMessage({ id: "quotes.form.validation.textOnlyRequired" }),
      );
      return;
    }
    setError(null);
    onSave(trimmed);
  }, [formatMessage, onSave, text]);

  const handleSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      submitSave();
    },
    [submitSave],
  );

  const footerButtons = useMemo(
    () => [
      {
        click: onClose,
        buttonModel: {
          content: formatMessage({ id: "cancel" }),
        },
      },
      {
        click: submitSave,
        buttonModel: {
          isPrimary: true,
          content: formatMessage({ id: "quotes.form.saveTextOnly" }),
        },
      },
    ],
    [formatMessage, onClose, submitSave],
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({
        id: isEditMode
          ? "quotes.form.editTextOnly"
          : "quotes.form.addTextOnly",
      })}
      maxWidth="564px"
      className="add-text-only-line-modal"
      contentClassName="bg-white"
      closeButtonLabel={formatMessage({ id: "cancel" })}
      buttons={footerButtons}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div>
          <FormLabel htmlFor={textFieldId}>
            {formatMessage({ id: "quotes.form.textOnlyField" })}
          </FormLabel>
          <div
            className={`box-border flex min-h-[120px] flex-col overflow-hidden rounded-lg border bg-[#F9FAFB] shadow-sm ${
              error
                ? "border-red-400 focus-within:border-red-500"
                : "border-[#D1D5DB] focus-within:border-[#060606]"
            }`}
          >
            <textarea
              id={textFieldId}
              ref={textareaRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(null);
              }}
              rows={5}
              aria-invalid={Boolean(error)}
              className="min-h-[120px] w-full flex-1 resize-none overflow-y-auto border-0 bg-transparent px-3 py-3 text-sm text-(--color-text-primary) outline-none focus:ring-0"
              placeholder={formatMessage({
                id: "quotes.form.addTextOnlyPlaceholder",
              })}
            />
          </div>
          {error ? <FieldErrorMessage message={error} /> : null}
        </div>
      </form>
    </Modal>
  );
}
