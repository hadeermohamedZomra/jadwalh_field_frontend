import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { SwitchComponent } from "@syncfusion/ej2-react-buttons";
import {
  Modal,
  SyncfusionInput,
  SyncfusionSelect,
  SyncfusionCheckbox,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import { FileUpload, type UploadedFile } from "@/components/shared/FileUpload";
import type {
  ProductServiceSettingsFormValues,
  ProductServiceSettingsPayload,
  ProductServiceSettingsInitialData,
  ItemType,
} from "./types";

const DEFAULT_VALUES: ProductServiceSettingsFormValues = {
  itemType: "",
  name: "",
  description: "",
  cost: 0,
  markupPercent: 0,
  unitPrice: 0,
  exemptFromTax: false,
  onlineBooking: false,
  bookServiceAs: "job",
  serviceDuration: "1h",
  allowQuantity: false,
  minQuantity: 1,
  maxQuantity: 1,
};

const DURATION_OPTIONS = [
  { value: "15m", text: "15m" },
  { value: "30m", text: "30m" },
  { value: "45m", text: "45m" },
  { value: "1h", text: "1h" },
  { value: "1h 30m", text: "1h 30m" },
  { value: "2h", text: "2h" },
  { value: "2h 30m", text: "2h 30m" },
  { value: "3h", text: "3h" },
  { value: "3h 30m", text: "3h 30m" },
  { value: "4h", text: "4h" },
  { value: "4h 30m", text: "4h 30m" },
  { value: "5h", text: "5h" },
  { value: "5h 30m", text: "5h 30m" },
  { value: "6h", text: "6h" },
  { value: "6h 30m", text: "6h 30m" },
  { value: "7h", text: "7h" },
  { value: "7h 30m", text: "7h 30m" },
  { value: "8h", text: "8h" },
  { value: "8h 30m", text: "8h 30m" },
  { value: "9h", text: "9h" },
  { value: "9h 30m", text: "9h 30m" },
  { value: "10h", text: "10h" },
  { value: "10h 30m", text: "10h 30m" },
  { value: "11h", text: "11h" },
  { value: "11h 30m", text: "11h 30m" },
  { value: "12h", text: "12h" },
];

export interface AddProductServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: ProductServiceSettingsPayload) => void;
  initialData?: ProductServiceSettingsInitialData | null;
}

