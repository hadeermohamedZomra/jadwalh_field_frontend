import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { RefObject } from "react";
import { SyncfusionButton } from "@jadwalh-field/ui";
import type { Control, FieldErrors } from "react-hook-form";
import type { AddRequestFormData } from "./constants";

export interface OverviewSectionProps {
  containerWidth: string;
  control: Control<AddRequestFormData>;
  errors: FieldErrors<AddRequestFormData>;
  imageFiles: Array<{ file: File; url: string }>;
  fileError: string;
  fileInputRef: RefObject<HTMLInputElement | null>;
  maxImages: number;
  onDrop: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (index: number) => void;
}

export function OverviewSection({
  containerWidth,
  control,
  errors,
  imageFiles,
  fileError,
  fileInputRef,
  maxImages,
  onDrop,
  onDragOver,
  onFileChange,
  onRemoveImage,
}: OverviewSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
    >
      <div className="flex items-center px-4 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "addRequest.overview" })}
        </h2>
      </div>
      <div className="p-4 flex flex-col gap-5">
        <div>
          <h3
            className="mt-2 mb-6 text-lg font-medium leading-7 tracking-normal text-[#111827]"
            style={{ fontFamily: "Inter, sans-serif" }}
          >
            {formatMessage({ id: "addRequest.serviceDetails" })}
          </h3>
          <label
            htmlFor="request-service-details"
            className="mb-1 block text-sm text-[var(--color-text-secondary)]"
          >
            {formatMessage({ id: "addRequest.serviceDetailsHint" })}
          </label>
          <Controller
            name="service_details"
            control={control}
            rules={{
              maxLength: {
                value: 500,
                message: formatMessage({ id: "addRequest.validation.serviceDetailsMaxLength" }),
              },
            }}
            render={({ field }) => (
              <textarea
                id="request-service-details"
                {...field}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value)}
                maxLength={500}
                rows={4}
                className="min-h-[114px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus:border-[#060606] focus:bg-[#F9FAFB] focus:ring-0"
                aria-invalid={!!errors.service_details}
              />
            )}
          />
          {errors.service_details && (
            <p className="mt-1 text-sm text-red-500">
              {errors.service_details.message as string}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
            {formatMessage({ id: "addRequest.shareImages" })}
          </label>
          <div
            onDrop={onDrop}
            onDragOver={onDragOver}
            className="border border-dashed rounded-lg px-4 py-8 text-center border-[#D1D5DB] bg-[#F9FAFB] min-h-[120px] flex flex-col items-center justify-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={onFileChange}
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
              {imageFiles.length}/{maxImages}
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
                    onClick={() => onRemoveImage(i)}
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
  );
}
