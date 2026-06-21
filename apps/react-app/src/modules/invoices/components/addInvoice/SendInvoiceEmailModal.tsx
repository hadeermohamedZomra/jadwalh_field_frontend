import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { HiOutlineEllipsisHorizontal, HiXMark } from "react-icons/hi2";
import {
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionCheckbox,
  SyncfusionInput,
  SyncfusionSelect,
} from "@jadwalh-field/ui";
import { AttachmentTypeBadge, FileUpload, type UploadedFile } from "@/components/shared";
import {
  SEND_INVOICE_BLOCKED_ATTACHMENT_EXTENSIONS,
  SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES,
  buildInvoicePdfFileName,
  extractFilesFromUploadedFiles,
  filesToUploadedFiles,
  isValidEmailAddress,
  parseEmailAddressesFromText,
  sumUploadedFileBytes,
  validateSendInvoiceEmailPayload,
  type SendInvoiceEmailLanguage,
  type SendInvoiceEmailPayload,
} from "@/modules/invoices/send-invoice-email";
import type { InvoiceEmailTemplatesByLanguage } from "@/modules/invoices/invoice-email-templates";

export interface SendInvoiceEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: SendInvoiceEmailPayload) => void;
  isSubmitting?: boolean;
  modalTitle: string;
  invoiceNumber: string;
  invoicePdfUrl?: string;
  defaultValues: SendInvoiceEmailPayload;
  templatesByLanguage: InvoiceEmailTemplatesByLanguage;
}

function formatBytesToMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2);
}

function EmailTagsField({
  emails,
  onChange,
  error,
  disabled,
}: {
  emails: string[];
  onChange: (next: string[]) => void;
  error?: string;
  disabled?: boolean;
}) {
  const intl = useIntl();
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");

  const commitDraft = useCallback(() => {
    const parsed = parseEmailAddressesFromText(draft);
    if (!parsed.length) return;
    const merged = [...emails];
    for (const email of parsed) {
      if (!merged.some((existing) => existing.toLowerCase() === email)) {
        merged.push(email);
      }
    }
    onChange(merged);
    setDraft("");
  }, [draft, emails, onChange]);

  const removeEmail = (email: string) => {
    onChange(emails.filter((item) => item !== email));
  };

  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-[#374151]">
        {intl.formatMessage({ id: "invoices.sendEmail.to" })}
      </label>
      <div
        className={`flex min-h-[44px] flex-wrap items-center gap-2 rounded-md border bg-white px-2 py-1.5 ${
          error ? "border-red-500" : "border-[#D1D5DB]"
        }`}
        onClick={() => inputRef.current?.focus()}
      >
        {emails.map((email) => (
          <span
            key={email}
            className="inline-flex h-[30px] items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 text-sm text-[#111827]"
          >
            {email}
            <button
              type="button"
              disabled={disabled}
              className="flex h-4 w-4 items-center justify-center rounded text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] disabled:opacity-50"
              aria-label={intl.formatMessage({ id: "remove" })}
              onClick={(event) => {
                event.stopPropagation();
                removeEmail(email);
              }}
            >
              <HiXMark className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={draft}
          disabled={disabled}
          className="min-w-[120px] flex-1 border-none bg-transparent text-sm text-[#111827] outline-none"
          placeholder={
            emails.length
              ? ""
              : intl.formatMessage({ id: "invoices.sendEmail.toPlaceholder" })
          }
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" ||
              event.key === " " ||
              event.key === "," ||
              event.key === ";"
            ) {
              event.preventDefault();
              commitDraft();
            }
            if (
              event.key === "Backspace" &&
              draft === "" &&
              emails.length > 0
            ) {
              onChange(emails.slice(0, -1));
            }
          }}
          onBlur={() => {
            if (draft.trim()) commitDraft();
          }}
        />
        <button
          type="button"
          disabled={disabled}
          className="ms-auto flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#6B7280] hover:bg-[#F3F4F6] disabled:opacity-50"
          aria-label={intl.formatMessage({ id: "invoices.sendEmail.moreActions" })}
        >
          <HiOutlineEllipsisHorizontal className="h-5 w-5" />
        </button>
      </div>
      {draft.trim() && !isValidEmailAddress(draft) && !draft.includes(",") ? (
        <p className="text-xs text-[#6B7280]">
          {intl.formatMessage({ id: "invoices.sendEmail.toHint" })}
        </p>
      ) : null}
      {error ? <FieldErrorMessage message={error} className="mt-0" /> : null}
    </div>
  );
}