export function AddProductServiceModal({
  isOpen,
  onClose,
  onSave,
  initialData,
}: AddProductServiceModalProps) {
  const { formatMessage } = useIntl();
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);

  const isEditMode = !!initialData;

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
    reset,
  } = useForm<ProductServiceSettingsFormValues>({
    defaultValues: DEFAULT_VALUES,
  });

  const cost = watch("cost");
  const markupPercent = watch("markupPercent");
  const onlineBooking = watch("onlineBooking");
  const allowQuantity = watch("allowQuantity");
  const minQuantity = watch("minQuantity");

  // Auto-calculate unit price from cost & markup
  useEffect(() => {
    const c = Number(cost) || 0;
    const m = Number(markupPercent) || 0;
    const computed = c + c * (m / 100);
    setValue("unitPrice", Math.round(computed * 100) / 100);
  }, [cost, markupPercent, setValue]);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      reset(DEFAULT_VALUES);
      setUploadedFiles([]);
    } else if (initialData) {
      reset({
        itemType: initialData.itemType,
        name: initialData.name,
        description: initialData.description,
        cost: initialData.cost,
        markupPercent: initialData.markupPercent,
        unitPrice: initialData.unitPrice,
        exemptFromTax: initialData.exemptFromTax,
        onlineBooking: initialData.onlineBooking,
        bookServiceAs: initialData.bookServiceAs,
        serviceDuration: initialData.serviceDuration,
        allowQuantity: initialData.allowQuantity,
        minQuantity: initialData.minQuantity,
        maxQuantity: initialData.maxQuantity,
      });
      if (initialData.imageFile) {
        setUploadedFiles([{
          id: "initial",
          url: initialData.imageFile.url,
          name: initialData.imageFile.file.name,
          size: initialData.imageFile.file.size,
          file: initialData.imageFile.file,
        }]);
      }
    }
  }, [isOpen, reset, initialData]);

  /** Format number on blur: remove leading zeros, clamp to range, round to 2 decimals */
  const formatNumericOnBlur = (
    value: number | string | undefined,
    opts: { min?: number; max?: number; decimals?: number } = {},
  ): number => {
    const { min = 0, max = 9999, decimals = 2 } = opts;
    let num = Number(value);
    if (Number.isNaN(num)) num = min;
    num = Math.max(min, Math.min(max, num));
    return decimals > 0
      ? Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals)
      : Math.round(num);
  };

  const handleSave = (data: ProductServiceSettingsFormValues) => {
    // Validate maxQuantity > minQuantity when allowQuantity is enabled
    if (data.allowQuantity && data.maxQuantity <= data.minQuantity) {
      setError("maxQuantity", {
        type: "manual",
        message: formatMessage({ id: "productsServices.validation.maxQuantityGreaterThanMin" }),
      });
      return;
    }

    const firstFile = uploadedFiles[0];
    const payload: ProductServiceSettingsPayload = {
      ...data,
      imageFile: firstFile?.file
        ? { file: firstFile.file, url: firstFile.url }
        : null,
    };
    onSave(payload);
    onClose();
  };

  const itemTypeOptions = [
    {
      value: "product",
      text: formatMessage({ id: "productsServices.itemTypeProduct" }),
    },
    {
      value: "service",
      text: formatMessage({ id: "productsServices.itemTypeService" }),
    },
  ];

  const bookServiceAsOptions = [
    {
      value: "job",
      text: formatMessage({ id: "productsServices.bookServiceAsJob" }),
    },
    {
      value: "assessment",
      text: formatMessage({ id: "productsServices.bookServiceAsAssessment" }),
    },
  ];

  return (
      <Modal
          isOpen={isOpen}
          onClose={onClose}
          title={formatMessage({
              id: isEditMode
                  ? "productsServices.modalTitle.edit"
                  : "productsServices.modalTitle.add",
          })}
          maxWidth="564px"
          className="add-product-service-settings-modal"
          closeButtonLabel={formatMessage({ id: "productsServices.close" })}
          buttons={[
              {
                  click: onClose,
                  buttonModel: {
                      content: formatMessage({ id: "productsServices.cancel" }),
                  },
              },
              {
                  click: () => handleSubmit(handleSave)(),
                  buttonModel: {
                      isPrimary: true,
                      content: formatMessage({
                          id: isEditMode
                              ? "productsServices.update"
                              : "productsServices.create",
                      }),
                  },
              },
          ]}
      >
          <form
              className="flex flex-col gap-4 px-[7px]"
              onSubmit={(e) => e.preventDefault()}
          >
              {/* Item Type Dropdown */}
              <div>
                  <Controller
                      name="itemType"
                      control={control}
                      rules={{
                          required: formatMessage({
                              id: "productsServices.validation.itemTypeRequired",
                          }),
                      }}
                      render={({ field }) => (
                          <SyncfusionSelect
                              id="ps-item-type"
                              label={formatMessage({
                                  id: "productsServices.itemType",
                              })}
                              placeholder={formatMessage({
                                  id: "productsServices.itemTypePlaceholder",
                              })}
                              value={field.value || undefined}
                              dataSource={itemTypeOptions}
                              error={!!errors.itemType}
                              change={(e: any) => {
                                  field.onChange(e?.value as ItemType);
                              }}
                          />
                      )}
                  />
                  <ErrorMessage
                      errors={errors}
                      name="itemType"
                      render={({ message }) => (
                          <FieldErrorMessage
                              message={message}
                              className="mt-1"
                          />
                      )}
                  />
              </div>

              {/* Name */}
              <div>
                  <Controller
                      name="name"
                      control={control}
                      rules={{
                          required: formatMessage({
                              id: "productsServices.validation.nameRequired",
                          }),
                          maxLength: {
                              value: 100,
                              message: formatMessage({
                                  id: "validation.maxLength100",
                              }),
                          },
                      }}
                      render={({ field }) => (
                          <SyncfusionInput
                              id="ps-name"
                              label={formatMessage({
                                  id: "productsServices.name",
                              })}
                              placeholder={formatMessage({
                                  id: "productsServices.namePlaceholder",
                              })}
                              value={field.value}
                              error={!!errors.name}
                              maxLength={100}
                              change={(e: { value?: string }) => {
                                  field.onChange(
                                      (e as { value?: string })?.value ?? "",
                                  );
                              }}
                          />
                      )}
                  />
                  <ErrorMessage
                      errors={errors}
                      name="name"
                      render={({ message }) => (
                          <FieldErrorMessage
                              message={message}
                              className="mt-1"
                          />
                      )}
                  />
              </div>

              {/* Description */}
              <div>
                  <Controller
                      name="description"
                      control={control}
                      rules={{
                          maxLength: {
                              value: 50,
                              message: formatMessage({
                                  id: "validation.maxLength50",
                              }),
                          },
                      }}
                      render={({ field }) => (
                          <SyncfusionInput
                              id="ps-description"
                              label={formatMessage({
                                  id: "productsServices.description",
                              })}
                              placeholder={formatMessage({
                                  id: "productsServices.descriptionPlaceholder",
                              })}
                              value={field.value}
                              maxLength={50}
                              change={(e: { value?: string }) => {
                                  field.onChange(
                                      (e as { value?: string })?.value ?? "",
                                  );
                              }}
                          />
                      )}
                  />
                  <ErrorMessage
                      errors={errors}
                      name="description"
                      render={({ message }) => (
                          <FieldErrorMessage
                              message={message}
                              className="mt-1"
                          />
                      )}
                  />
              </div>

              {/* Image Upload - single image */}
              <FileUpload
                  title={formatMessage({ id: "productsServices.uploadImage" })}
                  maxFiles={1}
                  allowedTypes={["image"]}
                  value={uploadedFiles}
                  onChange={setUploadedFiles}
              />

              {/* Pricing Section */}
              <div>
                  <hr className="border-[#E5E7EB] mb-4" />
                  <div className="mb-2 text-sm font-medium text-[var(--color-text-primary)]">
                      {formatMessage({ id: "productsServices.pricing" })}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                      {/* Cost */}
                      <Controller
                          name="cost"
                          control={control}
                          render={({ field }) => (
                              <SyncfusionInput
                                  id="ps-cost"
                                  type="number"
                                  label={formatMessage({
                                      id: "productsServices.cost",
                                  })}
                                  value={
                                      field.value === 0
                                          ? "0.00"
                                          : String(field.value)
                                  }
                                  change={(e: { value?: string }) => {
                                      const v = (e as { value?: string })
                                          ?.value;
                                      field.onChange(
                                          v === "" || v == null ? 0 : Number(v),
                                      );
                                  }}
                                  htmlAttributes={{
                                      min: "0",
                                      max: "9999",
                                      step: "0.01",
                                      onBlur: () => {
                                          field.onChange(
                                              formatNumericOnBlur(field.value, {
                                                  min: 0,
                                                  max: 9999,
                                              }),
                                          );
                                      },
                                  }}
                              />
                          )}
                      />
                      {/* Markup */}
                      <Controller
                          name="markupPercent"
                          control={control}
                          render={({ field }) => (
                              <SyncfusionInput
                                  id="ps-markup"
                                  type="number"
                                  label={formatMessage({
                                      id: "productsServices.markupPercent",
                                  })}
                                  value={
                                      field.value === 0
                                          ? "0"
                                          : String(field.value)
                                  }
                                  change={(e: { value?: string }) => {
                                      const v = (e as { value?: string })
                                          ?.value;
                                      field.onChange(
                                          v === "" || v == null ? 0 : Number(v),
                                      );
                                  }}
                                  htmlAttributes={{
                                      min: "0",
                                      max: "9999",
                                      step: "0.01",
                                      onBlur: () => {
                                          field.onChange(
                                              formatNumericOnBlur(field.value, {
                                                  max: 9999,
                                                  min: 0,
                                              }),
                                          );
                                      },
                                  }}
                              />
                          )}
                      />
                      {/* Unit Price */}
                      <Controller
                          name="unitPrice"
                          control={control}
                          render={({ field }) => (
                              <SyncfusionInput
                                  id="ps-unit-price"
                                  type="number"
                                  label={formatMessage({
                                      id: "productsServices.unitPrice",
                                  })}
                                  value={
                                      field.value === 0
                                          ? "0.00"
                                          : String(field.value)
                                  }
                                  change={(e: { value?: string }) => {
                                      const v = (e as { value?: string })
                                          ?.value;
                                      field.onChange(
                                          v === "" || v == null ? 0 : Number(v),
                                      );
                                  }}
                                  htmlAttributes={{
                                      min: "0",
                                      max: "9999",
                                      step: "0.01",
                                      onBlur: () => {
                                          field.onChange(
                                              formatNumericOnBlur(field.value, {
                                                  min: 0,
                                                  max: 9999,
                                              }),
                                          );
                                      },
                                  }}
                              />
                          )}
                      />
                  </div>
              </div>

              {/* Exempt from Tax */}
              <Controller
                  name="exemptFromTax"
                  control={control}
                  render={({ field }) => (
                      <SyncfusionCheckbox
                          id="ps-exempt-tax"
                          label={formatMessage({
                              id: "productsServices.exemptFromTax",
                          })}
                          checked={field.value}
                          change={(checked) => field.onChange(checked)}
                      />
                  )}
              />

              <hr className="border-[#E5E7EB]" />

              {/* Online Booking Toggle */}
              <div>
                  <div className="flex items-center gap-3">
                      <Controller
                          name="onlineBooking"
                          control={control}
                          render={({ field }) => (
                              <SwitchComponent
                                  id="ps-online-booking"
                                  checked={field.value}
                                  change={(e: any) => {
                                      const checked = !!(
                                          e?.target?.checked ?? e?.checked
                                      );
                                      field.onChange(checked);
                                  }}
                              />
                          )}
                      />
                      <label
                          htmlFor="ps-online-booking"
                          className="text-sm font-medium text-[var(--color-text-primary)] cursor-pointer"
                      >
                          {formatMessage({
                              id: "productsServices.onlineBooking",
                          })}
                      </label>
                  </div>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                      {formatMessage({
                          id: "productsServices.onlineBookingDescription",
                      })}
                  </p>
              </div>

              {/* Online Booking Settings - visible only when toggle is ON */}
              {onlineBooking && (
                  <div className="flex flex-col gap-4 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                      {/* Book service as */}
                      <Controller
                          name="bookServiceAs"
                          control={control}
                          render={({ field }) => (
                              <SyncfusionSelect
                                  id="ps-book-service-as"
                                  label={formatMessage({
                                      id: "productsServices.bookServiceAs",
                                  })}
                                  placeholder=""
                                  value={field.value || undefined}
                                  dataSource={bookServiceAsOptions}
                                  change={(e: any) => field.onChange(e?.value)}
                              />
                          )}
                      />

                      {/* Service duration */}
                      <Controller
                          name="serviceDuration"
                          control={control}
                          render={({ field }) => (
                              <SyncfusionSelect
                                  id="ps-service-duration"
                                  label={formatMessage({
                                      id: "productsServices.serviceDuration",
                                  })}
                                  placeholder=""
                                  value={field.value || undefined}
                                  dataSource={DURATION_OPTIONS}
                                  change={(e: any) => field.onChange(e?.value)}
                              />
                          )}
                      />

                      {/* Allow customer to select quantity */}
                      <div>
                          <Controller
                              name="allowQuantity"
                              control={control}
                              render={({ field }) => (
                                  <SyncfusionCheckbox
                                      id="ps-allow-quantity"
                                      label={formatMessage({
                                          id: "productsServices.allowQuantity",
                                      })}
                                      checked={field.value}
                                      change={(checked) =>
                                          field.onChange(checked)
                                      }
                                  />
                              )}
                          />
                          {allowQuantity && (
                              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                                  {formatMessage({
                                      id: "productsServices.allowQuantityDescription",
                                  })}
                              </p>
                          )}
                      </div>

                      {/* Min/Max Quantity - visible only when allowQuantity is ON */}
                      {allowQuantity && (
                          <div className="grid grid-cols-2 gap-3">
                              <div>
                                  <Controller
                                      name="minQuantity"
                                      control={control}
                                      rules={{
                                          required: formatMessage({
                                              id: "productsServices.validation.minQuantityRequired",
                                          }),
                                          min: {
                                              value: 1,
                                              message: formatMessage({
                                                  id: "productsServices.validation.minQuantityRequired",
                                              }),
                                          },
                                      }}
                                      render={({ field }) => (
                                          <SyncfusionInput
                                              id="ps-min-qty"
                                              type="number"
                                              label={formatMessage({
                                                  id: "productsServices.minQuantity",
                                              })}
                                              value={String(field.value)}
                                              error={!!errors.minQuantity}
                                              change={(e: {
                                                  value?: string;
                                              }) => {
                                                  const v = (
                                                      e as { value?: string }
                                                  )?.value;
                                                  field.onChange(
                                                      v === "" || v == null
                                                          ? 1
                                                          : Math.round(
                                                                Number(v),
                                                            ),
                                                  );
                                              }}
                                              htmlAttributes={{
                                                  min: String(
                                                      Math.max(
                                                          1,
                                                          Number(minQuantity) ||
                                                              1,
                                                      ),
                                                  ),
                                                  max: "9999",
                                                  step: "1",
                                                  onBlur: () => {
                                                      field.onChange(
                                                          formatNumericOnBlur(
                                                              field.value,
                                                              {
                                                                  min: 1,
                                                                  max: 9999,
                                                                  decimals: 0,
                                                              },
                                                          ),
                                                      );
                                                  },
                                              }}
                                          />
                                      )}
                                  />
                                  <ErrorMessage
                                      errors={errors}
                                      name="minQuantity"
                                      render={({ message }) => (
                                          <FieldErrorMessage
                                              message={message}
                                              className="mt-1"
                                          />
                                      )}
                                  />
                              </div>
                              <div>
                                  <Controller
                                      name="maxQuantity"
                                      control={control}
                                      rules={{
                                          required: formatMessage({
                                              id: "productsServices.validation.maxQuantityRequired",
                                          }),
                                          min: {
                                              value: 1,
                                              message: formatMessage({
                                                  id: "productsServices.validation.maxQuantityRequired",
                                              }),
                                          },
                                          validate: (val) => {
                                              if (val <= minQuantity) {
                                                  return formatMessage({
                                                      id: "productsServices.validation.maxQuantityGreaterThanMin",
                                                  });
                                              }
                                              return true;
                                          },
                                      }}
                                      render={({ field }) => (
                                          <SyncfusionInput
                                              id="ps-max-qty"
                                              type="number"
                                              label={formatMessage({
                                                  id: "productsServices.maxQuantity",
                                              })}
                                              value={String(field.value)}
                                              error={!!errors.maxQuantity}
                                              change={(e: {
                                                  value?: string;
                                              }) => {
                                                  const v = (
                                                      e as { value?: string }
                                                  )?.value;
                                                  const num =
                                                      v === "" || v == null
                                                          ? 1
                                                          : Math.round(
                                                                Number(v),
                                                            );
                                                  field.onChange(num);
                                                  // Clear error when user types a valid value
                                                  if (num > minQuantity) {
                                                      clearErrors(
                                                          "maxQuantity",
                                                      );
                                                  }
                                              }}
                                              htmlAttributes={{
                                                  min: "1",
                                                  max: "9999",
                                                  step: "1",
                                                  onBlur: () => {
                                                      const formatted =
                                                          formatNumericOnBlur(
                                                              field.value,
                                                              {
                                                                  min: 1,
                                                                  max: 9999,
                                                                  decimals: 0,
                                                              },
                                                          );
                                                      field.onChange(formatted);
                                                      if (
                                                          formatted <=
                                                          minQuantity
                                                      ) {
                                                          setError(
                                                              "maxQuantity",
                                                              {
                                                                  type: "manual",
                                                                  message:
                                                                      formatMessage(
                                                                          {
                                                                              id: "productsServices.validation.maxQuantityGreaterThanMin",
                                                                          },
                                                                      ),
                                                              },
                                                          );
                                                      }
                                                  },
                                              }}
                                          />
                                      )}
                                  />
                                  <ErrorMessage
                                      errors={errors}
                                      name="maxQuantity"
                                      render={({ message }) => (
                                          <FieldErrorMessage
                                              message={message}
                                              className="mt-1"
                                          />
                                      )}
                                  />
                              </div>
                          </div>
                      )}
                  </div>
              )}
          </form>
      </Modal>
  );
}
