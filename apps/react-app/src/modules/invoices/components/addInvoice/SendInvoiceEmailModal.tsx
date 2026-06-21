import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { HiChevronDown, HiXMark } from "react-icons/hi2";
import {
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionCheckbox,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { AttachmentTypeBadge, FileUpload, type UploadedFile } from "@/components/shared";
import {
  SEND_INVOICE_BLOCKED_ATTACHMENT_EXTENSIONS,
  SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES,
  buildInvoicePdfFileName,
  extractFilesFromUploadedFiles,
  filesToUploadedFiles,
  isValidEmailAddress,
  mergeEmailIntoSendInvoiceToList,
  parseEmailAddressesFromText,
  sumUploadedFileBytes,
  validateSendInvoiceEmailPayload,
  type SendInvoiceEmailContactOption,
  type SendInvoiceEmailLanguage,
  type SendInvoiceEmailPayload,
  type InvoiceEmailTemplatesByLanguage,
} from "@/modules/invoices/send-invoice-email";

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
  contactOptions: SendInvoiceEmailContactOption[];
}

const EMAIL_LANGUAGE_TABS: SendInvoiceEmailLanguage[] = ["en", "ar"];

function formatBytesToMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2);
}

function buildInitialContentByLanguage(
  defaultValues: SendInvoiceEmailPayload,
  templatesByLanguage: InvoiceEmailTemplatesByLanguage,
): InvoiceEmailTemplatesByLanguage {
  return {
    en: {
      subject:
        templatesByLanguage.en.subject ||
        (defaultValues.language === "en" ? defaultValues.subject : ""),
      message:
        templatesByLanguage.en.message ||
        (defaultValues.language === "en" ? defaultValues.message : ""),
    },
    ar: {
      subject:
        templatesByLanguage.ar.subject ||
        (defaultValues.language === "ar" ? defaultValues.subject : ""),
      message:
        templatesByLanguage.ar.message ||
        (defaultValues.language === "ar" ? defaultValues.message : ""),
    },
  };
}

function ContactEmailMenuList({
  contacts,
  onSelect,
}: {
  contacts: SendInvoiceEmailContactOption[];
  onSelect: (contact: SendInvoiceEmailContactOption) => void;
}) {
  return (
    <div className="max-h-60 overflow-y-auto py-1">
      {contacts.map((contact) => (
        <button
          key={contact.id}
          type="button"
          className="flex w-full flex-col gap-0.5 px-3 py-2 text-start hover:bg-[#F3F4F6]"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onSelect(contact)}
        >
          <span className="text-sm font-medium text-[#111827]">{contact.name}</span>
          <span className="text-xs text-[#6B7280]">{contact.email}</span>
        </button>
      ))}
    </div>
  );
}

