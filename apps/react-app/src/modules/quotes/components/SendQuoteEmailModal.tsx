import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { useIntl, createIntl, type IntlShape } from "react-intl";
import { HiChevronDown, HiXMark } from "react-icons/hi2";
import { FiMoreVertical } from "react-icons/fi";
import {
  DropdownMenu,
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionCheckbox,
  SyncfusionInput,
  useAnchoredDropdownPosition,
} from "@jadwalh-field/ui";
import {
  AttachmentTypeBadge,
  FileUpload,
  type UploadedFile,
} from "@/components/shared";
import {
  SEND_QUOTE_BLOCKED_ATTACHMENT_EXTENSIONS,
  SEND_QUOTE_EMAIL_MAX_ATTACHMENTS_BYTES,
  SEND_QUOTE_EMAIL_SETTINGS_PATH,
  buildSendQuoteEmailTemplateVariables,
  buildSendQuoteEmailTemplateContextFromProfile,
  buildSendQuoteEmailContentByLanguage,
  extractFilesFromUploadedFiles,
  filesToUploadedFiles,
  isValidEmailAddress,
  mergeEmailIntoSendQuoteToList,
  parseEmailAddressesFromText,
  resolveSendQuoteEmailTemplates,
  replaceSendQuoteEmailTemplateVariables,
  sumUploadedFileBytes,
  validateSendQuoteEmailPayload,
  prepareSendQuoteEmailPayloadForSubmit,
  buildSendQuoteReplyToOptionsFromTeamMembers,
  buildSendQuoteEmailContactOptions,
  mapSendQuoteContactOptionsFromList,
  parseSendQuoteEmailLanguage,
  serializeSendQuoteEmailLanguage,
  type SendQuoteEmailTemplateVariables,
  type SendQuoteEmailContactOption,
  type SendQuoteEmailLanguage,
  type SendQuoteEmailPayload,
  type SendQuoteEmailReplyToOption,
  type QuoteEmailTemplatesByLanguage,
  type SendQuoteEmailTemplateContext,
} from "@/modules/quotes/send-quote-email";
import type { QuoteListItem } from "@/modules/quotes/types";
import { getProfileData } from "@/store/profile.slice";
import { useGetAllTeamMembers } from "@/services/team-service";
import { useGetContactsList } from "@/services/client-service";
import { buildQuotePdfFileName } from "@/modules/quotes/send-quote-email";
import { messages } from "@/providers/IntlProvider";
import { resolveSendInvoiceEmailLanguageFromToRecipients } from "@/modules/invoices/send-invoice-email";

const SEND_QUOTE_EMAIL_INTL_BY_LANGUAGE: Record<
  SendQuoteEmailLanguage,
  IntlShape
> = {
  en: createIntl({ locale: "en", messages: messages.en }),
  ar: createIntl({ locale: "ar", messages: messages.ar }),
};

export interface SendQuoteEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: SendQuoteEmailPayload) => void;
  isSubmitting?: boolean;
  modalTitle: string;
  quoteNumber: string;
  defaultValues: SendQuoteEmailPayload;
  templatesByLanguage: QuoteEmailTemplatesByLanguage;
  clientId?: number;
  clientName?: string;
  clientEmail?: string;
  clientLanguageKey?: number;
  defaultReplyTo?: string;
  quote?: QuoteListItem;
  templateContext?: SendQuoteEmailTemplateContext;
  templateVariables?: SendQuoteEmailTemplateVariables;
}

const EMAIL_LANGUAGE_TABS: SendQuoteEmailLanguage[] = ["en", "ar"];

function formatBytesToMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2);
}

function buildInitialContentByLanguage(
  defaultValues: SendQuoteEmailPayload,
  templatesByLanguage: QuoteEmailTemplatesByLanguage,
  quote: QuoteListItem | undefined,
  templateContext: SendQuoteEmailTemplateContext | undefined,
  templateVariables: SendQuoteEmailTemplateVariables | undefined,
  intl: IntlShape,
): QuoteEmailTemplatesByLanguage {
  if (quote) {
    return buildSendQuoteEmailContentByLanguage(
      { defaultValues, templatesByLanguage, quote, templateContext },
      intl,
    );
  }

  const resolvedTemplates = templateVariables
    ? resolveSendQuoteEmailTemplates(templatesByLanguage, templateVariables)
    : templatesByLanguage;

  const resolveDefaultField = (
    language: SendQuoteEmailLanguage,
    field: "subject" | "message",
  ) => {
    const raw =
      serializeSendQuoteEmailLanguage(language) === defaultValues.language
        ? defaultValues[field]
        : "";
    return templateVariables
      ? replaceSendQuoteEmailTemplateVariables(raw, templateVariables)
      : raw;
  };

  return {
    en: {
      subject:
        resolvedTemplates.en.subject || resolveDefaultField("en", "subject"),
      message:
        resolvedTemplates.en.message || resolveDefaultField("en", "message"),
    },
    ar: {
      subject:
        resolvedTemplates.ar.subject || resolveDefaultField("ar", "subject"),
      message:
        resolvedTemplates.ar.message || resolveDefaultField("ar", "message"),
    },
  };
}

