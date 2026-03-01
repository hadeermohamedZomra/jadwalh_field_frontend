import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { FiCalendar, FiFileText } from "react-icons/fi";
import {
  SyncfusionButton,
  SyncfusionInput,
  SyncfusionSelect,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import { ErrorMessage } from "@hookform/error-message";
import { useLayout } from "@/contexts/LayoutContext";

const MAX_IMAGES = 3;
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export interface AddRequestFormData {
  title: string;
  client_id: string;
  property_id: string;
  registered_at: string;
  service_details: string;
}

const DEFAULT_VALUES: AddRequestFormData = {
  title: "",
  client_id: "",
  property_id: "",
  registered_at: "",
  service_details: "",
};

function formatRegisteredDate(): string {
  return new Date().toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AddRequestForm() {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const navigate = useNavigate();
  const { setHideSidebar } = useLayout();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageFiles, setImageFiles] = useState<Array<{ file: File; url: string }>>([]);
  const [fileError, setFileError] = useState("");
  const objectUrlsRef = useRef<string[]>([]);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AddRequestFormData>({
    defaultValues: {
      ...DEFAULT_VALUES,
      registered_at: formatRegisteredDate(),
    },
  });

  const registeredAt = watch("registered_at");

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  useEffect(() => {
    setValue("registered_at", formatRegisteredDate());
  }, [setValue]);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const addFiles = (files: File[]) => {
    const imageFilesList = files.filter((f) => f.type.startsWith("image/"));
    const totalCount = imageFiles.length + imageFilesList.length;
    if (totalCount > MAX_IMAGES) {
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
  };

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
    setFileError("");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) addFiles(Array.from(e.dataTransfer.files));
  };

  const handleDragOver = (e: React.DragEvent) => e.preventDefault();

  const handleBack = () => navigate("/requests");

  const onSubmit = (data: AddRequestFormData) => {
    // TODO: submit via API (include imageFiles)
    console.log("Save request", data, imageFiles);
    navigate("/requests");
  };

  // Dummy options until API is connected
  const clientOptions = [
    { value: "", text: formatMessage({ id: "addRequest.selectClient" }) },
    { value: "1", text: "Client A" },
    { value: "2", text: "Client B" },
  ];
  const propertyOptions = [
    { value: "", text: formatMessage({ id: "addRequest.propertyList" }) },
    { value: "1", text: "Property 1" },
    { value: "2", text: "Property 2" },
  ];

  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  return (
    <div
      className={`min-h-screen bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="w-full flex flex-col items-center">
        {/* Header: layout main has p-6 (24px). We want 16px from top → -mt-2 so header top is 16px from main top. */}
        <div className="w-full flex items-center justify-center -mt-2 mb-7">
          <div
            className={`flex items-center justify-between ${isMobile ? "w-full" : "w-[960px]"}`}
          >
            <button
              type="button"
              className="flex gap-2 items-center cursor-pointer bg-transparent border-none text-inherit"
              onClick={handleBack}
              aria-label={formatMessage({ id: "addRequest.back" })}
            >
              {isRTL ? (
                <HiMiniArrowRight className="w-4 h-4 text-[#111827]" />
              ) : (
                <HiMiniArrowLeft className="w-4 h-4 text-[#111827]" />
              )}
              <p className="text-[18px] leading-[28px] text-[#111827] font-semibold">
                {formatMessage({ id: "addRequest.title" })}
              </p>
            </button>
            <div className="flex gap-2">
              <SyncfusionButton variant="outline" onClick={handleBack}>
                {formatMessage({ id: "settings.cancel" })}
              </SyncfusionButton>
              <SyncfusionButton
                variant="primary"
                onClick={handleSubmit(onSubmit)}
              >
                {formatMessage({ id: "addRequest.saveRequest" })}
              </SyncfusionButton>
            </div>
          </div>
        </div>

        <form
          className="flex flex-col gap-5 pb-10"
          onSubmit={handleSubmit(onSubmit)}
        >
          {/* Request details */}
          <div
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
          >
            <div className="flex items-center px-4 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
              <h2 className="text-lg text-[var(--color-text-primary)] py-3">
                {formatMessage({ id: "addRequest.requestDetails" })}
              </h2>
            </div>
            <div className="p-4 flex flex-col gap-5">
              <div className="flex flex-col md:flex-row gap-4 md:gap-4 w-full">
                <div className="w-full md:flex-1">
                  <Controller
                    name="title"
                    control={control}
                    rules={{
                      required: formatMessage({
                        id: "addRequest.validation.titleRequired",
                      }),
                    }}
                    render={({ field }) => (
                      <SyncfusionInput
                        id="request-title"
                        label={formatMessage({ id: "addRequest.titleLabel" })}
                        placeholder={formatMessage({
                          id: "addRequest.titlePlaceholder",
                        })}
                        value={field.value}
                        change={(e: { value?: string }) =>
                          field.onChange((e as { value?: string })?.value ?? "")
                        }
                        error={!!errors.title}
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
                </div>
              </div>
              <div className="flex flex-col md:flex-row gap-4 md:gap-4 w-full">
                <div className="w-full md:flex-1">
                  <Controller
                    name="client_id"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionSelect
                        id="request-client"
                        dataSource={clientOptions}
                        fields={{ text: "text", value: "value" }}
                        label={formatMessage({ id: "addRequest.clientName" })}
                        value={field.value}
                        change={(e: { value?: string }) =>
                          field.onChange((e as { value?: string })?.value ?? "")
                        }
                        error={!!errors.client_id}
                      />
                    )}
                  />
                </div>
                <div className="w-full md:flex-1">
                  <Controller
                    name="property_id"
                    control={control}
                    render={({ field }) => (
                      <SyncfusionSelect
                        id="request-property"
                        dataSource={propertyOptions}
                        fields={{ text: "text", value: "value" }}
                        label={formatMessage({ id: "addRequest.selectProperty" })}
                        value={field.value}
                        change={(e: { value?: string }) =>
                          field.onChange((e as { value?: string })?.value ?? "")
                        }
                        error={!!errors.property_id}
                      />
                    )}
                  />
                </div>
              </div>
              <div className="w-full md:max-w-[200px]">
                <SyncfusionInput
                  id="request-registered-at"
                  label={formatMessage({ id: "addRequest.registeredAt" })}
                  value={registeredAt}
                  enabled={false}
                />
              </div>
            </div>
          </div>

          {/* Overview */}
          <div
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
          >
            <div className="flex items-center px-4 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
              <h2 className="text-lg text-[var(--color-text-primary)] py-3">
                {formatMessage({ id: "addRequest.overview" })}
              </h2>
            </div>
            <div className="p-4 flex flex-col gap-5">
              <div>
                <Controller
                  name="service_details"
                  control={control}
                  render={({ field }) => (
                    <SyncfusionInput
                      id="request-service-details"
                      type="textarea"
                      label={formatMessage({ id: "addRequest.serviceDetails" })}
                      placeholder={formatMessage({
                        id: "addRequest.serviceDetailsPlaceholder",
                      })}
                      value={field.value}
                      change={(e: { value?: string }) =>
                        field.onChange((e as { value?: string })?.value ?? "")
                      }
                      error={!!errors.service_details}
                    />
                  )}
                />
                <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                  {formatMessage({ id: "addRequest.serviceDetailsHint" })}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
                  {formatMessage({ id: "addRequest.shareImages" })}
                </label>
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className="border border-dashed rounded-lg px-4 py-8 text-center border-[#D1D5DB] bg-[#F9FAFB] min-h-[120px] flex flex-col items-center justify-center gap-2"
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
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {formatMessage({ id: "addRequest.browse" })}
                  </SyncfusionButton>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    {formatMessage({ id: "addRequest.orDropFiles" })}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {imageFiles.length}/{MAX_IMAGES}
                  </p>
                </div>
                {fileError && (
                  <p className="text-xs text-red-500 mt-1">{fileError}</p>
                )}
                {imageFiles.length > 0 && (
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {imageFiles.map((item, i) => (
                      <div key={i} className="relative">
                        <img
                          src={item.url}
                          alt={item.file.name}
                          className="w-16 h-16 object-cover rounded-md border border-[#E5E7EB]"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(i)}
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-xs flex items-center justify-center cursor-pointer border-none leading-none"
                          aria-label={formatMessage({ id: "addRequest.removeImage" })}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Visits schedule */}
          <div
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
          >
            <div className="flex items-center justify-between px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
              <h2 className="text-lg text-[var(--color-text-primary)]">
                {formatMessage({ id: "addRequest.visitsSchedule" })}
              </h2>
              <span className="text-sm text-[var(--color-text-secondary)]">
                {formatMessage({ id: "addRequest.visitsCount" }, { count: 0 })}
              </span>
            </div>
            <div className="p-8 flex flex-col items-center justify-center gap-3 min-h-[140px]">
              <FiCalendar className="w-10 h-10 text-[var(--color-text-muted)]" />
              <p className="text-sm text-[var(--color-text-secondary)] text-center max-w-sm">
                {formatMessage({ id: "addRequest.visitsHint" })}
              </p>
              <SyncfusionButton type="button" variant="primary">
                <span className="flex items-center gap-2">
                  <span>+</span>
                  {formatMessage({ id: "addRequest.addVisit" })}
                </span>
              </SyncfusionButton>
            </div>
          </div>

          {/* Notes */}
          <div
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
          >
            <div className="flex items-center px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
              <h2 className="text-lg text-[var(--color-text-primary)]">
                {formatMessage({ id: "addRequest.notes" })}
              </h2>
            </div>
            <div className="p-8 flex flex-col items-center justify-center gap-3 min-h-[140px]">
              <FiFileText className="w-10 h-10 text-[var(--color-text-muted)]" />
              <p className="text-sm text-[var(--color-text-secondary)] text-center max-w-sm">
                {formatMessage({ id: "addRequest.notesHint" })}
              </p>
              <SyncfusionButton type="button" variant="primary">
                <span className="flex items-center gap-2">
                  <span>+</span>
                  {formatMessage({ id: "addRequest.addNote" })}
                </span>
              </SyncfusionButton>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