function EmailTagsField({
  emails,
  onChange,
  error,
  disabled,
  contactOptions,
}: {
  emails: string[];
  onChange: (next: string[]) => void;
  error?: string;
  disabled?: boolean;
  contactOptions: SendInvoiceEmailContactOption[];
}) {
  const intl = useIntl();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const [contactMenuOpen, setContactMenuOpen] = useState(false);

  const availableContacts = useMemo(
    () =>
      contactOptions.filter(
        (contact) =>
          !emails.some(
            (email) => email.toLowerCase() === contact.email.toLowerCase(),
          ),
      ),
    [contactOptions, emails],
  );

  const filteredContacts = useMemo(() => {
    const query = draft.trim().toLowerCase();
    if (!query) return availableContacts;
    return availableContacts.filter(
      (contact) =>
        contact.name.toLowerCase().includes(query) ||
        contact.email.toLowerCase().includes(query),
    );
  }, [availableContacts, draft]);

  const canShowContactMenu =
    !disabled && contactOptions.length > 0 && contactMenuOpen;

  const openContactMenu = useCallback(() => {
    if (disabled || contactOptions.length === 0) return;
    setContactMenuOpen(true);
  }, [disabled, contactOptions.length]);

  const closeContactMenu = useCallback(() => {
    setContactMenuOpen(false);
  }, []);

  useEffect(() => {
    if (!contactMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target)) {
        closeContactMenu();
      }
    };
    document.addEventListener("mousedown", handlePointerDown, true);
    return () =>
      document.removeEventListener("mousedown", handlePointerDown, true);
  }, [contactMenuOpen, closeContactMenu]);

  const selectContact = useCallback(
    (contact: SendInvoiceEmailContactOption) => {
      onChange(mergeEmailIntoSendInvoiceToList(emails, contact.email));
      setDraft("");
      closeContactMenu();
      inputRef.current?.focus();
    },
    [closeContactMenu, emails, onChange],
  );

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
    <div ref={containerRef} className="flex flex-col gap-1">
      <label className="text-sm font-medium text-[#374151]">
        {intl.formatMessage({ id: "invoices.sendEmail.to" })}
      </label>
      <div className="relative">
        <div
          className={`flex min-h-[44px] flex-wrap items-center gap-2 rounded-md border bg-white px-2 py-1.5 ${
            error ? "border-red-500" : "border-[#D1D5DB]"
          }`}
          onClick={() => {
            openContactMenu();
            inputRef.current?.focus();
          }}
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
            onFocus={openContactMenu}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                closeContactMenu();
                return;
              }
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
          <div
            className="ms-auto flex shrink-0 items-center"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              disabled={disabled || contactOptions.length === 0}
              className="flex h-8 w-8 items-center justify-center rounded text-[#6B7280] hover:bg-[#F3F4F6] disabled:opacity-50"
              aria-label={intl.formatMessage({
                id: "invoices.sendEmail.selectContact",
              })}
              aria-expanded={contactMenuOpen}
              onClick={() => {
                if (contactMenuOpen) {
                  closeContactMenu();
                } else {
                  openContactMenu();
                  inputRef.current?.focus();
                }
              }}
            >
              <HiChevronDown
                className={`h-5 w-5 transition-transform ${
                  contactMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {canShowContactMenu ? (
          <div
            className="absolute left-0 right-0 top-full z-[1000000] mt-1 overflow-hidden rounded-md border border-[#E5E7EB] bg-white shadow-lg"
            onMouseDown={(event) => event.preventDefault()}
          >
            {filteredContacts.length > 0 ? (
              <ContactEmailMenuList
                contacts={filteredContacts}
                onSelect={selectContact}
              />
            ) : (
              <p className="px-3 py-2 text-sm text-[#6B7280]">
                {intl.formatMessage({ id: "invoices.sendEmail.noContacts" })}
              </p>
            )}
          </div>
        ) : null}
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

type LanguageFieldErrors = Partial<
  Record<SendInvoiceEmailLanguage, Partial<Record<"subject" | "message", string>>>
>;

function SendInvoiceEmailLanguageTabPanel({
  language,
  subject,
  message,
  subjectError,
  messageError,
  sendMeCopy,
  attachInvoicePdf,
  attachmentFiles,
  attachmentsError,
  uploadedBytes,
  usagePercent,
  pdfFileName,
  invoicePdfUrl,
  disabled,
  hidden,
  onSubjectChange,
  onMessageChange,
  onSendMeCopyChange,
  onAttachInvoicePdfChange,
  onAttachmentFilesChange,
}: {
  language: SendInvoiceEmailLanguage;
  subject: string;
  message: string;
  subjectError?: string;
  messageError?: string;
  sendMeCopy: boolean;
  attachInvoicePdf: boolean;
  attachmentFiles: UploadedFile[];
  attachmentsError?: string;
  uploadedBytes: number;
  usagePercent: number;
  pdfFileName: string;
  invoicePdfUrl?: string;
  disabled?: boolean;
  hidden: boolean;
  onSubjectChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onSendMeCopyChange: (checked: boolean) => void;
  onAttachInvoicePdfChange: (checked: boolean) => void;
  onAttachmentFilesChange: (files: UploadedFile[]) => void;
}) {
  const intl = useIntl();
  const isArabic = language === "ar";
  const labelLocale = isArabic ? "ar" : "en";
  const subjectId = `send-invoice-email-subject-${language}`;
  const messageId = `send-invoice-email-message-${language}`;

  const label = (id: string) =>
    intl.formatMessage({ id }, { locale: labelLocale });

  return (
    <div
      role="tabpanel"
      hidden={hidden}
      dir={isArabic ? "rtl" : "ltr"}
      className="flex flex-col gap-4"
      aria-label={
        isArabic
          ? intl.formatMessage(
              { id: "invoices.sendEmail.languageArabic" },
              { locale: "ar" },
            )
          : intl.formatMessage(
              { id: "invoices.sendEmail.languageEnglish" },
              { locale: "en" },
            )
      }
    >
      <div className="flex flex-col gap-1">
        <label
          htmlFor={subjectId}
          className={`text-sm font-medium text-[#374151] ${
            isArabic ? "text-right" : "text-left"
          }`}
        >
          {label("invoices.sendEmail.subject")}
        </label>
        <SyncfusionInput
          id={subjectId}
          value={subject}
          change={(event: { value?: string }) =>
            onSubjectChange(event.value ?? "")
          }
          disabled={disabled}
          error={!!subjectError}
          enableRtl={isArabic}
        />
        {subjectError ? (
          <FieldErrorMessage message={subjectError} className="mt-0" />
        ) : null}
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor={messageId}
          className={`text-sm font-medium text-[#374151] ${
            isArabic ? "text-right" : "text-left"
          }`}
        >
          {label("invoices.sendEmail.message")}
        </label>
        <textarea
          id={messageId}
          value={message}
          disabled={disabled}
          onChange={(event) => onMessageChange(event.target.value)}
          rows={10}
          dir={isArabic ? "rtl" : "ltr"}
          className={`w-full resize-y rounded-md border bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:ring-2 focus:ring-[#111827]/10 ${
            isArabic ? "text-right" : "text-left"
          } ${messageError ? "border-red-500" : "border-[#D1D5DB]"}`}
        />
        {messageError ? (
          <FieldErrorMessage message={messageError} className="mt-0" />
        ) : null}
      </div>

      <SyncfusionCheckbox
        checked={sendMeCopy}
        change={onSendMeCopyChange}
        disabled={disabled}
        label={label("invoices.sendEmail.sendMeCopy")}
        enableRtl={isArabic}
      />

      <div className="flex flex-col gap-3">
        <h3
          className={`text-sm font-semibold text-[#111827] ${
            isArabic ? "text-right" : "text-left"
          }`}
        >
          {label("invoices.sendEmail.attachmentsTitle")}
        </h3>

        <FileUpload
          browseLabel={label("invoices.sendEmail.uploadFiles")}
          dropLabel={label("invoices.sendEmail.uploadHint")}
          maxFileSize={SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES}
          maxTotalSize={SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES}
          blockedExtensions={SEND_INVOICE_BLOCKED_ATTACHMENT_EXTENSIONS}
          blockedFileMessage={label(
            "invoices.sendEmail.validation.fileTypeBlocked",
          )}
          maxTotalSizeMessage={intl.formatMessage(
            { id: "invoices.sendEmail.validation.attachmentsSizeLimit" },
            { limitMb: "10.00", locale: labelLocale },
          )}
          value={attachmentFiles}
          onChange={onAttachmentFilesChange}
          disabled={disabled}
          dropZoneClassName="border border-dashed border-[#D1D5DB] bg-[#FAFAFA]"
          dropZoneMinHeightClassName="min-h-[120px]"
        />

        {attachmentsError ? (
          <FieldErrorMessage message={attachmentsError} className="mt-0" />
        ) : null}

        <div className="flex flex-col gap-2">
          <span
            className={`text-sm font-medium text-[#374151] ${
              isArabic ? "text-right" : "text-left"
            }`}
          >
            {label("invoices.sendEmail.pdfFile")}
          </span>
          <div
            className={`flex items-start gap-2 ${
              isArabic ? "flex-row-reverse" : ""
            }`}
          >
            <SyncfusionCheckbox
              checked={attachInvoicePdf}
              change={onAttachInvoicePdfChange}
              disabled={disabled}
              label=""
              enableRtl={isArabic}
            />
            <div className="min-w-0 flex-1 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2">
              <div
                className={`flex items-center gap-2 ${
                  isArabic ? "flex-row-reverse" : ""
                }`}
              >
                <AttachmentTypeBadge fileName={pdfFileName} />
                {invoicePdfUrl ? (
                  <a
                    href={invoicePdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`min-w-0 truncate text-sm text-[#111827] underline-offset-2 hover:underline ${
                      isArabic ? "text-right" : "text-left"
                    }`}
                  >
                    {pdfFileName}
                  </a>
                ) : (
                  <span
                    className={`min-w-0 truncate text-sm text-[#111827] ${
                      isArabic ? "text-right" : "text-left"
                    }`}
                  >
                    {pdfFileName}
                  </span>
                )}
              </div>
              <p
                className={`mt-1 text-xs text-[#6B7280] ${
                  isArabic ? "text-right" : "text-left"
                }`}
              >
                0 Bytes
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <p
            className={`text-xs text-[#6B7280] ${
              isArabic ? "text-right" : "text-left"
            }`}
          >
            {intl.formatMessage(
              { id: "invoices.sendEmail.attachmentsUsage" },
              {
                usedMb: formatBytesToMb(uploadedBytes),
                limitMb: "10.00",
                locale: labelLocale,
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
  contactOptions,
}: SendInvoiceEmailModalProps) {
  const intl = useIntl();
  const [to, setTo] = useState<string[]>(defaultValues.to);
  const [activeLanguage, setActiveLanguage] =
    useState<SendInvoiceEmailLanguage>(defaultValues.language);
  const [contentByLanguage, setContentByLanguage] =
    useState<InvoiceEmailTemplatesByLanguage>(() =>
      buildInitialContentByLanguage(defaultValues, templatesByLanguage),
    );
  const [sendMeCopy, setSendMeCopy] = useState(defaultValues.sendMeCopy);
  const [attachInvoicePdf, setAttachInvoicePdf] = useState(
    defaultValues.attachInvoicePdf,
  );
  const [attachmentFiles, setAttachmentFiles] = useState<UploadedFile[]>(() =>
    filesToUploadedFiles(defaultValues.attachments),
  );
  const [fieldErrors, setFieldErrors] = useState<{
    to?: string;
    attachments?: string;
    byLanguage: LanguageFieldErrors;
  }>({ byLanguage: {} });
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
    setActiveLanguage(defaultValues.language);
    setContentByLanguage(
      buildInitialContentByLanguage(defaultValues, templatesByLanguage),
    );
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
    setFieldErrors({ byLanguage: {} });
  }, [defaultValues, isOpen, templatesByLanguage]);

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

  const updateLanguageContent = (
    language: SendInvoiceEmailLanguage,
    field: "subject" | "message",
    value: string,
  ) => {
    setContentByLanguage((prev) => ({
      ...prev,
      [language]: { ...prev[language], [field]: value },
    }));
    setFieldErrors((prev) => ({
      ...prev,
      byLanguage: {
        ...prev.byLanguage,
        [language]: { ...prev.byLanguage[language], [field]: undefined },
      },
    }));
  };

  const handleSubmit = () => {
    const activeContent = contentByLanguage[activeLanguage];
    const attachments = extractFilesFromUploadedFiles(attachmentFiles);
    const payload: SendInvoiceEmailPayload = {
      to,
      language: activeLanguage,
      subject: activeContent.subject,
      message: activeContent.message,
      sendMeCopy,
      attachInvoicePdf,
      attachments,
    };
    const errors = validateSendInvoiceEmailPayload(payload, intl);

    const byLanguage: LanguageFieldErrors = {};
    if (errors.subject || errors.message) {
      byLanguage[activeLanguage] = {
        subject: errors.subject,
        message: errors.message,
      };
    }

    setFieldErrors({
      to: errors.to,
      attachments: errors.attachments,
      byLanguage,
    });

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
            contactOptions={contactOptions}
          />

          <div className="border-b border-[#E5E7EB]">
            <div role="tablist" className="flex">
              {EMAIL_LANGUAGE_TABS.map((tabLanguage) => {
                const isActive = activeLanguage === tabLanguage;
                const tabLabel =
                  tabLanguage === "en"
                    ? intl.formatMessage(
                        { id: "invoices.sendEmail.languageEnglish" },
                        { locale: "en" },
                      )
                    : intl.formatMessage(
                        { id: "invoices.sendEmail.languageArabic" },
                        { locale: "ar" },
                      );
                return (
                  <button
                    key={tabLanguage}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveLanguage(tabLanguage)}
                    className={[
                      "me-6 py-3 text-sm font-medium transition-colors",
                      isActive
                        ? "border-b-2 border-[#4F46E5] text-[#4F46E5]"
                        : "border-b-2 border-transparent text-[#6B7280] hover:text-[#111827]",
                    ].join(" ")}
                  >
                    {tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {EMAIL_LANGUAGE_TABS.map((tabLanguage) => (
            <SendInvoiceEmailLanguageTabPanel
              key={tabLanguage}
              language={tabLanguage}
              hidden={activeLanguage !== tabLanguage}
              subject={contentByLanguage[tabLanguage].subject}
              message={contentByLanguage[tabLanguage].message}
              subjectError={fieldErrors.byLanguage[tabLanguage]?.subject}
              messageError={fieldErrors.byLanguage[tabLanguage]?.message}
              sendMeCopy={sendMeCopy}
              attachInvoicePdf={attachInvoicePdf}
              attachmentFiles={attachmentFiles}
              attachmentsError={fieldErrors.attachments}
              uploadedBytes={uploadedBytes}
              usagePercent={usagePercent}
              pdfFileName={pdfFileName}
              invoicePdfUrl={invoicePdfUrl}
              disabled={isSubmitting}
              onSubjectChange={(value) =>
                updateLanguageContent(tabLanguage, "subject", value)
              }
              onMessageChange={(value) =>
                updateLanguageContent(tabLanguage, "message", value)
              }
              onSendMeCopyChange={setSendMeCopy}
              onAttachInvoicePdfChange={setAttachInvoicePdf}
              onAttachmentFilesChange={(files) => {
                setAttachmentFiles(files);
                if (fieldErrors.attachments) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    attachments: undefined,
                  }));
                }
              }}
            />
          ))}
        </div>
      </div>
    </Modal>
  );
}
