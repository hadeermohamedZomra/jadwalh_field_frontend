import { useIntl } from "react-intl";
import { Controller, type Control } from "react-hook-form";
import { FiPlus } from "react-icons/fi";
import { HiOutlineTrash } from "react-icons/hi2";
import {
  FieldErrorMessage,
  SyncfusionButton,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { FileUpload, type UploadedFile } from "@/components/shared";
import type { AddQuoteFormData } from "./constants";
import { INTRODUCTION_DESCRIPTION_MAX_LENGTH } from "./constants";

const INTRO_IMAGE_MAX_SIZE = 25 * 1024 * 1024;

export interface IntroductionSectionProps {
  containerWidth: string;
  control: Control<AddQuoteFormData>;
  isExpanded: boolean;
  onExpand: () => void;
  onRemove: () => void;
  introductionImage: UploadedFile[];
  onIntroductionImageChange: (files: UploadedFile[]) => void;
}

export function IntroductionSection({
  containerWidth,
  control,
  isExpanded,
  onExpand,
  onRemove,
  introductionImage,
  onIntroductionImageChange,
}: IntroductionSectionProps) {
  const { formatMessage } = useIntl();

  if (!isExpanded) {
    return (
      <div
        className={`${containerWidth} flex items-center justify-between rounded-lg border-[0.5px] border-[#3C3C434A] bg-white px-4 py-3 md:px-6`}
      >
        <h2 className="m-0 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "quotes.form.introduction" })}
        </h2>
        <SyncfusionButton
          type="button"
          variant="outline"
          onClick={onExpand}
          className="!min-h-8 w-[80px]"
        >
          <span className="flex items-center gap-1.5">
            <FiPlus size={16} />
            {formatMessage({ id: "quotes.form.add" })}
          </span>
        </SyncfusionButton>
      </div>
    );
  }

  return (
    <div
      className={`${containerWidth} overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex items-center justify-between gap-3 border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3 md:px-6">
        <h2 className="m-0 text-lg font-semibold leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "quotes.form.introduction" })}
        </h2>
        <button
          type="button"
          className="flex shrink-0 items-center justify-center rounded p-1.5 text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#111827]"
          aria-label={formatMessage({ id: "quotes.form.removeIntroduction" })}
          onClick={onRemove}
        >
          <HiOutlineTrash className="h-5 w-5" />
        </button>
      </div>
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <FileUpload
          title={formatMessage({ id: "quotes.form.addImage" })}
          maxFiles={1}
          maxFileSize={INTRO_IMAGE_MAX_SIZE}
          allowedTypes={["image"]}
          value={introductionImage}
          onChange={onIntroductionImageChange}
          hideBrowseWhenFull
          dropZoneClassName="border-dashed-lg"
        />
        <p className="m-0 text-xs text-[#9CA3AF]">
          {formatMessage({ id: "quotes.form.introImageHint" })}
        </p>
        <Controller
          name="introduction_title"
          control={control}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1">
              <SyncfusionInput
                id="quote-intro-title"
                label={formatMessage({ id: "quotes.form.introTitle" })}
                value={field.value ?? ""}
                change={(e: { value?: string }) =>
                  field.onChange(e?.value ?? "")
                }
                error={!!fieldState.error}
              />
              {fieldState.error?.message ? (
                <FieldErrorMessage message={fieldState.error.message} />
              ) : null}
            </div>
          )}
        />
        <Controller
          name="introduction_description"
          control={control}
          rules={{
            maxLength: {
              value: INTRODUCTION_DESCRIPTION_MAX_LENGTH,
              message: formatMessage({
                id: "quotes.form.validation.introMaxLength",
              }),
            },
          }}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="quote-intro-description"
                className="text-sm text-[#374151]"
              >
                {formatMessage({ id: "quotes.form.introDescription" })}
              </label>
              <textarea
                id="quote-intro-description"
                {...field}
                value={field.value ?? ""}
                onChange={(e) =>
                  field.onChange(
                    e.target.value.slice(0, INTRODUCTION_DESCRIPTION_MAX_LENGTH),
                  )
                }
                maxLength={INTRODUCTION_DESCRIPTION_MAX_LENGTH}
                rows={5}
                className={`min-h-[120px] w-full resize-y rounded-lg border bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[#060606] ${
                  fieldState.error ? "border-red-500" : "border-[#D1D5DB]"
                }`}
              />
              {fieldState.error?.message ? (
                <FieldErrorMessage message={fieldState.error.message} />
              ) : null}
            </div>
          )}
        />
      </div>
    </div>
  );
}
