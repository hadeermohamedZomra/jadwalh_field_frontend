import { useCallback, useEffect, useRef, useState } from "react";
import {
  Modal,
  SyncfusionCheckbox,
  SyncfusionInput,
  SyncfusionSelect,
  SyncfusionSwitch,
  FieldErrorMessage,
  PhoneInput,
  mapCountriesToPhoneOptions,
} from "@jadwalh-field/ui";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { useCountries } from "@/services/auth-service";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
import { useGetEnums } from "@/services/global-service";
import type { Contact } from "@/services/types";
import {
  getBackendErrorMessage,
  setFormErrorsFromBackend,
} from "@/utils/form-errors";
import {
  buildInvitationLanguageSelectOptions,
  getDefaultEnglishLanguageKey,
  resolveClientLanguageKey,
} from "@/modules/clients/utils/clientLanguage";
import { ClientLanguageSelect } from "@/modules/clients/components/clientForm/ClientLanguageSelect";
import { toast } from "react-toastify";

const ADD_CONTACT_FORM_ID = "add-contact-modal-form";

export interface AddContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * When submitViaApi is false (default): called with form data; parent adds contact to client form state (add/edit client).
   * When submitViaApi is true: called with form data; parent submits contact via API (e.g. add contact to address).
   */
  onSave?: (data: Contact) => void | Promise<unknown>;
  /** When true, contact is submitted through API by the parent (e.g. PropertyDetailsPage). When false, data is added to form only (ClientForm). */
  submitViaApi?: boolean;
  /** When submitViaApi is true, pass mutation pending state so the modal can show loading and disable Save. */
  isSubmitting?: boolean;
  initialValues?: Contact;
  /** Errors from parent (e.g. API validation); key = field name, value = error message */
  externalErrors?: Record<string, string>;
  isPropertyBilling?: boolean;
}

