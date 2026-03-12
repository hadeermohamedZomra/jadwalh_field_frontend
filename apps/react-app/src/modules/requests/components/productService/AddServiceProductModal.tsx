import { useEffect, useRef, useState, useMemo } from "react";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { Modal, SyncfusionInput, FieldErrorMessage, FormLabel, SearchableSelect } from "@jadwalh-field/ui";
import { ErrorMessage } from "@hookform/error-message";
import { FileUpload, type UploadedFile } from "@/components/shared";
import type { ProductServiceFormData, ProductServiceFormValues, AddServiceProductSavePayload, ProductAttachment } from "../types";

const MAX_IMAGES = 3;
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

interface ServiceNameOption {
  value: string;
  text: string;
  description: string;
}

/** Dummy product/service options for the Name dropdown */
const SERVICE_NAME_OPTIONS: ServiceNameOption[] = [
  {
    value: "assessment",
    text: "Assessment visit",
    description:
      "Organize a meeting to discuss milestones and next steps for the project.",
  },
  {
    value: "inspection",
    text: "Site inspection",
    description: "Visit the property to assess the job before you do the work.",
  },
  {
    value: "ac-maintenance",
    text: "AC maintenance",
    description: "Regular servicing, filter cleaning, and performance check for air conditioning units.",
  },
  {
    value: "plumbing-repair",
    text: "Plumbing repair",
    description: "Fix leaks, unblock drains, replace fixtures, or repair piping.",
  },
  {
    value: "electrical-installation",
    text: "Electrical installation",
    description: "Install outlets, switches, lighting, or electrical panels.",
  },
  {
    value: "painting",
    text: "Painting (interior/exterior)",
    description: "Interior or exterior painting, touch-ups, or full repaint.",
  },
  {
    value: "carpentry",
    text: "Carpentry",
    description: "Custom furniture, shelving, doors, or woodwork repairs.",
  },
  {
    value: "deep-cleaning",
    text: "Deep cleaning",
    description: "Thorough cleaning of premises including floors, windows, and fixtures.",
  },
  {
    value: "pest-control",
    text: "Pest control",
    description: "Inspection and treatment for pests (insects, rodents, etc.).",
  },
  {
    value: "landscaping",
    text: "Landscaping",
    description: "Garden design, lawn care, trimming, and outdoor maintenance.",
  },
  {
    value: "handyman",
    text: "Handyman service",
    description: "General small repairs, assembly, and odd jobs.",
  },
  {
    value: "appliance-repair",
    text: "Appliance repair",
    description: "Repair of washing machines, refrigerators, ovens, and other appliances.",
  },
];

const DEFAULT_VALUES: ProductServiceFormValues = {
  title: "",
  description: "",
  qty: 0,
  unitPrice: 0,
  unitCost: undefined,
  markupPercent: 100,
};

/** Initial values when opening the modal for editing an existing item */
export interface AddServiceProductInitialData {
  title: string;
  description: string;
  qty: number;
  unitPrice: number;
  /** Existing attachments to show in the modal (url/name; file when re-editing with new file). */
  attachments?: ProductAttachment[];
}

export interface AddServiceProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: AddServiceProductSavePayload) => void;
  /** When provided, form is pre-filled (edit mode) */
  initialData?: AddServiceProductInitialData | null;
}

