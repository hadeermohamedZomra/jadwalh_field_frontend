import { useCallback, useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { Modal, SyncfusionButton } from "@jadwalh-field/ui";
import {
  useGetEmailTemplate,
  useUpdateEmailTemplate,
  type EmailTemplatePayload,
  type EmailTemplateType,
} from "@/services/email-templates-service";
import { EMAIL_TEMPLATE_CONFIG } from "../emailTemplateVariables";
import { TemplateEditor } from "./TemplateEditor";
import { TemplatePreview } from "./TemplatePreview";

export interface EditEmailTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  type?: EmailTemplateType;
}

const LANGUAGE_TABS = ["en", "ar"] as const;
type TemplateLanguage = (typeof LANGUAGE_TABS)[number];

function EmailTemplateModalSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-4">
      <div className="h-10 animate-pulse rounded bg-gray-200" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="h-[38px] animate-pulse rounded bg-gray-200" />
          <div className="h-[220px] animate-pulse rounded bg-gray-200" />
          <div className="flex justify-between gap-3">
            <div className="h-[38px] w-20 animate-pulse rounded bg-gray-200" />
            <div className="h-[38px] w-32 animate-pulse rounded bg-gray-200" />
          </div>
        </div>
        <div className="h-[320px] animate-pulse rounded bg-gray-200" />
      </div>
    </div>
  );
}

function mergeWithDefaults(
  data: EmailTemplatePayload,
  defaults: EmailTemplatePayload,
): EmailTemplatePayload {
  return {
    subject_en: data.subject_en || defaults.subject_en,
    subject_ar: data.subject_ar || defaults.subject_ar,
    body_en: data.body_en || defaults.body_en,
    body_ar: data.body_ar || defaults.body_ar,
  };
}

function isLanguageComplete(
  form: EmailTemplatePayload,
  lang: TemplateLanguage,
): boolean {
  const subject = lang === "en" ? form.subject_en : form.subject_ar;
  const body = lang === "en" ? form.body_en : form.body_ar;
  return subject.trim().length > 0 && body.trim().length > 0;
}

function firstIncompleteLanguageTab(form: EmailTemplatePayload): number {
  const index = LANGUAGE_TABS.findIndex(
    (lang) => !isLanguageComplete(form, lang),
  );
  return index >= 0 ? index : 0;
}

function getSystemLanguageTabIndex(locale: string): number {
  return locale.startsWith("ar") ? 1 : 0;
}

function languageTabLabel(
  intl: ReturnType<typeof useIntl>,
  lang: TemplateLanguage,
) {
  return intl.formatMessage({
    id:
      lang === "en"
        ? "settings.emailsTextMessages.languageEnglish"
        : "settings.emailsTextMessages.languageArabic",
  });
}

function emailContentTabLabel(
  intl: ReturnType<typeof useIntl>,
  lang: TemplateLanguage,
) {
  return intl.formatMessage({
    id:
      lang === "ar"
        ? "settings.emailsTextMessages.emailTabAr"
        : "settings.emailsTextMessages.emailTab",
  });
}

