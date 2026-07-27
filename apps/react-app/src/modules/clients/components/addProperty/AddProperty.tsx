import {
  Modal,
  SyncfusionInput,
  SyncfusionCheckbox,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PropertyAddress } from "../..";
import { CustomFieldsRenderer } from "@/modules/customFields/form/CustomFieldsRenderer";
import {
  applyCustomFieldFormValues,
  buildCustomFieldsJsonPayload,
  buildCustomFieldRenderDefinitions,
  buildInitialCustomFieldFormValues,
  type CustomFieldsFormMap,
} from "@/modules/customFields/form/customFieldFormValues";
import { useGetCustomFieldsByModule } from "@/services/custom-fields-services";
import {
  useGetPropertyAddress,
  useGetPropertyAddressView,
} from "@/services/client-service";

/** Grouped `shipping` tokens so one saved address can fill the whole form (title uses `shipping name`, same group as the rest). */
const AC = {
  line1: "shipping address-line1",
  name: "shipping name",
  line2: "shipping address-line2",
  city: "shipping address-level2",
  region: "shipping address-level1",
} as const;

const AUTOCOMPLETE_TO_FIELD: Record<string, keyof PropertyAddress> = {
  [AC.line1]: "short_address",
  [AC.name]: "title",
  [AC.line2]: "street",
  [AC.city]: "city",
  [AC.region]: "province",
};

const EMPTY_PROPERTY_FORM: Pick<
  PropertyAddress,
  "title" | "short_address" | "street" | "city" | "province" | "is_billing"
> = {
  title: "",
  short_address: "",
  street: "",
  city: "",
  province: "",
  is_billing: false,
};

function mapApiIsBilling(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1") return true;
  return false;
}

function propertyAddressFormFromApi(
  api: {
    id?: number;
    title?: string;
    short_address?: string;
    street?: string;
    city?: string;
    province?: string;
    is_billing?: boolean | number;
  },
  fallback?: Partial<PropertyAddress>,
): Pick<
  PropertyAddress,
  "id" | "title" | "short_address" | "street" | "city" | "province" | "is_billing"
> {
  return {
    id: api.id ?? fallback?.id,
    title: api.title ?? fallback?.title ?? "",
    short_address: api.short_address ?? fallback?.short_address ?? "",
    street: api.street ?? fallback?.street ?? "",
    city: api.city ?? fallback?.city ?? "",
    province: api.province ?? fallback?.province ?? "",
    is_billing: mapApiIsBilling(
      api.is_billing !== undefined ? api.is_billing : fallback?.is_billing,
    ),
  };
}

export interface AddPropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: PropertyAddress) => void | Promise<unknown>;
  clientId?: number | null;
  isEditMode?: boolean;
  initialValues?: Partial<PropertyAddress>;
  /** When true, data is added to client form state only (add/edit client). When false, parent typically submits via API (e.g. PropertiesTabContent). */
  onValidateShortAddress?: (value: string) => Promise<boolean>;
  /** Errors from parent (e.g. API validation); key = field name, value = error message */
  externalErrors?: Record<string, string>;
  /** When true, the save button is disabled and shows a loading indicator */
  isSubmitting?: boolean;
  /**
   * When true, add/edit only updates parent state (e.g. client form). Skips GET address
   * show/view on edit so unsaved front-end values (e.g. is_billing) are not overwritten.
   */
  localFormOnly?: boolean;
}