export function AddContactModal({
  isOpen,
  onClose,
  onSave,
  isSubmitting = false,
  initialValues,
  externalErrors,
  isPropertyBilling = false,
}: AddContactModalProps) {
  const { formatMessage } = useIntl();
  const [isLocalSubmitting, setIsLocalSubmitting] = useState(false);
  const enums: any = useGetEnums();
  const { data: countriesList } = useCountries();
  const phoneCountryOptions = mapCountriesToPhoneOptions(countriesList ?? []);
  const titleOptions =
    typeof enums?.title_enums === "object" && enums.title_enums !== null
      ? Object.entries(enums.title_enums).map(([text, value]) => ({
          value: value as number,
          text: text as string,
        }))
      : [];
  const languageOptions = buildInvitationLanguageSelectOptions(enums);
  const defaultLanguageKey = getDefaultEnglishLanguageKey(languageOptions);

  const {
    control,
    clearErrors,
    setError,
    reset,
    getValues,
    trigger,
    handleSubmit,
    formState: { errors },
  } = useForm<Contact>({
    defaultValues: {
      title: 0,
      first_name: "",
      last_name: "",
      role: "",
      language: defaultLanguageKey,
      phone_country_code: "",
      phone_national_number: "",
      email: "",
      is_billing: false,
      outstanding_quote_follow_ups: true,
      overdue_invoice_follow_ups: true,
      upcoming_assessment_or_visit_reminders: true,
      job_closure_follow_ups: true,
    },
  });

  const scrollToFirstError = () => {
    setTimeout(() => {
      document
        .querySelector(
          ".syncfusion-input-has-error, .syncfusion-select-has-error, [data-rhf-field-error='true']",
        )
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const prevOpenRef = useRef(false);
  useEffect(() => {
    const justOpened = isOpen && !prevOpenRef.current;
    prevOpenRef.current = isOpen;
    if (justOpened) {
      if (initialValues) {
        reset({
          ...initialValues,
          language: resolveClientLanguageKey(initialValues, defaultLanguageKey),
        });
      } else {
        reset({
          title: 0,
          first_name: "",
          last_name: "",
          role: "",
          language: defaultLanguageKey,
          phone_country_code: getBrowserDialCode(),
          phone_national_number: "",
          email: "",
          is_billing: false,
          outstanding_quote_follow_ups: true,
          overdue_invoice_follow_ups: true,
          upcoming_assessment_or_visit_reminders: true,
          job_closure_follow_ups: true,
        });
      }
    }
  }, [isOpen, initialValues, reset, defaultLanguageKey]);

  useEffect(() => {
    if (isOpen && externalErrors && Object.keys(externalErrors).length > 0) {
      Object.entries(externalErrors).forEach(([field, message]) => {
        setError(field as keyof Contact, { type: "server", message });
      });
      scrollToFirstError();
    }
  }, [isOpen, externalErrors, setError]);

  useEffect(() => {
    if (!isSubmitting) {
      setIsLocalSubmitting(false);
    }
  }, [isSubmitting]);

  useEffect(() => {
    if (!isOpen) {
      setIsLocalSubmitting(false);
    }
  }, [isOpen]);

  const isSavePending = isSubmitting || isLocalSubmitting;

  // When submitViaApi is false: parent adds to form (ClientForm). When true: parent submits via API (e.g. PropertyDetailsPage).
  const handleSave = handleSubmit(async (data) => {
    if (!onSave || isSavePending) return;

    setIsLocalSubmitting(true);
    try {
      const maybePromise = onSave(data as Contact);
      if (
        maybePromise != null &&
        typeof (maybePromise as Promise<unknown>).then === "function"
      ) {
        await (maybePromise as Promise<unknown>);
      }
    } catch (error: unknown) {
      const applied = setFormErrorsFromBackend<Contact>({
        error,
        setError,
        skipUnmappedFields: true,
        fieldMap: {
          title: "title",
          first_name: "first_name",
          last_name: "last_name",
          role: "role",
          email: "email",
          phone_country_code: "phone_country_code",
          phone_national_number: "phone_national_number",
        },
      });
      if (applied) {
        scrollToFirstError();
      } else {
        const msg = getBackendErrorMessage(error);
        if (msg) {
          toast.error(msg);
        } else {
          toast.error(formatMessage({ id: "auth.errorGeneric" }));
        }
      }
    } finally {
      if (!isSubmitting) {
        setIsLocalSubmitting(false);
      }
    }
  });

  /**
   * Blur any focused field inside the form, then submit on the next frame so
   * Syncfusion inputs flush their value and the modal layout/focus handlers
   * finish before Save runs (avoids needing a second click).
   */
  const requestSaveFromFooter = useCallback(
    (e?: React.BaseSyntheticEvent) => {
      e?.preventDefault?.();
      if (isSavePending) return;
      const root = document.getElementById(ADD_CONTACT_FORM_ID);
      const ae = document.activeElement;
      if (root && ae instanceof HTMLElement && root.contains(ae)) {
        ae.blur();
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          void handleSave();
        });
      });
    },
    [handleSave, isSavePending],
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        className="add-contact-modal-dialog modal-scroll-layout"
        title={
          initialValues
            ? formatMessage({ id: "addClient.editContact" })
            : formatMessage({ id: "clients.addContact.title" })
        }
        maxWidth="548px"
        contentClassName="add-contact-modal-shell flex min-h-0 flex-1 flex-col overflow-hidden"
        footer={
          <>
            <button
              type="button"
              disabled={isSavePending}
              className="cursor-pointer inline-flex min-h-10 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#111827] shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => {
                if (isSavePending) return;
                onClose();
              }}
            >
              {formatMessage({ id: "settings.cancel" })}
            </button>
            <button
              type="submit"
              form={ADD_CONTACT_FORM_ID}
              disabled={isSavePending}
              onPointerDownCapture={(e) => {
                if (isSavePending || e.button !== 0) return;
                const formEl = document.getElementById(ADD_CONTACT_FORM_ID);
                const ae = document.activeElement;
                if (
                  formEl &&
                  ae instanceof HTMLElement &&
                  formEl.contains(ae) &&
                  ae !== e.currentTarget
                ) {
                  ae.blur();
                }
              }}
              className="cursor-pointer inline-flex min-h-10 items-center justify-center rounded-lg border border-black bg-black px-4 py-2 text-sm font-medium text-white shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSavePending
                ? formatMessage({ id: "loading" })
                : formatMessage({ id: "settings.save" })}
            </button>
          </>
        }
      >
        <div className="modal-scroll-body">
          <form
            id={ADD_CONTACT_FORM_ID}
            className="add-contact-modal-form flex flex-col gap-4 px-4 pt-4 pb-2"
            onSubmit={requestSaveFromFooter}
          >
            <div className="flex w-full min-w-0 flex-col gap-2 min-[551px]:flex-row min-[551px]:items-start">
              <Controller
                name="title"
                control={control}
                rules={{
                  validate: (value) =>
                    value !== undefined && value !== null && value !== ""
                      ? true
                      : formatMessage({ id: "validation.select" }),
                }}
                render={({ field }) => (
                  <div className="flex w-full flex-col gap-1 min-[551px]:w-[117px] min-[551px]:min-w-[117px] min-[551px]:max-w-[117px] min-[551px]:shrink-0">
                    <SyncfusionSelect
                      key={
                        titleOptions.find((o) => o.value === field.value)
                          ?.value ?? field.value
                      }
                      label={formatMessage({
                        id: "clients.addContact.titleLabel",
                      })}
                      placeholder={formatMessage({
                        id: "clients.addContact.titleNone",
                      })}
                      dataSource={titleOptions}
                      value={field.value ?? 0}
                      change={(e: { value?: number }) =>
                        field.onChange(
                          typeof (e as { value?: number })?.value === "number"
                            ? (e as { value?: number }).value
                            : 0,
                        )
                      }
                      error={!!errors.title}
                    />
                    <ErrorMessage
                      errors={errors}
                      name="title"
                      render={({ message }) => (
                        <FieldErrorMessage message={message} className="mt-1" />
                      )}
                    />
                  </div>
                )}
              />
              <div className="flex flex-col gap-1">
                <div className="flex min-w-0 w-full flex-1 flex-row gap-2">
                  <Controller
                    name="first_name"
                    control={control}
                    rules={{
                      validate: (value) => {
                        const fn = (value ?? "").trim();
                        const ln = (getValues("last_name") ?? "").trim();
                        if (!fn && !ln) {
                          return formatMessage({
                            id: "addClient.validation.firstOrLastNameRequired",
                          });
                        }
                        if (fn && !FORM_REGEX_VALIDATORS.textOnly.test(fn)) {
                          return formatMessage({ id: "validation.alphaOnly" });
                        }
                        return true;
                      },
                    }}
                    render={({ field }) => (
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <SyncfusionInput
                          label={formatMessage({
                            id: "clients.addContact.firstName",
                          })}
                          placeholder={formatMessage({
                            id: "clients.addContact.firstName",
                          })}
                          value={field.value}
                          change={(e: { value?: string }) => {
                            field.onChange(
                              (e as { value?: string })?.value ?? "",
                            );
                            void trigger("last_name");
                          }}
                          error={!!errors.first_name}
                        />
                      </div>
                    )}
                  />

                  <Controller
                    name="last_name"
                    control={control}
                    rules={{
                      validate: (value) => {
                        const fn = (getValues("first_name") ?? "").trim();
                        const ln = (value ?? "").trim();
                        if (!fn && !ln) {
                          return true;
                        }
                        if (ln && !FORM_REGEX_VALIDATORS.textOnly.test(ln)) {
                          return formatMessage({ id: "validation.alphaOnly" });
                        }
                        return true;
                      },
                    }}
                    render={({ field }) => (
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <SyncfusionInput
                          label={formatMessage({
                            id: "clients.addContact.lastName",
                          })}
                          placeholder={formatMessage({
                            id: "clients.addContact.lastName",
                          })}
                          value={field.value}
                          change={(e: { value?: string }) => {
                            field.onChange(
                              (e as { value?: string })?.value ?? "",
                            );
                            void trigger("first_name");
                          }}
                          error={!!errors.last_name}
                        />
                        <ErrorMessage
                          errors={errors}
                          name="last_name"
                          render={({ message }) => (
                            <FieldErrorMessage
                              message={message}
                              className="mt-1"
                            />
                          )}
                        />
                      </div>
                    )}
                  />
                </div>
                <ErrorMessage
                  errors={errors}
                  name="first_name"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>
            </div>

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <div className="flex flex-col gap-1">
                  <SyncfusionInput
                    label={formatMessage({ id: "clients.addContact.role" })}
                    placeholder={formatMessage({
                      id: "clients.addContact.role",
                    })}
                    value={field.value}
                    change={(e: { value?: string }) =>
                      field.onChange((e as { value?: string })?.value ?? "")
                    }
                    error={!!errors.role}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="role"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
              )}
            />

            <ClientLanguageSelect
              control={control}
              name="language"
              errors={errors}
              id="add-contact-language"
              defaultLanguageKey={defaultLanguageKey}
              repositionPopupOnOpen
              zIndex={1_000_000}
            />

            <Controller
              name="is_billing"
              control={control}
              render={({ field }) => (
                <SyncfusionCheckbox
                  checked={field.value ?? false}
                  change={(checked) => field.onChange(checked)}
                  label={formatMessage({
                    id: isPropertyBilling
                      ? "clients.addContact.billingProperty"
                      : "clients.addContact.billingContact",
                  })}
                />
              )}
            />

            <div className="border-b border-[#E5E7EB]" />

            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-[#111827]">
                {formatMessage({ id: "clients.addContact.communication" })}
              </h3>

              <div
                className="flex flex-col gap-1"
                data-rhf-field-error={
                  errors.phone_national_number ? "true" : undefined
                }
              >
                <Controller
                  name="phone_country_code"
                  control={control}
                  render={({ field: codeField }) => (
                    <Controller
                      name="phone_national_number"
                      control={control}
                      rules={{
                        validate: (value) => {
                          const p = (value ?? "").trim();
                          if (p.length === 0) {
                            return true;
                          }
                          if (!FORM_REGEX_VALIDATORS.numbersOnly.test(p)) {
                            return formatMessage({
                              id: "addClient.validation.phoneDigitsOnly",
                            });
                          }
                          if (p.length < 7 || p.length > 15) {
                            return formatMessage({
                              id: "addClient.validation.phoneLength",
                            });
                          }
                          return true;
                        },
                      }}
                      render={({ field: numberField }) => (
                        <PhoneInput
                          label={formatMessage({ id: "auth.mobileNumber" })}
                          countryCode={codeField.value ?? getBrowserDialCode()}
                          onCountryCodeChange={(v) => {
                            codeField.onChange(v);
                            void trigger("email");
                          }}
                          phoneNumber={numberField.value ?? ""}
                          onPhoneNumberChange={(v) => {
                            numberField.onChange(v);
                            void trigger("email");
                          }}
                          countryOptions={phoneCountryOptions}
                          numberPlaceholder={formatMessage({
                            id: "auth.mobileNumber",
                          })}
                          onNumberFocus={() =>
                            clearErrors("phone_national_number")
                          }
                          error={!!errors.phone_national_number}
                        />
                      )}
                    />
                  )}
                />
                <ErrorMessage
                  errors={errors}
                  name="phone_national_number"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>

              <Controller
                name="email"
                control={control}
                rules={{
                  validate: (value) => {
                    const e = (value ?? "").trim();
                    if (e.length > 0) {
                      if (!FORM_REGEX_VALIDATORS.validEmail.test(e)) {
                        return formatMessage({
                          id: "validation.emailInvalidFormat",
                        });
                      }
                      return true;
                    }
                    const p = (getValues("phone_national_number") ?? "").trim();
                    if (p.length > 0) {
                      return true;
                    }
                    return formatMessage({
                      id: "addClient.validation.emailOrPhoneRequired",
                    });
                  },
                }}
                render={({ field }) => (
                  <div className="flex flex-col gap-1">
                    <SyncfusionInput
                      label={formatMessage({
                        id: "clients.addContact.email",
                      })}
                      placeholder={formatMessage({
                        id: "clients.addContact.email",
                      })}
                      value={field.value}
                      change={(e: { value?: string }) => {
                        field.onChange((e as { value?: string })?.value ?? "");
                        void trigger("phone_national_number");
                      }}
                      error={!!errors.email}
                    />
                    <ErrorMessage
                      errors={errors}
                      name="email"
                      render={({ message }) => (
                        <FieldErrorMessage message={message} className="mt-1" />
                      )}
                    />
                  </div>
                )}
              />
            </div>

            <div className="border-b border-[#E5E7EB]" />

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-semibold text-[#111827]">
                  {formatMessage({
                    id: "clients.addContact.communicationSettings",
                  })}
                </h3>
                <p className="text-sm text-[#374151]">
                  {formatMessage({
                    id: "addClient.contact.communicationSettingsDesc",
                  })}
                </p>
              </div>
              <div className="w-[516px] max-w-full rounded-xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex flex-col gap-[16px]">
                  <Controller
                    name="outstanding_quote_follow_ups"
                    control={control}
                    render={({ field }) => (
                      <div className="flex min-h-[20px] items-center justify-between gap-3 touch-manipulation">
                        <span className="text-sm leading-6 text-foreground">
                          {formatMessage({
                            id: "clients.addContact.outstandingQuote",
                          })}
                        </span>
                        <span className="inline-flex shrink-0 items-center">
                          <SyncfusionSwitch
                            cssClass="e-small add-contact-switch"
                            checked={field.value}
                            change={() => field.onChange(!field.value)}
                          />
                        </span>
                      </div>
                    )}
                  />
                  <Controller
                    name="overdue_invoice_follow_ups"
                    control={control}
                    render={({ field }) => (
                      <div className="flex min-h-[20px] items-center justify-between gap-3 touch-manipulation">
                        <span className="text-sm leading-6 text-foreground">
                          {formatMessage({
                            id: "clients.addContact.overdueInvoice",
                          })}
                        </span>
                        <span className="inline-flex shrink-0 items-center">
                          <SyncfusionSwitch
                            cssClass="e-small add-contact-switch"
                            checked={field.value}
                            change={() => field.onChange(!field.value)}
                          />
                        </span>
                      </div>
                    )}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-[#374151] text-sm">
                  {formatMessage({
                    id: "clients.addContact.quotesInvoices",
                  })}
                </span>
                <button
                  type="button"
                  className="text-[#4F46E5] hover:text-[#4F46E5]"
                >
                  {formatMessage({ id: "clients.addContact.configure" })}
                </button>
              </div>
              <div className="w-[516px] max-w-full rounded-xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex flex-col gap-[16px]">
                  <Controller
                    name="upcoming_assessment_or_visit_reminders"
                    control={control}
                    render={({ field }) => (
                      <div className="flex min-h-[20px] items-center justify-between gap-3 touch-manipulation">
                        <span className="text-sm leading-6 text-foreground">
                          {formatMessage({
                            id: "clients.addContact.assessmentReminders",
                          })}
                        </span>
                        <span className="inline-flex shrink-0 items-center">
                          <SyncfusionSwitch
                            cssClass="e-small add-contact-switch"
                            checked={field.value}
                            change={() => field.onChange(!field.value)}
                          />
                        </span>
                      </div>
                    )}
                  />
                  <Controller
                    name="job_closure_follow_ups"
                    control={control}
                    render={({ field }) => (
                      <div className="flex min-h-[20px] items-center justify-between gap-3 touch-manipulation">
                        <span className="text-sm leading-6 text-foreground">
                          {formatMessage({
                            id: "clients.addContact.jobClosure",
                          })}
                        </span>
                        <span className="inline-flex shrink-0 items-center">
                          <SyncfusionSwitch
                            cssClass="e-small add-contact-switch"
                            checked={field.value}
                            change={() => field.onChange(!field.value)}
                          />
                        </span>
                      </div>
                    )}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-[#374151] text-sm">
                  {formatMessage({ id: "clients.addContact.jobsVisits" })}
                </span>
                <button
                  type="button"
                  className="text-[#4F46E5] hover:text-[#4F46E5]"
                >
                  {formatMessage({ id: "clients.addContact.configure" })}
                </button>
              </div>
            </div>
          </form>
        </div>
      </Modal>
    </>
  );
}