export function EditEmailTemplateModal({
  isOpen,
  onClose,
  type = "new-invoice",
}: EditEmailTemplateModalProps) {
  const intl = useIntl();
  const isMobile = useMediaQuery("(max-width: 768px)");
  const config = EMAIL_TEMPLATE_CONFIG[type];
  const { titleKey, variableGroups, defaults } = config;

  const [form, setForm] = useState<EmailTemplatePayload>(defaults);
  const [apiDefaultTemplate, setApiDefaultTemplate] =
    useState<EmailTemplatePayload>(defaults);
  const [activeLangTab, setActiveLangTab] = useState(0);
  const [showValidation, setShowValidation] = useState(false);
  const [hasSeededForm, setHasSeededForm] = useState(false);

  const activeLang = LANGUAGE_TABS[activeLangTab] ?? "en";
  const activeSubject =
    activeLang === "en" ? form.subject_en : form.subject_ar;
  const activeBody = activeLang === "en" ? form.body_en : form.body_ar;
  const isFormValid = LANGUAGE_TABS.every((lang) =>
    isLanguageComplete(form, lang),
  );

  const { data, isPending, isError } = useGetEmailTemplate(type, {
    enabled: isOpen,
  });

  const updateMutation = useUpdateEmailTemplate(type, {
    onSuccess: onClose,
  });

  useEffect(() => {
    if (!isOpen) {
      setShowValidation(false);
      setHasSeededForm(false);
      setForm(defaults);
      setApiDefaultTemplate(defaults);
      return;
    }

    setActiveLangTab(getSystemLanguageTabIndex(intl.locale));

    if ((data || isError) && !hasSeededForm) {
      if (data) {
        setApiDefaultTemplate(mergeWithDefaults(data.defaultTemplate, defaults));
        setForm(mergeWithDefaults(data.template, defaults));
      } else {
        setApiDefaultTemplate({ ...defaults });
        setForm({ ...defaults });
      }
      setHasSeededForm(true);
    }
  }, [data, defaults, hasSeededForm, intl.locale, isError, isOpen]);

  const handleReset = useCallback(() => {
    setForm({ ...mergeWithDefaults(apiDefaultTemplate, defaults) });
    setShowValidation(false);
  }, [apiDefaultTemplate, defaults]);

  const handleSave = useCallback(() => {
    if (!isFormValid) {
      setShowValidation(true);
      setActiveLangTab(firstIncompleteLanguageTab(form));
      return;
    }
    updateMutation.mutate(form);
  }, [form, isFormValid, updateMutation]);

  const updateSubject = useCallback(
    (lang: TemplateLanguage, value: string) => {
      setForm((prev) =>
        lang === "en"
          ? { ...prev, subject_en: value }
          : { ...prev, subject_ar: value },
      );
    },
    [],
  );

  const updateBody = useCallback(
    (lang: TemplateLanguage, value: string) => {
      setForm((prev) =>
        lang === "en"
          ? { ...prev, body_en: value }
          : { ...prev, body_ar: value },
      );
    },
    [],
  );

  const isLoading = isOpen && isPending && !hasSeededForm;
  const modalTitle = useMemo(
    () => intl.formatMessage({ id: titleKey }),
    [intl, titleKey],
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={modalTitle}
        maxWidth={isMobile ? "calc(100vw - 24px)" : "920px"}
        className="email-template-modal modal-scroll-layout modal-no-focus-scroll"
        closeButtonLabel={intl.formatMessage({
          id: "settings.emailsTextMessages.modalClose",
        })}
        footer={
          <>
            <SyncfusionButton
              type="button"
              variant="outline"
              disabled={updateMutation.isPending}
              onClick={onClose}
            >
              {intl.formatMessage({ id: "settings.emailsTextMessages.cancel" })}
            </SyncfusionButton>
            <SyncfusionButton
              type="button"
              variant="primary"
              disabled={updateMutation.isPending || isLoading}
              onClick={handleSave}
            >
              {intl.formatMessage({ id: "settings.emailsTextMessages.save" })}
            </SyncfusionButton>
          </>
        }
      >
        <div className="modal-scroll-body px-4 pb-4">
        {isLoading ? (
          <EmailTemplateModalSkeleton />
        ) : (
          <div className="flex min-w-0 flex-col">
            <div className="-mx-4 border-b border-[#E5E7EB] bg-white px-4">
              <div role="tablist" className="flex" dir="ltr">
                {LANGUAGE_TABS.map((lang, index) => {
                  const isActive = activeLangTab === index;
                  return (
                    <button
                      key={lang}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveLangTab(index)}
                      className={`me-6 py-3 text-sm font-medium transition-colors ${
                        isActive
                          ? "border-b-2 border-[#4F46E5] text-[#4F46E5]"
                          : "border-b-2 border-transparent text-[#6B7280] hover:text-[#111827]"
                      }`}
                    >
                      {languageTabLabel(intl, lang)}
                    </button>
                  );
                })}
              </div>
              <div
                role="tablist"
                aria-label={emailContentTabLabel(intl, activeLang)}
                className="flex border-t border-[#E5E7EB]"
                dir={activeLang === "ar" ? "rtl" : "ltr"}
              >
                <span
                  role="tab"
                  aria-selected
                  className="border-b-2 border-[#4F46E5] py-2.5 text-sm font-medium text-[#4F46E5]"
                >
                  {emailContentTabLabel(intl, activeLang)}
                </span>
              </div>
            </div>

            <div className="pt-4">
              <div
                role="tabpanel"
                dir={activeLang === "ar" ? "rtl" : "ltr"}
                className={`grid min-h-0 gap-4 ${
                  isMobile ? "grid-cols-1" : "grid-cols-2"
                } ${activeLang === "ar" ? "email-template-lang-ar" : "email-template-lang-en"}`}
              >
                <TemplateEditor
                  key={activeLang}
                  subject={activeSubject}
                  body={activeBody}
                  activeLang={activeLang}
                  variableGroups={variableGroups}
                  onSubjectChange={(value) => updateSubject(activeLang, value)}
                  onBodyChange={(value) => updateBody(activeLang, value)}
                  onReset={handleReset}
                  showValidation={showValidation}
                  disabled={updateMutation.isPending}
                />
                <TemplatePreview
                  subject={activeSubject}
                  body={activeBody}
                  activeLang={activeLang}
                  variableGroups={variableGroups}
                />
              </div>
            </div>
          </div>
        )}
        </div>
      </Modal>
      <style>{`
        /*
         * Global [dir="ltr"] * { text-align: left } beats nested dir="rtl" on
         * descendants — force RTL for Arabic template fields and preview.
         * unicode-bidi: plaintext keeps the caret next to Latin runs (e.g. ggg,
         * {{VARS}}) inside RTL paragraphs on WebKit/iOS.
         */
        .email-template-lang-ar .email-template-message-textarea,
        .email-template-lang-ar .email-template-preview,
        .email-template-lang-ar .email-template-preview-subject,
        .email-template-lang-ar .email-template-preview-body,
        .email-template-lang-ar .email-template-field-label {
          direction: rtl !important;
          text-align: right !important;
        }
        .email-template-lang-en .email-template-message-textarea {
          direction: ltr !important;
          text-align: left !important;
        }
        .email-template-message-textarea,
        .email-template-message-textarea:focus {
          unicode-bidi: plaintext;
          /*
           * Global `textarea:focus { scroll-margin: 30vh }` is more specific
           * than a class alone and makes iOS jump when focusing the message
           * field — keep margins tight for this editor.
           */
          scroll-margin-top: 12px !important;
          scroll-margin-bottom: 12px !important;
        }
        /* This modal scrolls `.modal-scroll-body`, not `.e-dlg-content`. */
        .email-template-modal.modal-scroll-layout .modal-scroll-body {
          scroll-padding-top: 12px;
          scroll-padding-bottom: 12px;
        }
        html[data-keyboard-open] .email-template-modal.modal-scroll-layout .modal-scroll-body {
          scroll-padding-top: 12px;
          scroll-padding-bottom: 12px;
        }
      `}</style>
    </>
  );
}
