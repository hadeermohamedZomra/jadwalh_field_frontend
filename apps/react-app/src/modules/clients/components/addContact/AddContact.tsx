import {
  Modal,
  SyncfusionInput,
  SyncfusionSelect,
  FieldErrorMessage,
  PhoneInput,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
import { setValue } from "@syncfusion/ej2-base";

interface ToggleRowProps {
  label: string;
  defaultChecked?: boolean;
}

function ToggleRow({ label, defaultChecked = true }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-gray-700">{label}</span>
      <label className="relative inline-flex items-center cursor-pointer">
        <input
          type="checkbox"
          className="sr-only peer"
          defaultChecked={defaultChecked}
        />
        <div className="relative h-6 w-11 rounded-full bg-gray-200 transition-colors peer-checked:bg-indigo-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-500/40">
          <div className="absolute left-[2px] top-0.5 h-5 w-5 rounded-full border border-gray-300 bg-white transition-transform peer-checked:translate-x-full peer-checked:border-white" />
        </div>
      </label>
    </div>
  );
}

export interface AddContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (data: AddContactFormValues) => void;
}

interface AddContactFormValues {
  title: string;
  first_name: string;
  last_name: string;
  role: string;
  billing_contact: boolean;
  phone_code: string;
  phone_number: string;
  email: string;
}

export function AddContactModal({
  isOpen,
  onClose,
  onSave,
}: AddContactModalProps) {
  const intl = useIntl();
  const { formatMessage } = useIntl();
  const {
    control,
    clearErrors,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<AddContactFormValues>({
    defaultValues: {
      title: "no_title",
      first_name: "",
      last_name: "",
      role: "",
      billing_contact: false,
      phone_code: "+1",
      phone_number: "",
      email: "",
    },
  });

  const handleSave = handleSubmit((data) => onSave?.(data));

  return (
    <>
      <style>{`
        .contact-save-button {
          background-color: #000 !important;
          color: #fff !important;
          border-radius: 8px !important;
          padding: 0 16px !important;
          height: 36px !important;
          font-size: 14px !important;
          text-transform: capitalize !important;
        }
      `}</style>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={formatMessage({ id: "clients.addContact.title" })}
        maxWidth="560px"
        buttons={[
          {
            click: onClose,
            buttonModel: {
              content: formatMessage({ id: "settings.cancel" }),
            },
          },
          {
            click: handleSave,
            buttonModel: {
              isPrimary: true,
              content: formatMessage({ id: "settings.save" }),
              cssClass: "contact-save-button",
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
                  value ? true : formatMessage({ id: "validation.select" }),
              }}
              render={({ field }) => (
                <div className="flex flex-col gap-1">
                  <SyncfusionSelect
                    label={formatMessage({
                      id: "clients.addContact.titleLabel",
                    })}
                    placeholder={formatMessage({
                      id: "clients.addContact.titleNone",
                    })}
                    dataSource={[
                      {
                        value: "no_title",
                        text: formatMessage({
                          id: "clients.addContact.titleNone",
                        }),
                      },
                      {
                        value: "mr",
                        text: formatMessage({
                          id: "clients.addContact.titleMr",
                        }),
                      },
                      {
                        value: "ms",
                        text: formatMessage({
                          id: "clients.addContact.titleMs",
                        }),
                      },
                      {
                        value: "mrs",
                        text: formatMessage({
                          id: "clients.addContact.titleMrs",
                        }),
                      },
                      {
                        value: "miss",
                        text: formatMessage({
                          id: "clients.addContact.titleMiss",
                        }),
                      },
                      {
                        value: "dr",
                        text: formatMessage({
                          id: "clients.addContact.titleDr",
                        }),
                      },
                    ]}
                    value={field.value ?? "no_title"}
                    change={(e: { value?: string }) =>
                      field.onChange(
                        (e as { value?: string })?.value ?? "no_title",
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
          <Controller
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
          />

          <div className="border-b border-[#E5E7EB]" />

          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold text-[#111827]">
              {formatMessage({ id: "clients.addContact.communication" })}
            </h3>
            <div className="flex flex-col gap-1">
              <Controller
                name="phone_code"
                control={control}
                render={({ field: codeField }) => (
                  <Controller
                    name="phone_number"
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
                        onNumberFocus={() => clearErrors("phone_number")}
                        error={!!errors.phone_number}
                      />
                    )}
                  />
                )}
              />
              <ErrorMessage
                errors={errors}
                name="phone_number"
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
                <ToggleRow
                  label={formatMessage({
                    id: "clients.addContact.outstandingQuote",
                  })}
                  defaultChecked
                />
                <ToggleRow
                  label={formatMessage({
                    id: "clients.addContact.overdueInvoice",
                  })}
                  defaultChecked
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
                <ToggleRow
                  label={formatMessage({
                    id: "clients.addContact.assessmentReminders",
                  })}
                  defaultChecked
                />
                <ToggleRow
                  label={formatMessage({
                    id: "clients.addContact.jobClosure",
                  })}
                  defaultChecked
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
