import { useEffect, useRef, useState, useMemo } from "react";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { Modal, SyncfusionButton, SyncfusionInput, FieldErrorMessage, FormLabel, SearchableSelect } from "@jadwalh-field/ui";
import { ErrorMessage } from "@hookform/error-message";
import type { ProductServiceFormData, ProductServiceFormValues, AddServiceProductSavePayload } from "../types";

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const [imageFiles, setImageFiles] = useState<Array<{ file: File; url: string }>>([]);
  const [fileError, setFileError] = useState("");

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
    if (!isOpen) {
      reset(DEFAULT_VALUES);
      setImageFiles([]);
      setFileError("");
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
    }
  }, [isOpen, reset, initialData]);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
    };
  }, []);

  function addFiles(files: File[]) {
    const imageFilesList = files.filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length + imageFilesList.length > MAX_IMAGES) {
      setFileError(formatMessage({ id: "addRequest.imagesMaxCount" }));
      return;
    }
    for (const file of imageFilesList) {
      if (file.size > MAX_FILE_SIZE) {
        setFileError(formatMessage({ id: "addRequest.imageMaxSize" }));
        return;
      }
    }
    setFileError("");
    const items = imageFilesList.map((file) => {
      const url = URL.createObjectURL(file);
      objectUrlsRef.current.push(url);
      return { file, url };
    });
    setImageFiles((prev) => [...prev, ...items].slice(0, MAX_IMAGES));
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const removeImage = (index: number) => {
    setImageFiles((prev) => {
      const item = prev[index];
      if (item) {
        URL.revokeObjectURL(item.url);
        objectUrlsRef.current = objectUrlsRef.current.filter((u) => u !== item.url);
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) addFiles(Array.from(e.dataTransfer.files));
  };

  const handleDragOver = (e: React.DragEvent) => e.preventDefault();

  const handleSave = (data: ProductServiceFormValues) => {
    const payload: AddServiceProductSavePayload = {
      title: data.title,
      description: data.description,
      qty: Number(data.qty) || 0,
      unitPrice: Number(data.unitPrice) || 0,
      unitCost: data.unitCost != null ? Number(data.unitCost) : undefined,
      markupPercent: data.markupPercent != null ? Number(data.markupPercent) : undefined,
      imageFiles: imageFiles.length > 0 ? imageFiles : undefined,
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

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-sm font-medium text-[var(--color-text-primary)]">
              {formatMessage({ id: "addRequest.addServiceProduct.shareImages" })}
            </label>
            <span className="text-xs text-[var(--color-text-muted)]">
              {imageFiles.length}/{MAX_IMAGES}
            </span>
          </div>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-8"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
            <SyncfusionButton
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              {formatMessage({ id: "addRequest.addServiceProduct.browse" })}
            </SyncfusionButton>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {formatMessage({ id: "addRequest.addServiceProduct.orDropFiles" })}
            </p>
          </div>
          {fileError && (
            <p className="mt-1 text-xs text-red-500">{fileError}</p>
          )}
          {imageFiles.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {imageFiles.map((item, i) => (
                <div key={i} className="relative">
                  <img
                    src={item.url}
                    alt={item.file.name}
                    className="h-16 w-16 rounded-md border border-[#E5E7EB] object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-none bg-red-500 text-xs leading-none text-white"
                    aria-label={formatMessage({ id: "addRequest.addServiceProduct.close" })}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