export function SendInvoiceEmailModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  modalTitle,
  invoiceNumber,
  invoicePdfUrl,
  defaultValues,
  templatesByLanguage,
}: SendInvoiceEmailModalProps) {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const [to, setTo] = useState<string[]>(defaultValues.to);
  const [language, setLanguage] = useState<SendInvoiceEmailLanguage>(
    defaultValues.language,
  );
  const [subject, setSubject] = useState(defaultValues.subject);
  const [message, setMessage] = useState(defaultValues.message);
  const [sendMeCopy, setSendMeCopy] = useState(defaultValues.sendMeCopy);
  const [attachInvoicePdf, setAttachInvoicePdf] = useState(
    defaultValues.attachInvoicePdf,
  );
  const [attachmentFiles, setAttachmentFiles] = useState<UploadedFile[]>(() =>
    filesToUploadedFiles(defaultValues.attachments),
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"to" | "subject" | "message" | "attachments", string>>
  >({});
  const attachmentFilesRef = useRef<UploadedFile[]>(attachmentFiles);

  useEffect(() => {
    attachmentFilesRef.current = attachmentFiles;
  }, [attachmentFiles]);

  useEffect(() => {
    return () => {
      attachmentFilesRef.current.forEach((file) => {
        if (file.url.startsWith("blob:")) {
          URL.revokeObjectURL(file.url);
        }
      });
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setTo(defaultValues.to);
    setLanguage(defaultValues.language);
    setSubject(defaultValues.subject);
    setMessage(defaultValues.message);
    setSendMeCopy(defaultValues.sendMeCopy);
    setAttachInvoicePdf(defaultValues.attachInvoicePdf);
    setAttachmentFiles((prev) => {
      prev.forEach((file) => {
        if (file.url.startsWith("blob:")) {
          URL.revokeObjectURL(file.url);
        }
      });
      return filesToUploadedFiles(defaultValues.attachments);
    });
    setFieldErrors({});
  }, [defaultValues, isOpen]);

  const pdfFileName = useMemo(
    () => buildInvoicePdfFileName(invoiceNumber),
    [invoiceNumber],
  );

  const uploadedBytes = useMemo(
    () => sumUploadedFileBytes(attachmentFiles),
    [attachmentFiles],
  );

  const usagePercent = Math.min(
    100,
    (uploadedBytes / SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES) * 100,
  );

  const languageOptions = useMemo(
    () => [
      {
        value: "en",
        text: intl.formatMessage({ id: "invoices.sendEmail.languageEnglish" }),
      },
      {
        value: "ar",
        text: intl.formatMessage({ id: "invoices.sendEmail.languageArabic" }),
      },
    ],
    [intl],
  );

  const handleLanguageChange = (nextLanguage: SendInvoiceEmailLanguage) => {
    setLanguage(nextLanguage);
    const template = templatesByLanguage[nextLanguage];
    setSubject(template.subject);
    setMessage(template.message);
    setFieldErrors((prev) => ({
      ...prev,
      subject: undefined,
      message: undefined,
    }));
  };

  const handleSubmit = () => {
    const attachments = extractFilesFromUploadedFiles(attachmentFiles);
    const payload: SendInvoiceEmailPayload = {
      to,
      language,
      subject,
      message,
      sendMeCopy,
      attachInvoicePdf,
      attachments,
    };
    const errors = validateSendInvoiceEmailPayload(payload, intl);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    onSubmit(payload);
  };

  const footer = (
    <>
      <SyncfusionButton variant="outline" onClick={onClose} disabled={isSubmitting}>
        {intl.formatMessage({ id: "cancel" })}
      </SyncfusionButton>
      <SyncfusionButton
        variant="primary"
        className="client-form-header-primary-accent"
        onClick={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting
          ? intl.formatMessage({ id: "addRequest.saving" })
          : intl.formatMessage({ id: "invoices.sendEmail.sendEmail" })}
      </SyncfusionButton>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      maxWidth="920px"
      className="modal-scroll-layout"
      closeButtonLabel={intl.formatMessage({ id: "cancel" })}
      footer={footer}
    >
      <div className="modal-scroll-body p-4">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <EmailTagsField
            emails={to}
            onChange={(next) => {
              setTo(next);
              if (fieldErrors.to) {
                setFieldErrors((prev) => ({ ...prev, to: undefined }));
              }
            }}
            error={fieldErrors.to}
            disabled={isSubmitting}
          />

          <div className="flex flex-col gap-1">
            <SyncfusionSelect
              id="send-invoice-email-language"
              label={intl.formatMessage({ id: "invoices.sendEmail.language" })}
              value={language}
              dataSource={languageOptions}
              fields={{ text: "text", value: "value" }}
              change={(event: { value?: string }) => {
                const raw = event.value ?? "en";
                const next: SendInvoiceEmailLanguage =
                  raw === "ar" ? "ar" : "en";
                handleLanguageChange(next);
              }}
              disabled={isSubmitting}
              enableRtl={isRTL}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="send-invoice-email-subject"
              className="text-sm font-medium text-[#374151]"
            >
              {intl.formatMessage({ id: "invoices.sendEmail.subject" })}
            </label>
            <SyncfusionInput
              id="send-invoice-email-subject"
              value={subject}
              change={(event: { value?: string }) => {
                setSubject(event.value ?? "");
                if (fieldErrors.subject) {
                  setFieldErrors((prev) => ({ ...prev, subject: undefined }));
                }
              }}
              disabled={isSubmitting}
              error={!!fieldErrors.subject}
            />
            {fieldErrors.subject ? (
              <FieldErrorMessage message={fieldErrors.subject} className="mt-0" />
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="send-invoice-email-message"
              className="text-sm font-medium text-[#374151]"
            >
              {intl.formatMessage({ id: "invoices.sendEmail.message" })}
            </label>
            <textarea
              id="send-invoice-email-message"
              value={message}
              disabled={isSubmitting}
              onChange={(event) => {
                setMessage(event.target.value);
                if (fieldErrors.message) {
                  setFieldErrors((prev) => ({ ...prev, message: undefined }));
                }
              }}
              rows={10}
              className={`w-full resize-y rounded-md border bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:ring-2 focus:ring-[#111827]/10 ${
                fieldErrors.message ? "border-red-500" : "border-[#D1D5DB]"
              }`}
            />
            {fieldErrors.message ? (
              <FieldErrorMessage message={fieldErrors.message} className="mt-0" />
            ) : null}
          </div>

          <SyncfusionCheckbox
            checked={sendMeCopy}
            change={(checked) => setSendMeCopy(checked)}
            disabled={isSubmitting}
            label={intl.formatMessage({ id: "invoices.sendEmail.sendMeCopy" })}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <h3 className="text-sm font-semibold text-[#111827]">
            {intl.formatMessage({ id: "invoices.sendEmail.attachmentsTitle" })}
          </h3>

          <FileUpload
            browseLabel={intl.formatMessage({ id: "invoices.sendEmail.uploadFiles" })}
            dropLabel={intl.formatMessage({ id: "invoices.sendEmail.uploadHint" })}
            maxFileSize={SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES}
            maxTotalSize={SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES}
            blockedExtensions={SEND_INVOICE_BLOCKED_ATTACHMENT_EXTENSIONS}
            blockedFileMessage={intl.formatMessage({
              id: "invoices.sendEmail.validation.fileTypeBlocked",
            })}
            maxTotalSizeMessage={intl.formatMessage(
              { id: "invoices.sendEmail.validation.attachmentsSizeLimit" },
              { limitMb: "10.00" },
            )}
            value={attachmentFiles}
            onChange={setAttachmentFiles}
            disabled={isSubmitting}
            dropZoneClassName="border border-dashed border-[#D1D5DB] bg-[#FAFAFA]"
            dropZoneMinHeightClassName="min-h-[120px]"
          />

          {fieldErrors.attachments ? (
            <FieldErrorMessage
              message={fieldErrors.attachments}
              className="mt-0"
            />
          ) : null}

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-[#374151]">
              {intl.formatMessage({ id: "invoices.sendEmail.pdfFile" })}
            </span>
            <div className="flex items-start gap-2">
              <SyncfusionCheckbox
                checked={attachInvoicePdf}
                change={(checked) => setAttachInvoicePdf(checked)}
                disabled={isSubmitting}
                label=""
              />
              <div className="min-w-0 flex-1 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2">
                <div className="flex items-center gap-2">
                  <AttachmentTypeBadge fileName={pdfFileName} />
                  {invoicePdfUrl ? (
                    <a
                      href={invoicePdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 truncate text-sm text-[#111827] underline-offset-2 hover:underline"
                    >
                      {pdfFileName}
                    </a>
                  ) : (
                    <span className="min-w-0 truncate text-sm text-[#111827]">
                      {pdfFileName}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#6B7280]">0 Bytes</p>
              </div>
            </div>
          </div>

          <div className="mt-auto pt-2">
            <p className="text-xs text-[#6B7280]">
              {intl.formatMessage(
                { id: "invoices.sendEmail.attachmentsUsage" },
                {
                  usedMb: formatBytesToMb(uploadedBytes),
                  limitMb: "10.00",
                },
              )}
            </p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
              <div
                className="h-full rounded-full bg-[#15803D] transition-all"
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
      </div>
    </Modal>
  );
}