export function AddPropertyModal({
  isOpen,
  onClose,
  onSave,
  clientId,
  isEditMode = false,
  initialValues,
  onValidateShortAddress,
  externalErrors,
  isSubmitting = false,
  localFormOnly = false,
}: AddPropertyModalProps) {
  const { formatMessage } = useIntl();
  const [isCheckingAddress, setIsCheckingAddress] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const prevOpenRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const savingRef = useRef(false);
  const [formResetKey, setFormResetKey] = useState(0);
  const isSavePending = isSaving || isSubmitting;
  const editAddressId =
    initialValues?.id != null ? Number(initialValues.id) : null;
  const shouldFetchEditAddressDetails =
    !localFormOnly &&
    isEditMode &&
    clientId != null &&
    editAddressId != null;
  const {
    data: editAddressDetails,
  } = useGetPropertyAddress(
    shouldFetchEditAddressDetails ? clientId : null,
    shouldFetchEditAddressDetails ? editAddressId : null,
  );
  const {
    data: editAddressViewDetails,
  } = useGetPropertyAddressView(
    shouldFetchEditAddressDetails ? clientId : null,
    shouldFetchEditAddressDetails ? editAddressId : null,
  );
  const { data: addressCustomFieldsData } = useGetCustomFieldsByModule("address");
  const addressCustomFieldDefinitions = useMemo(
    () => buildCustomFieldRenderDefinitions(addressCustomFieldsData),
    [addressCustomFieldsData],
  );
  const editAddressFromApi = editAddressDetails ?? editAddressViewDetails;
  const editCustomFieldsRaw = localFormOnly
    ? initialValues?.custom_fields
    : editAddressDetails?.custom_fields ??
      editAddressViewDetails?.custom_fields ??
      initialValues?.custom_fields;
  const isEditCustomFieldsResolved =
    localFormOnly ||
    editAddressDetails?.custom_fields !== undefined ||
    editAddressViewDetails?.custom_fields !== undefined ||
    initialValues?.custom_fields !== undefined;
  const isWaitingForEditCustomFields =
    isEditMode &&
    shouldFetchEditAddressDetails &&
    !isEditCustomFieldsResolved;
  const visibleAddressCustomFieldDefinitions = useMemo(() => {
    if (isWaitingForEditCustomFields) return [];
    return addressCustomFieldDefinitions;
  }, [isWaitingForEditCustomFields, addressCustomFieldDefinitions]);
  const initialAddressCustomFields = useMemo(
    () =>
      buildInitialCustomFieldFormValues(
        visibleAddressCustomFieldDefinitions,
        editCustomFieldsRaw,
      ),
    [visibleAddressCustomFieldDefinitions, editCustomFieldsRaw],
  );
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    getValues,
    setValue,
    reset,
    formState: { errors },
  } = useForm<PropertyAddress>({
    defaultValues: {
      ...EMPTY_PROPERTY_FORM,
      ...initialValues,
      custom_fields: initialAddressCustomFields,
    },
  });

  /** Browser writes to native inputs; Syncfusion + RHF stay controlled — mirror DOM values into form state after autofill. */
  useEffect(() => {
    if (!isOpen) return;
    const form = formRef.current;
    if (!form) return;

    const syncFromDom = () => {
      requestAnimationFrame(() => {
        const inputs = form.querySelectorAll<HTMLInputElement>("input.e-input");
        inputs.forEach((input) => {
          const token = input.getAttribute("autocomplete")?.trim();
          if (!token) return;
          const field = AUTOCOMPLETE_TO_FIELD[token];
          if (!field) return;
          const domValue = input.value ?? "";
          if (domValue !== getValues(field)) {
            setValue(field, domValue, {
              shouldValidate: true,
              shouldDirty: true,
            });
          }
        });
      });
    };

    form.addEventListener("input", syncFromDom, true);
    form.addEventListener("change", syncFromDom, true);
    form.addEventListener("focusout", syncFromDom, true);
    return () => {
      form.removeEventListener("input", syncFromDom, true);
      form.removeEventListener("change", syncFromDom, true);
      form.removeEventListener("focusout", syncFromDom, true);
    };
  }, [isOpen, getValues, setValue]);

  const handleSave = handleSubmit(async (data) => {
    if (savingRef.current || isSubmitting) return;
    savingRef.current = true;
    setIsSaving(true);
    clearErrors();
    try {
      const payload: PropertyAddress = {
        ...data,
        custom_fields: buildCustomFieldsJsonPayload(
          visibleAddressCustomFieldDefinitions,
          data.custom_fields as CustomFieldsFormMap,
        ),
        is_billing: Boolean(data.is_billing),
      };
      await onSave(payload);
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  });

  useEffect(() => {
    const justOpened = isOpen && !prevOpenRef.current;
    prevOpenRef.current = isOpen;
    if (justOpened) {
      savingRef.current = false;
      setIsSaving(false);
      setFormResetKey((k) => k + 1);
      if (initialValues) {
        reset({
          ...EMPTY_PROPERTY_FORM,
          ...propertyAddressFormFromApi(initialValues, initialValues),
          custom_fields: initialAddressCustomFields,
        });
      } else {
        reset({
          ...EMPTY_PROPERTY_FORM,
          custom_fields: initialAddressCustomFields,
        });
      }
    }
  }, [isOpen, initialValues, reset, initialAddressCustomFields]);

  useEffect(() => {
    if (localFormOnly) return;
    if (!isOpen || !isEditMode || !editAddressFromApi) return;
    reset({
      ...propertyAddressFormFromApi(editAddressFromApi, initialValues),
      custom_fields: initialAddressCustomFields,
    });
  }, [
    localFormOnly,
    isOpen,
    isEditMode,
    editAddressFromApi,
    initialValues,
    reset,
    initialAddressCustomFields,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    applyCustomFieldFormValues(
      setValue,
      "custom_fields",
      visibleAddressCustomFieldDefinitions,
      initialAddressCustomFields,
    );
  }, [
    isOpen,
    setValue,
    visibleAddressCustomFieldDefinitions,
    initialAddressCustomFields,
  ]);

  useEffect(() => {
    if (!isOpen || !isEditMode) return;
    const billingFromShow = editAddressDetails?.is_billing;
    const billingFromView = editAddressViewDetails?.is_billing;
    if (billingFromShow === undefined && billingFromView === undefined) return;
    setValue(
      "is_billing",
      Boolean(
        billingFromShow !== undefined ? billingFromShow : billingFromView,
      ),
      { shouldDirty: false },
    );
  }, [
    isOpen,
    isEditMode,
    editAddressDetails?.is_billing,
    editAddressViewDetails?.is_billing,
    setValue,
  ]);

  useEffect(() => {
    if (isOpen && externalErrors && Object.keys(externalErrors).length > 0) {
      reset({
        ...EMPTY_PROPERTY_FORM,
        ...propertyAddressFormFromApi(initialValues ?? {}, initialValues),
        custom_fields: initialAddressCustomFields,
      });
    }
  }, [isOpen, initialValues, reset, initialAddressCustomFields]);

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
          click: () => {
            if (isSavePending) return;
            onClose();
          },
          buttonModel: {
            content: formatMessage({ id: "settings.cancel" }),
            disabled: isSavePending,
          },
        },
        {
          click: () => {
            if (isSavePending) return;
            void handleSave();
          },
          buttonModel: {
            isPrimary: true,
            content: isSavePending
              ? formatMessage({ id: "loading" })
              : formatMessage({ id: "save" }),
            disabled: isSavePending,
          },
        },
      ]}
    >
      <form
        ref={formRef}
        className="add-property-modal-form flex flex-col gap-5"
        autoComplete="on"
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
                autocomplete={AC.name}
                htmlAttributes={{
                  name: "shipping-full-name",
                }}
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
                required: false,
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
                  autocomplete={AC.line1}
                  htmlAttributes={{
                    name: "shipping-address-line1",
                  }}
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
              disabled={isCheckingAddress || isSavePending}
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
            required: false,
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
                autocomplete={AC.line2}
                htmlAttributes={{
                  name: "shipping-address-line2",
                }}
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
              required: false,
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
                  autocomplete={AC.city}
                  htmlAttributes={{
                    name: "shipping-city",
                  }}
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
              required: false,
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
                  autocomplete={AC.region}
                  htmlAttributes={{
                    name: "shipping-region",
                  }}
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

        <Controller
          name="is_billing"
          control={control}
          render={({ field }) => (
            <SyncfusionCheckbox
              key={`is_billing-${formResetKey}`}
              checked={Boolean(field.value)}
              change={(checked) => field.onChange(checked)}
              label={formatMessage({
                id: "clients.addProperty.isBillingProperty",
              })}
              preventFocusOnPointerDown
            />
          )}
        />

        {visibleAddressCustomFieldDefinitions.length > 0 && (
          <div className="flex flex-col gap-4">
            <h3 className="text-base font-semibold text-[#111827]">
              {formatMessage({ id: "jobs.form.customFields.sectionTitle" })}
            </h3>
            <CustomFieldsRenderer
              control={control}
              fields={visibleAddressCustomFieldDefinitions}
            />
          </div>
        )}
      </form>
    </Modal>
  );
}