export function AddServiceProductModal({
  isOpen,
  onClose,
  onSave,
  initialData,
}: AddServiceProductModalProps) {
  const { formatMessage } = useIntl();
  const productFilesRef = useRef<UploadedFile[]>([]);
  const [productFiles, setProductFiles] = useState<UploadedFile[]>([]);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<ProductServiceFormValues>({
    defaultValues: DEFAULT_VALUES,
  });

  const nameOptions = useMemo(
    () =>
      SERVICE_NAME_OPTIONS.map((o) => ({
        value: o.value,
        text: o.text,
        description: o.description,
      })),
    [],
  );

  const [selectedNameValue, setSelectedNameValue] = useState("");

  const unitPriceDetailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        unitPriceDetailsRef.current &&
        !unitPriceDetailsRef.current.contains(e.target as Node)
      ) {
        unitPriceDetailsRef.current.removeAttribute("open");
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const qty = watch("qty") ?? 0;
  const unitPrice = watch("unitPrice") ?? 0;
  const unitCost = watch("unitCost");
  const markupPercent = watch("markupPercent");
  const total = Number(qty) * Number(unitPrice);

  useEffect(() => {
    const cost = unitCost != null && unitCost !== "" ? Number(unitCost) : NaN;
    const markup = markupPercent != null && markupPercent !== "" ? Number(markupPercent) : NaN;
    if (Number.isNaN(cost)) {
      setValue("unitPrice", 0);
    } else {
      const computed = cost * (1 + (Number.isNaN(markup) ? 0 : markup) / 100);
      setValue("unitPrice", Math.round(computed * 100) / 100);
    }
  }, [unitCost, markupPercent, setValue]);

  useEffect(() => {
    productFilesRef.current = productFiles;
  }, [productFiles]);

  useEffect(() => {
    if (!isOpen) {
      reset(DEFAULT_VALUES);
      setProductFiles([]);
      setSelectedNameValue("");
    } else if (initialData) {
      reset({
        title: initialData.title,
        description: initialData.description,
        qty: initialData.qty,
        unitPrice: initialData.unitPrice,
        unitCost: undefined,
        markupPercent: undefined,
      });
      const option = SERVICE_NAME_OPTIONS.find((o) => o.text === initialData.title);
      setSelectedNameValue(option?.value ?? "");
      const atts = initialData.attachments ?? [];
      setProductFiles(
        atts.map((a, i) => ({
          id: `existing-${i}`,
          url: typeof a === "string" ? a : a.url,
          name: typeof a === "string" ? a.split("/").pop() ?? "file" : a.name,
          size: 0,
        })),
      );
    } else {
      setProductFiles([]);
    }
  }, [isOpen, reset, initialData]);

  useEffect(() => {
    return () => {
      productFilesRef.current.forEach((item) => {
        if (item.file != null && item.url?.startsWith?.("blob:")) {
          URL.revokeObjectURL(item.url);
        }
      });
      productFilesRef.current = [];
    };
  }, []);

  const handleSave = (data: ProductServiceFormValues) => {
    const imageFiles =
      productFiles.length > 0
        ? productFiles
            .filter((u) => u.file != null)
            .map((u) => ({ file: u.file!, url: u.url }))
        : undefined;
    const attachments: AddServiceProductSavePayload["attachments"] = productFiles
      .map((f) => ({
        url: f.url,
        name: f.name || (f.file?.name ?? "file"),
        file: f.file,
      }))
      .filter((a) => a.url.length > 0);
    const payload: AddServiceProductSavePayload = {
      title: data.title,
      description: data.description,
      qty: Number(data.qty) || 0,
      unitPrice: Number(data.unitPrice) || 0,
      unitCost: data.unitCost != null ? Number(data.unitCost) : undefined,
      markupPercent: data.markupPercent != null ? Number(data.markupPercent) : undefined,
      imageFiles,
      attachments: attachments.length > 0 ? attachments : undefined,
    };
    onSave(payload);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: "addRequest.addServiceProduct.modalTitle" })}
      maxWidth="520px"
      className="add-service-product-modal"
      closeButtonLabel={formatMessage({ id: "addRequest.addServiceProduct.close" })}
      buttons={[
        {
          click: onClose,
          buttonModel: { content: formatMessage({ id: "addRequest.addServiceProduct.cancel" }) },
        },
        {
          click: () => handleSubmit(handleSave)(),
          buttonModel: {
            isPrimary: true,
            content: formatMessage({ id: "addRequest.addServiceProduct.save" }),
          },
        },
      ]}
    >
      <form className="flex flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
        <Controller
          name="title"
          control={control}
          rules={{
            required: formatMessage({ id: "addRequest.validation.lineItemNameRequired" }),
          }}
          render={({ field }) => (
            <SearchableSelect
              id="add-service-name"
              label={formatMessage({ id: "addRequest.addServiceProduct.name" })}
              placeholder={formatMessage({ id: "addRequest.addServiceProduct.namePlaceholder" })}
              searchPlaceholder={formatMessage({ id: "addRequest.addServiceProduct.searchName" })}
              value={selectedNameValue}
              options={nameOptions}
              error={!!errors.title}
              onChange={(val) => {
                setSelectedNameValue(val);
                const opt = SERVICE_NAME_OPTIONS.find((o) => o.value === val);
                if (opt) {
                  field.onChange(opt.text);
                  setValue("description", opt.description);
                }
              }}
            />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="title"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />

        <div>
          <label
            htmlFor="add-service-details"
            className="mb-1 block text-sm text-[var(--color-text-secondary)]"
          >
            {formatMessage({ id: "addRequest.addServiceProduct.details" })}
          </label>
          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <textarea
                id="add-service-details"
                {...field}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value)}
                rows={3}
                className="min-h-[80px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus:border-[#060606] focus:ring-0"
              />
            )}
          />
        </div>

        <div>
          <div className="mb-2 text-sm font-medium text-[var(--color-text-primary)]">
            {formatMessage({ id: "addRequest.addServiceProduct.pricing" })}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Controller
              name="qty"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  id="add-service-qty"
                  type="number"
                  label={formatMessage({ id: "addRequest.addServiceProduct.qty" })}
                  value={field.value === 0 ? "" : String(field.value)}
                  change={(e: { value?: string }) => {
                    const v = (e as { value?: string })?.value;
                    field.onChange(v === "" || v == null ? 0 : Number(v) || 0);
                  }}
                />
              )}
            />
            <div className="relative">
              <FormLabel htmlFor="add-service-unit-price">
                {formatMessage({ id: "addRequest.addServiceProduct.unitPrice" })}
              </FormLabel>
              <details ref={unitPriceDetailsRef} className="unit-price-details group">
                <summary className="w-full flex items-center justify-between gap-2 min-h-[34px] h-[34px] px-3 border rounded bg-[#f9fafb] text-left text-sm leading-5 text-[#374151] outline-none box-border border-[#d1d5db] hover:border-[#9ca3af] focus:border-[#060606] focus:bg-[#f9fafb] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <span className={unitPrice > 0 ? "" : "text-[#9ca3af]"}>
                    {unitPrice > 0 ? String(unitPrice) : "0"}
                  </span>
                  <svg
                    className="shrink-0 w-4 h-4 text-[#6b7280] transition-transform group-open:rotate-180"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </summary>
                <div className="absolute z-50 mt-1 left-0 right-0 rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-3 shadow-lg">
                  <Controller
                    name="unitCost"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionInput
                        id="add-service-unit-cost"
                        type="number"
                        label={formatMessage({ id: "addRequest.addServiceProduct.unitCost" })}
                        value={field.value == null || field.value === "" ? "" : String(field.value)}
                        change={(e: { value?: string }) =>
                          field.onChange((e as { value?: string })?.value ?? "")
                        }
                      />
                    )}
                  />
                  <Controller
                    name="markupPercent"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionInput
                        id="add-service-markup"
                        type="number"
                        label={formatMessage({ id: "addRequest.addServiceProduct.markupPercent" })}
                        value={field.value == null || field.value === "" ? "" : String(field.value)}
                        change={(e: { value?: string }) =>
                          field.onChange((e as { value?: string })?.value ?? "")
                        }
                      />
                    )}
                  />
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {formatMessage({ id: "addRequest.addServiceProduct.calculationsDisclaimer" })}
                  </p>
                </div>
              </details>
            </div>
            <div className="flex flex-col gap-1">
              <label className="block text-sm text-[var(--color-text-secondary)]">
                {formatMessage({ id: "addRequest.addServiceProduct.total" })}
              </label>
              <div className="flex h-[34px] items-center rounded border border-[#D1D5DB] bg-[#F9FAFB] px-3 text-sm text-[var(--color-text-primary)]">
                {Number.isNaN(total) ? "—" : total.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        <FileUpload
          title={formatMessage({ id: "addRequest.addServiceProduct.attachmentsForProduct" })}
          maxFiles={MAX_IMAGES}
          maxFileSize={MAX_FILE_SIZE}
          allowedTypes={["image"]}
          value={productFiles}
          onChange={setProductFiles}
          dropZoneClassName="border-dashed-lg"
        />
      </form>
    </Modal>
  );
}
