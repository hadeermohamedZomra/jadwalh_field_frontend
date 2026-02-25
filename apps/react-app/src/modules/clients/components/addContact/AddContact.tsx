import { useEffect } from "react";
import { SwitchComponent } from "@syncfusion/ej2-react-buttons";
import {
  Modal,
  SyncfusionInput,
  SyncfusionSelect,
  FieldErrorMessage,
  PhoneInput,
} from "@jadwalh-field/ui";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
import { useGetEnums } from "@/services/global-service";
import { useMediaQuery } from "usehooks-ts";
import { useAddContact, useEditContact } from "@/services/client-service";
import type { Contact } from "@/services/types";
import { setFormErrorsFromBackend } from "@/utils/form-errors";

export interface AddContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (data: Contact) => void;
  isEditMode?: boolean;
  initialValues?: Contact;
  isSaveInFront?: boolean;
}

export function AddContactModal({
  isOpen,
  onClose,
  isSaveInFront = false,
  onSave,
  isEditMode = false,
  initialValues, 
}: AddContactModalProps) {
  const { formatMessage } = useIntl();
  const enums: any = useGetEnums();
  const isMobile = useMediaQuery("(max-width: 768px)");
  const {
    control,
    clearErrors,
    setError,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<Contact>({
    defaultValues: {
      title: 0,
      first_name: "",
      last_name: "",
      role: "",
      phone_country_code: "",
      phone_national_number: "",
      email: "",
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
          ".syncfusion-input-has-error, .syncfusion-select-has-error",
        )
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  useEffect(() => {
    if (isOpen && initialValues) {
      reset(initialValues);
    } else if (isOpen && !initialValues) {
      reset({
        title: 0,
        first_name: "",
        last_name: "",
        role: "",
        phone_country_code: "",
        phone_national_number: "",
        email: "",
        outstanding_quote_follow_ups: true,
        overdue_invoice_follow_ups: true,
        upcoming_assessment_or_visit_reminders: true,
        job_closure_follow_ups: true,
      });
    }
  }, [isOpen, initialValues, reset]);

  const handleApiFieldErrors = (error: unknown) => {
    const applied = setFormErrorsFromBackend<Contact>({
      error,
      setError,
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
    if (applied) scrollToFirstError();
  };

  const { mutateAsync: addContact } = useAddContact(
    (error: any) => {
      return handleApiFieldErrors(error);
    },
    (data: Contact) => {
      if (onSave) {
        onSave(data as Contact);
      }
      onClose();
    },
  );

  const { mutateAsync: editContact } = useEditContact(
    (error: any) => {
      return handleApiFieldErrors(error);
    },
    (data: Contact) => {
      onClose();
      if (onSave) {
        onSave(data as Contact);
      }
    },
  );

  const handleSave = handleSubmit(async (data) => {
    if (isSaveInFront) {
      onSave?.(data as Contact);
      return;
    }
    if (isEditMode) {
      await editContact({
        id: initialValues?.id as number,
        dto: data as Contact,
      });
    } else {
      await addContact(data as Contact);
    }
  });

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={formatMessage({ id: "clients.addContact.title" })}
        maxWidth="560px"
        buttons={[
          {
            click: () => onClose(),
            buttonModel: {
              content: formatMessage({ id: "settings.cancel" }),
            },
          },
          {
            click: () => handleSave(),
            buttonModel: {
              isPrimary: true,
              content: formatMessage({ id: "settings.save" }),
            },
          },
        ]}
      >
        <form className="flex flex-col gap-4" onSubmit={handleSave}>
          <div className="grid gap-2 md:grid-cols-3">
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
                <div
                  className={`flex flex-col gap-1 ${!isMobile ? "w-[117px]" : "w-full"}`}
                >
                  <SyncfusionSelect
                    label={formatMessage({
                      id: "clients.addContact.titleLabel",
                    })}
                    placeholder={formatMessage({
                      id: "clients.addContact.titleNone",
                    })}
                    dataSource={
                      typeof enums?.title_enums === "object" &&
                      enums.title_enums !== null
                        ? Object.entries(enums.title_enums).map(
                            ([text, value]) => ({
                              value: value as number,
                              text: text as string,
                            }),
                          )
                        : []
                    }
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
            <Controller
              name="first_name"
              control={control}
              rules={{
                required: formatMessage({
                  id: "validation.firstNameRequired",
                }),
                pattern: {
                  value: FORM_REGEX_VALIDATORS.textOnly,
                  message: formatMessage({ id: "validation.alphaOnly" }),
                },
              }}
              render={({ field }) => (
                <div className="flex flex-col gap-1">
                  <SyncfusionInput
                    label={formatMessage({
                      id: "clients.addContact.firstName",
                    })}
                    placeholder={formatMessage({
                      id: "clients.addContact.firstName",
                    })}
                    value={field.value}
                    change={(e: { value?: string }) =>
                      field.onChange((e as { value?: string })?.value ?? "")
                    }
                    error={!!errors.first_name}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="first_name"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
              )}
            />
            <Controller
              name="last_name"
              control={control}
              rules={{
                required: formatMessage({
                  id: "validation.lastNameRequired",
                }),
                pattern: {
                  value: FORM_REGEX_VALIDATORS.textOnly,
                  message: formatMessage({ id: "validation.alphaOnly" }),
                },
              }}
              render={({ field }) => (
                <div className="flex flex-col gap-1">
                  <SyncfusionInput
                    label={formatMessage({
                      id: "clients.addContact.lastName",
                    })}
                    placeholder={formatMessage({
                      id: "clients.addContact.lastName",
                    })}
                    value={field.value}
                    change={(e: { value?: string }) =>
                      field.onChange((e as { value?: string })?.value ?? "")
                    }
                    error={!!errors.last_name}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="last_name"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
              )}
            />
          </div>

          <Controller
            name="role"
            control={control}
            rules={{
              required: formatMessage({ id: "validation.roleRequired" }),
            }}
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
          {/* <Controller
            name="billing_contact"
            control={control}
            render={({ field }) => (
              <div className="flex flex-col gap-1">
                <SyncfusionCheckbox
                  checked={field.value}
                  change={(checked) =>
                    setValue("billing_contact", checked, {
                      shouldDirty: true,
                    })
                  }
                  label={formatMessage({
                    id: "clients.addContact.billingContact",
                  })}
                />
              </div>
            )}
          /> */}

          <div className="border-b border-[#E5E7EB]" />

          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold text-[#111827]">
              {formatMessage({ id: "clients.addContact.communication" })}
            </h3>
            <div className="flex flex-col gap-1">
              <Controller
                name="phone_country_code"
                control={control}
                render={({ field: codeField }) => (
                  <Controller
                    name="phone_national_number"
                    control={control}
                    rules={{
                      required: formatMessage({
                        id: "auth.mobileNumberRequired",
                      }),
                    }}
                    render={({ field: numberField }) => (
                      <PhoneInput
                        label={formatMessage({ id: "auth.mobileNumber" })}
                        countryCode={codeField.value ?? "+20"}
                        onCountryCodeChange={codeField.onChange}
                        phoneNumber={numberField.value ?? ""}
                        onPhoneNumberChange={numberField.onChange}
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
                required: formatMessage({
                  id: "validation.emailRequired",
                }),
                pattern: {
                  value: FORM_REGEX_VALIDATORS.validEmail,
                  message: formatMessage({
                    id: "validation.emailInvalidFormat",
                  }),
                },
              }}
              render={({ field }) => (
                <div className="flex flex-col gap-1">
                  <SyncfusionInput
                    type="email"
                    label={formatMessage({
                      id: "clients.addContact.email",
                    })}
                    placeholder={formatMessage({
                      id: "clients.addContact.email",
                    })}
                    value={field.value}
                    change={(e: { value?: string }) =>
                      field.onChange((e as { value?: string })?.value ?? "")
                    }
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
            <h3 className="text-lg font-semibold text-[#111827]">
              {formatMessage({
                id: "clients.addContact.communicationSettings",
              })}
            </h3>
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
              <div className="flex flex-col gap-4">
                <Controller
                  name="outstanding_quote_follow_ups"
                  control={control}
                  render={({ field }) => (
                    <label className="flex items-center justify-between gap-3">
                      <span className="text-sm text-[#374151]">
                        {formatMessage({
                          id: "clients.addContact.outstandingQuote",
                        })}
                      </span>
                      <SwitchComponent
                        checked={field.value}
                        change={(e: any) =>
                          field.onChange(!!(e?.target?.checked ?? e?.checked))
                        }
                      />
                    </label>
                  )}
                />
                <Controller
                  name="overdue_invoice_follow_ups"
                  control={control}
                  render={({ field }) => (
                    <label className="flex items-center justify-between gap-3">
                      <span className="text-sm text-[#374151]">
                        {formatMessage({
                          id: "clients.addContact.overdueInvoice",
                        })}
                      </span>
                      <SwitchComponent
                        checked={field.value}
                        change={(e: any) =>
                          field.onChange(!!(e?.target?.checked ?? e?.checked))
                        }
                      />
                    </label>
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
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
              <div className="flex flex-col gap-4">
                <Controller
                  name="upcoming_assessment_or_visit_reminders"
                  control={control}
                  render={({ field }) => (
                    <label className="flex items-center justify-between gap-3">
                      <span className="text-sm text-[#374151]">
                        {formatMessage({
                          id: "clients.addContact.assessmentReminders",
                        })}
                      </span>
                      <SwitchComponent
                        checked={field.value}
                        change={(e: any) =>
                          field.onChange(!!(e?.target?.checked ?? e?.checked))
                        }
                      />
                    </label>
                  )}
                />
                <Controller
                  name="job_closure_follow_ups"
                  control={control}
                  render={({ field }) => (
                    <label className="flex items-center justify-between gap-3">
                      <span className="text-sm text-[#374151]">
                        {formatMessage({
                          id: "clients.addContact.jobClosure",
                        })}
                      </span>
                      <SwitchComponent
                        checked={field.value}
                        change={(e: any) =>
                          field.onChange(!!(e?.target?.checked ?? e?.checked))
                        }
                      />
                    </label>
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
      </Modal>
    </>
  );
}
