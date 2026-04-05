import { Modal, SyncfusionInput, FieldErrorMessage } from "@jadwalh-field/ui";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { PropertyAddress } from "../..";

export interface AddPropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Return a Promise when saving hits the network so the modal can show a loading state. */
  onSave: (data: PropertyAddress) => void | Promise<void>;
  isEditMode?: boolean;
  initialValues?: Partial<PropertyAddress>;
  /** When true, data is added to client form state only (add/edit client). When false, parent typically submits via API (e.g. PropertiesTabContent). */
  onValidateShortAddress?: (value: string) => Promise<boolean>;
  /** Errors from parent (e.g. API validation); key = field name, value = error message */
  externalErrors?: Record<string, string>;
}

export function AddPropertyModal({
  isOpen,
  onClose,
  onSave,
  isEditMode = false,
  initialValues,
  onValidateShortAddress,
  externalErrors,
}: AddPropertyModalProps) {
  const { formatMessage } = useIntl();
  const [isCheckingAddress, setIsCheckingAddress] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const prevOpenRef = useRef(false);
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


  const handleSave = handleSubmit(async (data) => {
    clearErrors();
    flushSync(() => {
      setIsSubmitting(true);
    });
    try {
      await Promise.resolve(onSave(data as PropertyAddress));
    } finally {
      setIsSubmitting(false);
    }
  });

  useEffect(() => {
    const justOpened = isOpen && !prevOpenRef.current;
    prevOpenRef.current = isOpen;
    if (justOpened) {
      setIsSubmitting(false);
      if (initialValues) {
        reset(initialValues);
      } else {
        reset({
          title: "",
          short_address: "",
          street: "",
          city: "",
          province: "",
        });
      }
    }
  }, [isOpen, initialValues, reset]);

  useEffect(() => {
    if (isOpen && externalErrors && Object.keys(externalErrors).length > 0) {
      reset({
        title: initialValues?.title ?? "",
        short_address: initialValues?.short_address ?? "",
        street: initialValues?.street ?? "",
        city: initialValues?.city ?? "",
        province: initialValues?.province ?? "",
      });
    }
  }, [isOpen, initialValues, reset]);

  useEffect(() => {
    if (isOpen && externalErrors && Object.keys(externalErrors).length > 0) {
      Object.entries(externalErrors).forEach(([field, message]) => {
        setError(field as keyof PropertyAddress, {
          type: "server",
          message,
        });
      });
      setTimeout(() => {
        document
          .querySelector(".syncfusion-input-has-error")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
    }
  }, [isOpen, externalErrors, setError]);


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
      maxWidth="548px"
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: formatMessage({ id: "settings.cancel" }),
            disabled: isSubmitting,
          },
        },
        {
          click: handleSave,
          buttonModel: {
            isPrimary: isSubmitting ? false : true,
            content: isSubmitting
              ? formatMessage({ id: "loading" })
              : formatMessage({ id: "save" }),
            disabled: isSubmitting,
          },
        },
      ]}
    >
      <form
        className="add-property-modal-form flex flex-col gap-5"
        onSubmit={handleSave}
      >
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
              className="flex shrink-0 items-center justify-center rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] text-sm font-medium text-[#374151] hover:bg-[#F9FAFB] sm:self-end"
              style={{
                width: "67px",
                height: "38px",
                minWidth: "67px",
                minHeight: "38px",
                maxWidth: "67px",
                maxHeight: "38px",
                boxSizing: "border-box",
              }}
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