function ContactEmailMenuList({
  contacts,
  onSelect,
}: {
  contacts: SendQuoteEmailContactOption[];
  onSelect: (contact: SendQuoteEmailContactOption) => void;
}) {
  const intl = useIntl();
  const primaryContacts = contacts.filter((contact) => contact.isPrimary);
  const otherContacts = contacts.filter((contact) => !contact.isPrimary);

  const renderContact = (contact: SendQuoteEmailContactOption) => (
    <button
      key={contact.id}
      type="button"
      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start hover:bg-[#F3F4F6]"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onSelect(contact)}
    >
      <span className="min-w-0 truncate text-sm font-medium text-[#111827]">
        {contact.name}
      </span>
      <span className="min-w-0 max-w-[55%] shrink truncate text-xs text-[#6B7280]">
        {contact.email}
      </span>
    </button>
  );

  const renderPrimaryContact = (contact: SendQuoteEmailContactOption) => (
    <button
      key={contact.id}
      type="button"
      className="flex w-full items-start justify-between gap-3 px-3 py-2 text-start hover:bg-[#F3F4F6]"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onSelect(contact)}
    >
      <div className="min-w-0 flex flex-col gap-0.5">
        <span className="truncate text-sm font-medium text-[#111827]">
          {contact.name}
        </span>
        <span className="text-xs font-medium text-[#6B7280]">
          {intl.formatMessage({ id: "invoices.sendEmail.primaryClient" })}
        </span>
      </div>
      <span className="min-w-0 max-w-[55%] shrink truncate text-xs text-[#6B7280]">
        {contact.email}
      </span>
    </button>
  );

  return (
    <div className="overflow-y-auto py-1">
      {primaryContacts.length > 0
        ? primaryContacts.map(renderPrimaryContact)
        : null}
      {otherContacts.length > 0 ? otherContacts.map(renderContact) : null}
    </div>
  );
}

const EMAIL_TAGS_CONTACT_MENU_Z_INDEX = 10_000_000;

function EmailTagsField({
  emails,
  onChange,
  error,
  disabled,
  contactOptions,
  labelMessageId = "invoices.sendEmail.to",
  placeholderMessageId = "invoices.sendEmail.toPlaceholder",
  hintMessageId = "invoices.sendEmail.toHint",
  hideLabel = false,
  onContactSelect,
}: {
  emails: string[];
  onChange: (next: string[]) => void;
  error?: string;
  disabled?: boolean;
  contactOptions: SendQuoteEmailContactOption[];
  labelMessageId?: string;
  placeholderMessageId?: string;
  hintMessageId?: string;
  hideLabel?: boolean;
  onContactSelect?: (contact: SendQuoteEmailContactOption) => void;
}) {
  const intl = useIntl();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fieldAnchorRef = useRef<HTMLDivElement>(null);
  const contactMenuRef = useRef<HTMLDivElement>(null);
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

  const contactMenuRect = useAnchoredDropdownPosition({
    enabled: canShowContactMenu,
    anchorRef: fieldAnchorRef,
    preferredMaxHeight: 240,
    minHeight: 96,
    deps: [filteredContacts.length, draft, emails.length],
  });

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
      if (containerRef.current?.contains(target)) return;
      if (contactMenuRef.current?.contains(target)) return;
      closeContactMenu();
    };
    document.addEventListener("mousedown", handlePointerDown, true);
    return () =>
      document.removeEventListener("mousedown", handlePointerDown, true);
  }, [contactMenuOpen, closeContactMenu]);

  const selectContact = useCallback(
    (contact: SendQuoteEmailContactOption) => {
      onChange(mergeEmailIntoSendQuoteToList(emails, contact.email));
      onContactSelect?.(contact);
      setDraft("");
      closeContactMenu();
      inputRef.current?.focus();
    },
    [closeContactMenu, emails, onChange, onContactSelect],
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
      {hideLabel ? null : (
        <label className="text-sm font-medium text-[#374151]">
          {intl.formatMessage({ id: labelMessageId })}
        </label>
      )}
      <div className="relative">
        <div
          ref={fieldAnchorRef}
          data-keyboard-scroll-target=""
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
                : intl.formatMessage({ id: placeholderMessageId })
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

        {canShowContactMenu &&
        contactMenuRect &&
        typeof document !== "undefined"
          ? createPortal(
              <div
                ref={contactMenuRef}
                className="overflow-hidden rounded-md border border-[#E5E7EB] bg-white shadow-lg"
                style={{
                  position: "fixed",
                  left: contactMenuRect.left,
                  top: contactMenuRect.top,
                  width: contactMenuRect.width,
                  maxHeight: contactMenuRect.maxHeight,
                  zIndex: EMAIL_TAGS_CONTACT_MENU_Z_INDEX,
                }}
                onMouseDown={(event) => event.preventDefault()}
              >
                <div
                  className="overflow-y-auto"
                  style={{ maxHeight: contactMenuRect.maxHeight }}
                >
                  {filteredContacts.length > 0 ? (
                    <ContactEmailMenuList
                      contacts={filteredContacts}
                      onSelect={selectContact}
                    />
                  ) : (
                    <p className="px-3 py-2 text-sm text-[#6B7280]">
                      {intl.formatMessage({
                        id: "invoices.sendEmail.noContacts",
                      })}
                    </p>
                  )}
                </div>
              </div>,
              document.body,
            )
          : null}
      </div>
      {draft.trim() && !isValidEmailAddress(draft) && !draft.includes(",") ? (
        <p className="text-xs text-[#6B7280]">
          {intl.formatMessage({ id: hintMessageId })}
        </p>
      ) : null}
      {error ? <FieldErrorMessage message={error} className="mt-0" /> : null}
    </div>
  );
}

