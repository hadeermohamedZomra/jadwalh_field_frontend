import { Modal, SyncfusionInput, FieldErrorMessage } from "@jadwalh-field/ui";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { useEffect, useState } from "react";
import {
  useAddPropertyAddress,
  useEditPropertyAddress,
} from "@/services/client-service";
import type { PropertyAddress } from "../..";
import { setFormErrorsFromBackend } from "@/utils/form-errors";

export interface AddPropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: PropertyAddress) => void;
  isEditMode?: boolean;
  initialValues?: Partial<PropertyAddress>;
  onValidateShortAddress?: (value: string) => Promise<boolean>;
  /** When true, only call onSave (form state) — no API. Used by add/edit client form. */
  isSaveInFront: boolean;
}

export function AddPropertyModal({
  isOpen,
  onClose,
  onSave,
  isEditMode = false,
  initialValues,
  isSaveInFront = false,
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
  } = useForm<PropertyAddress>({
    defaultValues: {
      title: "",
      short_address: "",
      street: "",
      city: "",
      province: "",
      ...initialValues,
    },
  });

  const handleApiFieldErrors = (error: unknown) => {
    const applied = setFormErrorsFromBackend<PropertyAddress>({
      error,
      setError,
      fieldMap: {
        title: "title",
        short_address: "short_address",
        street: "street",
        city: "city",
        province: "province",
      },
    });
    if (applied) {
      setTimeout(() => {
        document
          .querySelector(
            ".syncfusion-input-has-error, .syncfusion-select-has-error",
          )
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
    }
  };

  const { mutateAsync: addPropertyAddress } = useAddPropertyAddress(
    (error: any) => {
      return handleApiFieldErrors(error);
    },
    (data: PropertyAddress) => {
      onClose?.();
      if (onSave) {
        onSave(data as PropertyAddress);
      }
    },
  );

  const { mutateAsync: editPropertyAddress } = useEditPropertyAddress(
    (error: any) => {
      return handleApiFieldErrors(error);
    },
    (data: PropertyAddress) => {
      onClose();
      onSave(data as PropertyAddress);
    },
  );

  const handleSave = handleSubmit((data) => {
    // Form-only (e.g. add/edit client): pass data to parent, no API call
    if (isSaveInFront) {
      onSave(data as PropertyAddress);
      return;
    }

    // API path (e.g. client details properties tab)
    if (isEditMode) {
      editPropertyAddress({
        id: initialValues?.id as number,
        dto: data as PropertyAddress,
      });
    } else {
      addPropertyAddress(data as PropertyAddress);
    }
  });

  useEffect(() => {
    if (isOpen && initialValues) {
      reset({
        title: initialValues?.title ?? "",
        short_address: initialValues?.short_address ?? "",
        street: initialValues?.street ?? "",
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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({
        id: isEditMode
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
          name="street"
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
                error={!!errors.street}
                maxLength={500}
              />
              <ErrorMessage
                errors={errors}
                name="street"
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
  );
}
