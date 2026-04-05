import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { FieldErrorMessage } from "@jadwalh-field/ui";
import { FileUpload, type UploadedFile } from "@/components/shared";
import type { Control, FieldErrors } from "react-hook-form";
import type { AddRequestFormData } from "./constants";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export interface OverviewSectionProps {
  containerWidth: string;
  control: Control<AddRequestFormData>;
  errors: FieldErrors<AddRequestFormData>;
  overviewFiles: UploadedFile[];
  onOverviewFilesChange: (files: UploadedFile[]) => void;
  maxImages: number;
}

export function OverviewSection({
  containerWidth,
  control,
  errors,
  overviewFiles,
  onOverviewFilesChange,
  maxImages,
}: OverviewSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
    >
      <div className="flex items-center px-4 md:px-6 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "addRequest.overview" })}
        </h2>
      </div>
      <div className="px-4 md:px-6 py-4 flex flex-col gap-5">
        <div>
          <h3 className="mt-2 mb-6 text-lg font-medium leading-7 tracking-normal text-[var(--color-text-primary)]">
            {formatMessage({ id: "addRequest.serviceDetails" })}
          </h3>
          <label
            htmlFor="request-overview-details"
            className="mb-1 block text-sm text-[var(--color-text-secondary)]"
          >
            {formatMessage({ id: "addRequest.serviceDetailsHint" })}
          </label>
          <Controller
            name="overview_details"
            control={control}
            rules={{
              maxLength: {
                value: 500,
                message: formatMessage({ id: "addRequest.validation.serviceDetailsMaxLength" }),
              },
            }}
            render={({ field }) => (
              <textarea
                id="request-overview-details"
                {...field}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value)}
                maxLength={500}
                rows={4}
                className="min-h-[114px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus:border-[#060606] focus:bg-[#F9FAFB] focus:ring-0"
                aria-invalid={!!errors.overview_details}
              />
            )}
          />
          {errors.overview_details && (
            <p className="mt-1 text-sm text-red-500">
              {errors.overview_details.message as string}
            </p>
          )}
        </div>
        <Controller name="attachments" control={control} render={() => <></>} />
        <div
          className={
            errors.attachments
              ? "rounded-lg border border-red-400 p-1"
              : undefined
          }
        >
          <FileUpload
            title={formatMessage({ id: "addRequest.shareImages" })}
            maxFiles={maxImages}
            maxFileSize={MAX_FILE_SIZE}
            allowedTypes={["image"]}
            value={overviewFiles}
            onChange={onOverviewFilesChange}
            dropZoneClassName="border-dashed-lg"
          />
        </div>
        <ErrorMessage
          errors={errors}
          name="attachments"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />
      </div>
    </div>
  );
}