function ReplyToUserMenuList({
  options,
  onSelect,
}: {
  options: SendQuoteEmailReplyToOption[];
  onSelect: (option: SendQuoteEmailReplyToOption) => void;
}) {
  return (
    <div className="max-h-60 overflow-y-auto py-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          disabled={!option.email.trim()}
          className={`flex w-full flex-col gap-0.5 px-3 py-2 text-start hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-50`}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (!option.email.trim()) return;
            onSelect(option);
          }}
        >
          <span className="text-sm font-medium text-[#111827]">
            {option.name}
          </span>
          {option.email ? (
            <span className="text-xs text-[#6B7280]">{option.email}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

function ReplyToUserDropdownField({
  value,
  onChange,
  error,
  disabled,
  isLoading,
  options,
}: {
  value: string;
  onChange: (next: string) => void;
  error?: string;
  disabled?: boolean;
  isLoading?: boolean;
  options: SendQuoteEmailReplyToOption[];
}) {
  const intl = useIntl();
  const containerRef = useRef<HTMLDivElement>(null);
  const fieldAnchorRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const selectedOption = useMemo(
    () =>
      options.find(
        (option) => option.email.toLowerCase() === value.trim().toLowerCase(),
      ),
    [options, value],
  );

  const menuContacts = useMemo(() => options, [options]);
  const canShowMenu = menuOpen && !disabled;

  const menuRect = useAnchoredDropdownPosition({
    enabled: canShowMenu,
    anchorRef: fieldAnchorRef,
    preferredMaxHeight: 240,
    minHeight: 96,
    deps: [menuContacts.length, isLoading],
  });

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (containerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown, true);
    return () =>
      document.removeEventListener("mousedown", handlePointerDown, true);
  }, [menuOpen]);

  const displayText = isLoading
    ? intl.formatMessage({ id: "loading" })
    : selectedOption?.name ||
      value.trim() ||
      intl.formatMessage({ id: "invoices.sendEmail.selectReplyTo" });

  return (
    <div ref={containerRef} className="flex flex-col gap-1 w-full">
      <label className="text-sm font-medium text-[#374151]">
        {intl.formatMessage({ id: "invoices.sendEmail.replyTo" })}
      </label>
      <div className="relative">
        <button
          ref={fieldAnchorRef}
          type="button"
          disabled={disabled || isLoading}
          aria-expanded={menuOpen}
          data-keyboard-scroll-target=""
          onClick={() => {
            if (disabled || isLoading) return;
            setMenuOpen((open) => !open);
          }}
          className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md border bg-white px-3 text-sm text-[#111827] ${
            error ? "border-red-500" : "border-[#D1D5DB]"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <span className="min-w-0 truncate text-start">{displayText}</span>
          <HiChevronDown
            className={`h-5 w-5 shrink-0 text-[#6B7280] transition-transform ${
              menuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {canShowMenu && menuRect && typeof document !== "undefined"
          ? createPortal(
              <div
                ref={menuRef}
                className="overflow-hidden rounded-md border border-[#E5E7EB] bg-white shadow-lg"
                style={{
                  position: "fixed",
                  left: menuRect.left,
                  top: menuRect.top,
                  width: menuRect.width,
                  maxHeight: menuRect.maxHeight,
                  zIndex: EMAIL_TAGS_CONTACT_MENU_Z_INDEX,
                }}
                onMouseDown={(event) => event.preventDefault()}
              >
                <div
                  className="overflow-y-auto"
                  style={{ maxHeight: menuRect.maxHeight }}
                >
                  {isLoading ? (
                    <p className="px-3 py-2 text-sm text-[#6B7280]">
                      {intl.formatMessage({ id: "loading" })}
                    </p>
                  ) : menuContacts.length > 0 ? (
                    <ReplyToUserMenuList
                      options={menuContacts}
                      onSelect={(option) => {
                        onChange(option.email);
                        setMenuOpen(false);
                      }}
                    />
                  ) : (
                    <p className="px-3 py-2 text-sm text-[#6B7280]">
                      {intl.formatMessage({ id: "invoices.sendEmail.noUsers" })}
                    </p>
                  )}
                </div>
              </div>,
              document.body,
            )
          : null}
      </div>
      {error ? <FieldErrorMessage message={error} className="mt-0" /> : null}
    </div>
  );
}

function SendQuoteEmailMoreActionsMenu({
  showCcField,
  showReplyToField,
  disabled,
  isRTL,
  onShowCcField,
  onShowReplyToField,
  onCustomizeTemplate,
}: {
  showCcField: boolean;
  showReplyToField: boolean;
  disabled?: boolean;
  isRTL: boolean;
  onShowCcField: () => void;
  onShowReplyToField: () => void;
  onCustomizeTemplate: () => void;
}) {
  const intl = useIntl();

  return (
    <DropdownMenu
      isRTL={isRTL}
      width={280}
      align="right"
      trigger={
        <button
          type="button"
          disabled={disabled}
          className="mt-[2px] flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] disabled:opacity-50"
          aria-label={intl.formatMessage({
            id: "invoices.sendEmail.moreActions",
          })}
        >
          <FiMoreVertical size={18} aria-hidden />
        </button>
      }
    >
      {(close) => (
        <div className="py-1">
          {!showCcField ? (
            <button
              type="button"
              onClick={() => {
                onShowCcField();
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-[#111827] hover:bg-[#F3F4F6]"
            >
              {intl.formatMessage({ id: "invoices.sendEmail.changeCcEmail" })}
            </button>
          ) : null}
          {!showReplyToField ? (
            <button
              type="button"
              onClick={() => {
                onShowReplyToField();
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-[#111827] hover:bg-[#F3F4F6]"
            >
              {intl.formatMessage({
                id: "invoices.sendEmail.changeReplyToEmail",
              })}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              onCustomizeTemplate();
              close();
            }}
            className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-[#111827] hover:bg-[#F3F4F6]"
          >
            {intl.formatMessage({ id: "invoices.sendEmail.customizeTemplate" })}
          </button>
        </div>
      )}
    </DropdownMenu>
  );
}

type LanguageFieldErrors = Partial<
  Record<SendQuoteEmailLanguage, Partial<Record<"subject" | "message", string>>>
>;

function SendQuoteEmailLanguageContentPanel({
  language,
  subject,
  message,
  subjectError,
  messageError,
  sendMeCopy,
  attachmentFiles,
  attachmentsError,
  uploadedBytes,
  usagePercent,
  disabled,
  hidden,
  pdfFileName,
  attachQuotePdf,
  onSubjectChange,
  onMessageChange,
  onSendMeCopyChange,
  onAttachmentFilesChange,
  onAttachQuotePdfChange,
  onOpenPdf,
}: {
  language: SendQuoteEmailLanguage;
  subject: string;
  message: string;
  subjectError?: string;
  messageError?: string;
  sendMeCopy: boolean;
  attachmentFiles: UploadedFile[];
  attachmentsError?: string;
  uploadedBytes: number;
  usagePercent: number;
  disabled?: boolean;
  hidden: boolean;
  pdfFileName?: string;
  attachQuotePdf?: boolean;
  isPdfLoading?: boolean;
  onSubjectChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onSendMeCopyChange: (checked: boolean) => void;
  onAttachmentFilesChange: (files: UploadedFile[]) => void;
  onAttachQuotePdfChange?: (checked: boolean) => void;
  onOpenPdf?: () => void;
}) {
  const appIntl = useIntl();
  const isArabic = language === "ar";
  const tabIntl = SEND_QUOTE_EMAIL_INTL_BY_LANGUAGE[language];
  const subjectId = `send-quote-email-subject-${language}`;
  const messageId = `send-quote-email-message-${language}`;

  const label = (id: string, values?: Record<string, string>) =>
    tabIntl.formatMessage({ id }, values);

  const tabDir = isArabic ? "rtl" : "ltr";
  const textAlignClass = isArabic ? "text-right" : "text-left";
  const fieldLabelClass = `send-invoice-email-field-label text-sm font-medium text-[#374151] ${
    isArabic ? "block w-full text-right" : "text-left"
  }`;
  const fieldHeadingClass = `send-invoice-email-field-label text-sm font-semibold text-[#111827] ${
    isArabic ? "block w-full text-right" : "text-left"
  }`;
  const fieldMetaClass = `send-invoice-email-field-label text-xs text-[#6B7280] ${
    isArabic ? "block w-full text-right" : "text-left"
  }`;
  const tabPanelClass = [
    "flex flex-col gap-6 lg:flex-row",
    isArabic ? "send-invoice-email-tab-ar" : "send-invoice-email-tab-en",
  ].join(" ");
  const contentColumnClass = "flex min-w-0 basis-0 flex-[1.7] flex-col gap-4";
  const attachmentsColumnClass = "flex min-w-0 basis-0 flex-1 flex-col gap-4";

  return (
    <div
      role="tabpanel"
      hidden={hidden}
      dir={tabDir}
      className={tabPanelClass}
      aria-label={
        isArabic
          ? SEND_QUOTE_EMAIL_INTL_BY_LANGUAGE.ar.formatMessage({
              id: "invoices.sendEmail.languageArabic",
            })
          : SEND_QUOTE_EMAIL_INTL_BY_LANGUAGE.en.formatMessage({
              id: "invoices.sendEmail.languageEnglish",
            })
      }
    >
      <div className={contentColumnClass} dir={tabDir}>
        <div className="flex flex-col gap-1">
          <label htmlFor={subjectId} className={fieldLabelClass}>
            {label("invoices.sendEmail.subject")}
          </label>
          <SyncfusionInput
            id={subjectId}
            value={subject}
            change={(event: { value?: string }) => {
              onSubjectChange(event.value ?? "");
            }}
            disabled={disabled}
            error={!!subjectError}
            enableRtl={isArabic}
            className={isArabic ? "send-quote-email-ar-input" : undefined}
            htmlAttributes={{
              dir: tabDir,
              ...(isArabic ? { style: "text-align: right" } : {}),
            }}
          />
          {subjectError ? (
            <FieldErrorMessage message={subjectError} className="mt-0" />
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={messageId} className={fieldLabelClass}>
            {label("invoices.sendEmail.message")}
          </label>
          <textarea
            id={messageId}
            value={message}
            disabled={disabled}
            onChange={(event) => onMessageChange(event.target.value)}
            rows={10}
            dir={tabDir}
            className={`w-full resize-y rounded-md border bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:ring-2 focus:ring-[#111827]/10 ${textAlignClass} ${
              messageError ? "border-red-500" : "border-[#D1D5DB]"
            }`}
          />
          {messageError ? (
            <FieldErrorMessage message={messageError} className="mt-0" />
          ) : null}
        </div>

        <div
          dir={tabDir}
          className={
            isArabic
              ? "send-quote-email-ar-checkbox-row flex w-full [direction:rtl] justify-start"
              : undefined
          }
        >
          <SyncfusionCheckbox
            checked={sendMeCopy}
            change={onSendMeCopyChange}
            disabled={disabled}
            label={label("invoices.sendEmail.sendMeCopy")}
            enableRtl={isArabic}
            labelPosition="After"
            className={
              isArabic
                ? "send-quote-email-ar-checkbox"
                : "send-quote-email-en-checkbox"
            }
          />
        </div>
      </div>

      <div className={attachmentsColumnClass} dir={tabDir}>
        <div className="flex flex-col gap-3">
          <h3 className={fieldHeadingClass}>
            {label("invoices.sendEmail.attachmentsTitle")}
          </h3>

          <FileUpload
            browseLabel={label("invoices.sendEmail.uploadFiles")}
            dropLabel={label("invoices.sendEmail.uploadHint")}
            contentDir={isArabic ? "rtl" : "ltr"}
            className="send-quote-email-file-upload"
            maxFileSize={SEND_QUOTE_EMAIL_MAX_ATTACHMENTS_BYTES}
            maxTotalSize={SEND_QUOTE_EMAIL_MAX_ATTACHMENTS_BYTES}
            blockedExtensions={SEND_QUOTE_BLOCKED_ATTACHMENT_EXTENSIONS}
            blockedFileMessage={appIntl.formatMessage({
              id: "invoices.sendEmail.validation.fileTypeBlocked",
            })}
            maxTotalSizeMessage={appIntl.formatMessage(
              { id: "invoices.sendEmail.validation.attachmentsSizeLimit" },
              { limitMb: "10.00" },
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

          <div dir={tabDir}>
            <p className={fieldMetaClass}>
              {tabIntl.formatMessage(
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

          {pdfFileName ? (
            <div className="flex flex-col gap-2">
              <span className={fieldLabelClass}>
                {tabIntl.formatMessage({ id: "invoices.sendEmail.pdfFile" })}
              </span>
              <div
                dir={tabDir}
                className={`flex items-start gap-2 ${
                  isArabic
                    ? "send-quote-email-ar-checkbox-row w-full [direction:rtl] justify-start"
                    : ""
                }`}
              >
                <SyncfusionCheckbox
                  checked={!!attachQuotePdf}
                  change={onAttachQuotePdfChange}
                  disabled={disabled}
                  label=""
                  enableRtl={isArabic}
                  labelPosition="After"
                  className={
                    isArabic
                      ? "send-quote-email-ar-checkbox"
                      : "send-quote-email-en-checkbox"
                  }
                />
                <div className="min-w-0 flex-1 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2">
                  <div className={`flex items-center gap-2 ${isArabic ? "flex-row-reverse" : ""}`}>
                    <AttachmentTypeBadge fileName={pdfFileName} />
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={onOpenPdf}
                      className="min-w-0 truncate text-sm text-[#111827] underline underline-offset-2 hover:opacity-80 disabled:opacity-50 bg-transparent border-none cursor-pointer p-0"
                    >
                      {pdfFileName}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function SendQuoteEmailModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  modalTitle,
  defaultValues,
  templatesByLanguage,
  clientId,
  clientName = "",
  clientEmail,
  clientLanguageKey,
  defaultReplyTo,
  quote,
  templateContext,
  templateVariables: templateVariablesProp,
}: SendQuoteEmailModalProps) {
  const intl = useIntl();
  const isAppRtl = intl.locale.startsWith("ar");
  const profileData = useSelector(getProfileData);
  const effectiveTemplateContext = useMemo(
    () =>
      buildSendQuoteEmailTemplateContextFromProfile(
        profileData,
        templateContext,
      ),
    [profileData, templateContext],
  );
  const normalizedClientId =
    clientId != null && Number.isFinite(clientId) && clientId > 0
      ? clientId
      : null;

  const { data: contactsListRaw = [], isPending: isContactsLoading } =
    useGetContactsList(isOpen ? normalizedClientId : null);

  const contactOptions = useMemo(() => {
    const contacts = mapSendQuoteContactOptionsFromList(contactsListRaw);
    const hasPrimaryFromList = contacts.some((contact) => contact.isPrimary);
    const trimmedClientEmail = clientEmail?.trim() ?? "";

    return buildSendQuoteEmailContactOptions({
      primaryClient:
        !hasPrimaryFromList &&
        trimmedClientEmail &&
        isValidEmailAddress(trimmedClientEmail)
          ? {
              id: normalizedClientId ?? "client",
              name: clientName.trim() || trimmedClientEmail,
              email: trimmedClientEmail,
              ...(clientLanguageKey != null
                ? { languageKey: clientLanguageKey }
                : {}),
            }
          : null,
      contacts,
    });
  }, [
    clientEmail,
    clientLanguageKey,
    clientName,
    contactsListRaw,
    normalizedClientId,
  ]);

  const primaryToAppliedRef = useRef(false);
  const [showCcField, setShowCcField] = useState(
    (defaultValues.cc?.length ?? 0) > 0,
  );
  const [showReplyToField, setShowReplyToField] = useState(
    Boolean(defaultValues.replyTo?.trim()),
  );

  const { data: usersResponse = [], isPending: isUsersLoading } =
    useGetAllTeamMembers({ enabled: isOpen, showVerifiedOnly: true });

  const replyToOptions = useMemo(
    () => buildSendQuoteReplyToOptionsFromTeamMembers(usersResponse),
    [usersResponse],
  );

  const resolvedDefaultReplyTo = useMemo(() => {
    const candidate =
      defaultReplyTo?.trim() || defaultValues.replyTo?.trim() || "";
    if (!candidate) return replyToOptions[0]?.email ?? "";
    if (
      replyToOptions.some(
        (option) => option.email.toLowerCase() === candidate.toLowerCase(),
      )
    ) {
      return candidate;
    }
    return replyToOptions[0]?.email ?? candidate;
  }, [defaultReplyTo, defaultValues.replyTo, replyToOptions]);

  const defaultLanguage: SendQuoteEmailLanguage =
    defaultValues.language === 1 ? "ar" : "en";

  const [to, setTo] = useState<string[]>(defaultValues.to);
  const [cc, setCc] = useState<string[]>(defaultValues.cc ?? []);
  const [replyTo, setReplyTo] = useState(
    defaultValues.replyTo?.trim() || resolvedDefaultReplyTo,
  );
  const [activeLanguage, setActiveLanguage] =
    useState<SendQuoteEmailLanguage>(defaultLanguage);

  const resolvedTemplateVariables = useMemo(() => {
    if (quote) {
      return buildSendQuoteEmailTemplateVariables(quote, intl, {
        language: activeLanguage,
        dateFormat: effectiveTemplateContext.dateFormat,
        currencyCode: effectiveTemplateContext.currencyCode,
        companyName: effectiveTemplateContext.companyName,
        companyEmail: effectiveTemplateContext.companyEmail,
        companyPhoneCountryCode:
          effectiveTemplateContext.companyPhoneCountryCode,
        companyPhoneNationalNumber:
          effectiveTemplateContext.companyPhoneNationalNumber,
      });
    }
    return templateVariablesProp;
  }, [
    activeLanguage,
    effectiveTemplateContext,
    quote,
    intl,
    templateVariablesProp,
  ]);

  const [contentByLanguage, setContentByLanguage] =
    useState<QuoteEmailTemplatesByLanguage>(() =>
      buildInitialContentByLanguage(
        defaultValues,
        templatesByLanguage,
        quote,
        effectiveTemplateContext,
        templateVariablesProp,
        intl,
      ),
    );
  const [sendMeCopy, setSendMeCopy] = useState(defaultValues.sendMeCopy);
  const [attachQuotePdf, setAttachQuotePdf] = useState(
    defaultValues.attach_quote_pdf,
  );
  const [attachmentFiles, setAttachmentFiles] = useState<UploadedFile[]>(() =>
    filesToUploadedFiles(defaultValues.attachments),
  );
  const [fieldErrors, setFieldErrors] = useState<{
    to?: string;
    cc?: string;
    replyTo?: string;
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

  const mainClientLanguageKey = useMemo(() => {
    const primaryContact = contactOptions.find((contact) => contact.isPrimary);
    return clientLanguageKey ?? primaryContact?.languageKey;
  }, [clientLanguageKey, contactOptions]);

  const applyLanguageFromToRecipients = useCallback(
    (toEmails: string[]) => {
      const language = resolveSendInvoiceEmailLanguageFromToRecipients({
        toEmails,
        contactOptions,
        mainClientLanguageKey,
        fallback: defaultLanguage,
      });
      if (language) {
        setActiveLanguage(language);
      }
    },
    [contactOptions, defaultLanguage, mainClientLanguageKey],
  );

  useEffect(() => {
    if (!isOpen || isContactsLoading) return;
    applyLanguageFromToRecipients(to);
  }, [applyLanguageFromToRecipients, isContactsLoading, isOpen, to]);

  useEffect(() => {
    if (!isOpen || isContactsLoading) return;
    if (primaryToAppliedRef.current) return;

    const primaryContact = contactOptions.find((contact) => contact.isPrimary);
    const primaryEmail = primaryContact?.email;
    if (!primaryEmail || !isValidEmailAddress(primaryEmail)) return;

    primaryToAppliedRef.current = true;
    const trimmedClientEmail = clientEmail?.trim() ?? "";
    const primaryEmailLower = primaryEmail.toLowerCase();

    setTo((current) => {
      if (current.length === 0) return [primaryEmail];
      if (current.some((email) => email.toLowerCase() === primaryEmailLower)) {
        return current;
      }
      if (
        current.length === 1 &&
        trimmedClientEmail &&
        current[0].toLowerCase() === trimmedClientEmail.toLowerCase()
      ) {
        return [primaryEmail];
      }
      return current;
    });
  }, [clientEmail, contactOptions, isContactsLoading, isOpen]);

  useEffect(() => {
    if (!isOpen || isUsersLoading || replyToOptions.length === 0) return;
    if (!showReplyToField) return;
    setReplyTo((current) => {
      const trimmed = current.trim();
      if (
        trimmed &&
        replyToOptions.some(
          (option) => option.email.toLowerCase() === trimmed.toLowerCase(),
        )
      ) {
        return trimmed;
      }
      return resolvedDefaultReplyTo;
    });
  }, [
    isOpen,
    isUsersLoading,
    replyToOptions,
    resolvedDefaultReplyTo,
    showReplyToField,
  ]);

  useEffect(() => {
    if (!isOpen) {
      primaryToAppliedRef.current = false;
      return;
    }
    primaryToAppliedRef.current = false;
    setTo(defaultValues.to);
    setCc(defaultValues.cc ?? []);
    setReplyTo(defaultValues.replyTo?.trim() || "");
    setShowCcField((defaultValues.cc?.length ?? 0) > 0);
    setShowReplyToField(Boolean(defaultValues.replyTo?.trim()));
    setActiveLanguage(parseSendQuoteEmailLanguage(defaultValues.language));
    setContentByLanguage(
      buildInitialContentByLanguage(
        defaultValues,
        templatesByLanguage,
        quote,
        effectiveTemplateContext,
        templateVariablesProp,
        intl,
      ),
    );
    setSendMeCopy(defaultValues.sendMeCopy);
    setAttachQuotePdf(defaultValues.attach_quote_pdf);
    setAttachmentFiles((prev) => {
      prev.forEach((file) => {
        if (file.url.startsWith("blob:")) {
          URL.revokeObjectURL(file.url);
        }
      });
      return filesToUploadedFiles(defaultValues.attachments);
    });
    setFieldErrors({ byLanguage: {} });
  }, [
    defaultValues,
    intl,
    effectiveTemplateContext,
    quote,
    isOpen,
    templateVariablesProp,
    templatesByLanguage,
  ]);

  const handleCustomizeTemplate = () => {
    window.open(
      SEND_QUOTE_EMAIL_SETTINGS_PATH,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const handleShowCcField = () => {
    setShowCcField(true);
    setCc([]);
  };

  const handleShowReplyToField = () => {
    setShowReplyToField(true);
    setReplyTo((current) => current.trim() || resolvedDefaultReplyTo);
  };

  const handleHideReplyToField = () => {
    setShowReplyToField(false);
    setReplyTo("");
    setFieldErrors((prev) => ({ ...prev, replyTo: undefined }));
  };

  const updateLanguageContent = (
    language: SendQuoteEmailLanguage,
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

  const openQuotePdfInNewTab = useCallback(() => {
    const lang = localStorage.getItem("lang") ?? "";
    window.open(
      `/quotes/${quote?.id}/pdf${lang ? `?lang=${activeLanguage}` : ""}`,
      "_blank",
      "noopener,noreferrer",
    );
  }, [quote?.id, activeLanguage]);

  const handleSubmit = () => {
    const activeContent = contentByLanguage[activeLanguage];
    const attachments = extractFilesFromUploadedFiles(attachmentFiles);
    const payload = prepareSendQuoteEmailPayloadForSubmit(
      {
        to,
        language: serializeSendQuoteEmailLanguage(activeLanguage),
        subject: activeContent.subject,
        message: activeContent.message,
        sendMeCopy,
        attach_quote_pdf: attachQuotePdf,
        attachments,
        ...(showCcField && cc.length > 0 ? { cc } : {}),
        ...(showReplyToField && replyTo.trim()
          ? { replyTo: replyTo.trim() }
          : {}),
      },
      resolvedTemplateVariables,
    );
    const errors = validateSendQuoteEmailPayload(payload, intl);

    const byLanguage: LanguageFieldErrors = {};
    if (errors.subject || errors.message) {
      byLanguage[activeLanguage] = {
        subject: errors.subject,
        message: errors.message,
      };
    }

    setFieldErrors({
      to: errors.to,
      cc: errors.cc,
      replyTo: errors.replyTo,
      attachments: errors.attachments,
      byLanguage,
    });

    if (Object.keys(errors).length > 0) return;
    onSubmit(payload);
  };

  const footer = (
    <>
      <SyncfusionButton
        variant="outline"
        onClick={onClose}
        disabled={isSubmitting}
      >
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
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-[#374151]">
              {intl.formatMessage({ id: "invoices.sendEmail.to" })}
            </label>
            <div className="flex items-start gap-1">
              <div className="min-w-0 flex-1">
                <EmailTagsField
                  emails={to}
                  onChange={(next) => {
                    setTo(next);
                    if (fieldErrors.to) {
                      setFieldErrors((prev) => ({ ...prev, to: undefined }));
                    }
                  }}
                  error={fieldErrors.to}
                  disabled={isSubmitting || isContactsLoading}
                  contactOptions={contactOptions}
                  hideLabel
                />
              </div>
              <SendQuoteEmailMoreActionsMenu
                showCcField={showCcField}
                showReplyToField={showReplyToField}
                disabled={isSubmitting}
                isRTL={isAppRtl}
                onShowCcField={handleShowCcField}
                onShowReplyToField={handleShowReplyToField}
                onCustomizeTemplate={handleCustomizeTemplate}
              />
            </div>
          </div>

          {showCcField ? (
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-[#374151]">
                {intl.formatMessage({ id: "invoices.sendEmail.cc" })}
              </label>
              <div className="flex items-start gap-1">
                <div className="min-w-0 flex-1">
                  <EmailTagsField
                    emails={cc}
                    onChange={(next) => {
                      setCc(next);
                      if (fieldErrors.cc) {
                        setFieldErrors((prev) => ({ ...prev, cc: undefined }));
                      }
                    }}
                    error={fieldErrors.cc}
                    disabled={isSubmitting || isContactsLoading}
                    contactOptions={contactOptions}
                    hideLabel
                    placeholderMessageId="invoices.sendEmail.ccPlaceholder"
                    hintMessageId="invoices.sendEmail.toHint"
                  />
                </div>
                <div className="mt-[2px] h-10 w-10 shrink-0" aria-hidden />
              </div>
            </div>
          ) : null}

          {showReplyToField ? (
            <div className="flex items-start gap-1">
              <div className="min-w-0 flex-1">
                <ReplyToUserDropdownField
                  value={replyTo}
                  onChange={(next) => {
                    setReplyTo(next);
                    if (fieldErrors.replyTo) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        replyTo: undefined,
                      }));
                    }
                  }}
                  error={fieldErrors.replyTo}
                  disabled={isSubmitting}
                  isLoading={isUsersLoading}
                  options={replyToOptions}
                />
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                className="mt-[24px] flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] disabled:opacity-50"
                aria-label={intl.formatMessage({ id: "remove" })}
                onClick={handleHideReplyToField}
              >
                <HiXMark className="h-5 w-5" aria-hidden />
              </button>
            </div>
          ) : null}

          <div className="border-b border-[#E5E7EB]">
            <div
              role="tablist"
              className={`send-quote-email-tablist flex`}
              dir="ltr"
            >
              {EMAIL_LANGUAGE_TABS.map((tabLanguage) => {
                const isActive = activeLanguage === tabLanguage;
                const tabLabel = SEND_QUOTE_EMAIL_INTL_BY_LANGUAGE[
                  tabLanguage
                ].formatMessage({
                  id:
                    tabLanguage === "en"
                      ? "invoices.sendEmail.languageEnglish"
                      : "invoices.sendEmail.languageArabic",
                });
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
            <SendQuoteEmailLanguageContentPanel
              key={tabLanguage}
              language={tabLanguage}
              hidden={activeLanguage !== tabLanguage}
              subject={contentByLanguage[tabLanguage].subject}
              message={contentByLanguage[tabLanguage].message}
              subjectError={fieldErrors.byLanguage[tabLanguage]?.subject}
              messageError={fieldErrors.byLanguage[tabLanguage]?.message}
              sendMeCopy={sendMeCopy}
              attachmentFiles={attachmentFiles}
              attachmentsError={fieldErrors.attachments}
              uploadedBytes={sumUploadedFileBytes(attachmentFiles)}
              usagePercent={Math.min(
                100,
                (sumUploadedFileBytes(attachmentFiles) /
                  SEND_QUOTE_EMAIL_MAX_ATTACHMENTS_BYTES) *
                  100,
              )}
              disabled={isSubmitting}
              pdfFileName={
                quote ? buildQuotePdfFileName(quote.quoteNumber) : undefined
              }
              attachQuotePdf={attachQuotePdf}
              onAttachQuotePdfChange={setAttachQuotePdf}
              onOpenPdf={openQuotePdfInNewTab}
              onSubjectChange={(value) =>
                updateLanguageContent(tabLanguage, "subject", value)
              }
              onMessageChange={(value) =>
                updateLanguageContent(tabLanguage, "message", value)
              }
              onSendMeCopyChange={setSendMeCopy}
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
