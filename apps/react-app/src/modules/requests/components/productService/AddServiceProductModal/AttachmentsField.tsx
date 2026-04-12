import { Controller } from "react-hook-form";
import type { Control, FieldErrors } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { FieldErrorMessage } from "@jadwalh-field/ui";
import { FileUpload, type UploadedFile } from "@/components/shared";
import type { ProductServiceFormValues } from "../../types";
import { MAX_FILE_SIZE, MAX_IMAGES } from "./constants";

export function AttachmentsField({
  formatMessage,
  control,
  errors,
  productFiles,
  onFilesChange,
}: {
  formatMessage: (descriptor: { id: string }) => string;
  control: Control<ProductServiceFormValues>;
  errors: FieldErrors<ProductServiceFormValues>;
  productFiles: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
}) {
  return (
    <>
      <Controller name="attachments" control={control} render={() => <></>} />
      <div
        className={
          errors.attachments
            ? "rounded-lg border border-red-400 p-1"
            : undefined
        }
      >
        <FileUpload
          title={formatMessage({
            id: "addRequest.addServiceProduct.attachmentsForProduct",
          })}
          maxFiles={MAX_IMAGES}
          maxFileSize={MAX_FILE_SIZE}
          allowedTypes={["image"]}
          imageExtensionOnly
          value={productFiles}
          onChange={onFilesChange}
          dropZoneClassName="border-dashed-lg"
          dropZoneMinHeightClassName="h-[85px] min-h-[85px] max-h-[85px]"
          hideBrowseWhenFull
        />
      </div>
      <ErrorMessage
        errors={errors}
        name="attachments"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
    </>
  );
}
