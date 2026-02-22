import { Modal, SyncfusionInput, FieldErrorMessage } from "@jadwalh-field/ui";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { useEffect, useState } from "react";

export interface AddPropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (data: AddPropertyFormValues) => void;
  mode?: "add" | "edit";
  initialValues?: Partial<AddPropertyFormValues>;
  onValidateShortAddress?: (value: string) => Promise<boolean>;
}

interface AddPropertyFormValues {
  title: string;
  short_address: string;
  street_1: string;
  city: string;
  province: string;
}

export function AddPropertyModal({
  isOpen,
  onClose,
  onSave,
  mode = "add",
  initialValues,
  onValidateShortAddress,
}: AddPropertyModalProps) {
  const { formatMessage } = useIntl();
  const [isCheckingAddress, setIsCheckingAddress] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    getValues,
    reset,
    formState: { errors },
  } = useForm<AddPropertyFormValues>({
    defaultValues: {
      title: "",
      short_address: "",
      street_1: "",
      city: "",
      province: "",
      ...initialValues,
    },
  });

  const handleSave = handleSubmit((data) => onSave?.(data));

  useEffect(() => {
    if (isOpen) {
      reset({
        title: initialValues?.title ?? "",
        short_address: initialValues?.short_address ?? "",
        street_1: initialValues?.street_1 ?? "",
        city: initialValues?.city ?? "",
        province: initialValues?.province ?? "",
      });
    }
  }, [isOpen, initialValues, reset]);

  const handleCheckShortAddress = async () => {
    const value = getValues("short_address")?.trim();
    if (!value) {
      setError("short_address", {
        type: "manual",
        message: formatMessage({ id: "validation.shortAddressRequired" }),
      });
      return;
    }
    if (!onValidateShortAddress) {
      return;
    }
    setIsCheckingAddress(true);
    try {
      const isValid = await onValidateShortAddress(value);
      if (!isValid) {
        setError("short_address", {
          type: "manual",
          message: formatMessage({ id: "validation.shortAddressInvalid" }),
        });
      } else {
        clearErrors("short_address");
      }
    } finally {
      setIsCheckingAddress(false);
    }
  };

  return (
    <>
      <style>{`
        .property-save-button {
          background-color: #000 !important;
          color: #fff !important;
          border-radius: 4px !important;
          padding: 0 12px !important;
          height: 30px !important;
          font-size: 14px !important;
          text-transform: capitalize !important;      
        }
      `}</style>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={formatMessage({
          id:
            mode === "edit"
              ? "clients.addProperty.editTitle"
              : "clients.addProperty.addTitle",
        })}
        maxWidth="640px"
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
              content: formatMessage({ id: "save" }),
              cssClass: "property-save-button",
            },
          },
        ]}
      >
        <form className="flex flex-col gap-5" onSubmit={handleSave}>
          <Controller
            name="title"
            control={control}
            rules={{
              required: formatMessage({
                id: "validation.propertyTitleRequired",
              }),
              maxLength: {
                value: 100,
                message: formatMessage({ id: "validation.maxLength100" }),
              },
            }}  
            render={({ field }) => (
                <div className="flex flex-col gap-1">

                <SyncfusionInput
                  label={formatMessage({
                    id: "clients.addProperty.titleLabel",
                  })}
                  placeholder={formatMessage({
                    id: "clients.addProperty.titlePlaceholder",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  error={!!errors.title}
                  maxLength={100}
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
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Controller
                name="short_address"
                control={control}
                rules={{
                  required: formatMessage({
                    id: "validation.shortAddressRequired",
                  }),
                  maxLength: {
                    value: 100,
                    message: formatMessage({ id: "validation.maxLength100" }),
                  },
                }}
                render={({ field }) => (
                  <SyncfusionInput
                    placeholder={formatMessage({
                      id: "clients.addProperty.shortAddressPlaceholder",
                    })}
                    label={formatMessage({
                      id: "clients.addProperty.shortAddress",
                    })}
                    value={field.value}
                    change={(e: { value?: string }) =>
                      field.onChange((e as { value?: string })?.value ?? "")
                    }
                    error={!!errors.short_address}
                    maxLength={100}
                  />
                )}
              />
              <button
                type="button"
                className="h-[38px] w-[67px] !text-center mt-5.5 rounded-lg border border-[#D1D5DB] text-sm font-medium text-[#374151] bg-[#F9FAFB] hover:bg-[#F9FAFB]"
                onClick={handleCheckShortAddress}
                disabled={isCheckingAddress}
              >
                {isCheckingAddress
                  ? formatMessage({ id: "loading" })
                  : formatMessage({ id: "clients.addProperty.check" })}
              </button>
            </div>
            <ErrorMessage
              errors={errors}
              name="short_address"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          <Controller
            name="street_1"
            control={control}
            rules={{
              required: formatMessage({ id: "validation.streetRequired" }),
              maxLength: {
                value: 500,
                message: formatMessage({ id: "validation.maxLength500" }),
              },
            }}
            render={({ field }) => (
              <div className="flex flex-col gap-1">
                <SyncfusionInput
                  label={formatMessage({
                    id: "clients.addProperty.street1",
                  })}
                  placeholder={formatMessage({
                    id: "clients.addProperty.street1Placeholder",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  error={!!errors.street_1}
                  maxLength={500}
                />
                <ErrorMessage
                  errors={errors}
                  name="street_1"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>
            )}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Controller
              name="city"
              control={control}
              rules={{
                required: formatMessage({ id: "validation.cityRequired" }),
                maxLength: {
                  value: 100,
                  message: formatMessage({ id: "validation.maxLength100" }),
                },
              }}
              render={({ field }) => (
                <div className="flex flex-col gap-1">

                  <SyncfusionInput
                    label={formatMessage({
                      id: "clients.addProperty.city",
                    })}
                    placeholder={formatMessage({
                      id: "clients.addProperty.cityPlaceholder",
                    })}
                    value={field.value}
                    change={(e: { value?: string }) =>
                      field.onChange((e as { value?: string })?.value ?? "")
                    }
                    error={!!errors.city}
                    maxLength={100}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="city"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
              )}
            />
            <Controller
              name="province"
              control={control}
              rules={{
                required: formatMessage({ id: "validation.provinceRequired" }),
                maxLength: {
                  value: 100,
                  message: formatMessage({ id: "validation.maxLength100" }),
                },
              }}
              render={({ field }) => (
                <div className="flex flex-col gap-1">
                  <SyncfusionInput
                    label={formatMessage({
                      id: "clients.addProperty.province",
                    })}
                    placeholder={formatMessage({
                      id: "clients.addProperty.provincePlaceholder",
                    })}
                    value={field.value}
                    change={(e: { value?: string }) =>
                      field.onChange((e as { value?: string })?.value ?? "")
                    }
                    error={!!errors.province}
                    maxLength={100}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="province"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
              )}
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
