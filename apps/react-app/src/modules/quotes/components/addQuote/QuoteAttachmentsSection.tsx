import { useIntl } from "react-intl";
import { FiPlus } from "react-icons/fi";
import { HiOutlineTrash } from "react-icons/hi2";
import { FileUpload, type UploadedFile } from "@/components/shared";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_ATTACHMENTS = 3;
const MAX_IMAGES = 3;

function RemovableUploadCard({
  title,
  files,
  onChange,
  onRemove,
  allowedTypes,
  browseLabel,
  dropLabel,
}: {
  title: string;
  files: UploadedFile[];
  onChange: (files: UploadedFile[]) => void;
  onRemove: () => void;
  allowedTypes: ("image" | "pdf" | "excel")[];
  browseLabel: string;
  dropLabel: string;
}) {
  const { formatMessage } = useIntl();

  return (
    <div className="overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
      <div className="flex items-center justify-between gap-3 border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3 md:px-6">
        <h2 className="m-0 text-lg font-semibold leading-7 text-[var(--color-text-primary)]">
          {title}
        </h2>
        <button
          type="button"
          className="flex shrink-0 items-center justify-center rounded p-1.5 text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#111827]"
          aria-label={formatMessage({ id: "quotes.form.removeSection" })}
          onClick={onRemove}
        >
          <HiOutlineTrash className="h-5 w-5" />
        </button>
      </div>
      <div className="p-6">
        <FileUpload
          maxFiles={
            allowedTypes.length === 1 && allowedTypes[0] === "image"
              ? MAX_IMAGES
              : MAX_ATTACHMENTS
          }
          maxFileSize={MAX_FILE_SIZE}
          allowedTypes={allowedTypes}
          value={files}
          onChange={onChange}
          browseLabel={browseLabel}
          dropLabel={dropLabel}
          dropZoneClassName="border-dashed-lg"
        />
      </div>
    </div>
  );
}

export interface QuoteAttachmentsSectionProps {
  containerWidth: string;
  attachmentFiles: UploadedFile[];
  imageFiles: UploadedFile[];
  onAttachmentFilesChange: (files: UploadedFile[]) => void;
  onImageFilesChange: (files: UploadedFile[]) => void;
  attachmentsExpanded: boolean;
  imagesExpanded: boolean;
  onExpandAttachments: () => void;
  onExpandImages: () => void;
  onCollapseAttachments: () => void;
  onCollapseImages: () => void;
}

export function QuoteAttachmentsSection({
  containerWidth,
  attachmentFiles,
  imageFiles,
  onAttachmentFilesChange,
  onImageFilesChange,
  attachmentsExpanded,
  imagesExpanded,
  onExpandAttachments,
  onExpandImages,
  onCollapseAttachments,
  onCollapseImages,
}: QuoteAttachmentsSectionProps) {
  const { formatMessage } = useIntl();

  const showAttachmentsBlock =
    attachmentsExpanded || attachmentFiles.length > 0;
  const showImagesBlock = imagesExpanded || imageFiles.length > 0;
  const showAddSectionBar = !showAttachmentsBlock || !showImagesBlock;

  const pillClassName =
    "inline-flex cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white px-4 py-1.5 text-sm font-medium text-[var(--color-text-primary)] shadow-sm transition-colors hover:bg-[#F9FAFB]";

  return (
    <div className={`${containerWidth} flex flex-col gap-4`}>
      {showAddSectionBar ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border-[0.5px] border-[#3C3C434A] bg-[#F3F4F6] px-4 py-3 md:gap-4 md:px-5">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[var(--color-text-primary)]">
            <FiPlus className="h-4 w-4 text-[#374151]" aria-hidden />
            {formatMessage({ id: "invoices.form.addSection" })}
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 rounded-lg bg-[#E5E7EB]/70 p-1.5 sm:flex-initial">
            {!showAttachmentsBlock ? (
              <button
                type="button"
                className={pillClassName}
                onClick={onExpandAttachments}
              >
                {formatMessage({ id: "quotes.form.addFile" })}
              </button>
            ) : null}
            {!showImagesBlock ? (
              <button
                type="button"
                className={pillClassName}
                onClick={onExpandImages}
              >
                {formatMessage({ id: "quotes.form.addImageButton" })}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {showAttachmentsBlock ? (
        <RemovableUploadCard
          title={formatMessage({ id: "quotes.form.attachmentsList" })}
          files={attachmentFiles}
          onChange={onAttachmentFilesChange}
          onRemove={onCollapseAttachments}
          allowedTypes={["pdf", "excel", "image"]}
          browseLabel={formatMessage({ id: "fileUpload.browse" })}
          dropLabel={formatMessage({ id: "fileUpload.dropLabel" })}
        />
      ) : null}

      {showImagesBlock ? (
        <RemovableUploadCard
          title={formatMessage({ id: "quotes.form.imagesList" })}
          files={imageFiles}
          onChange={onImageFilesChange}
          onRemove={onCollapseImages}
          allowedTypes={["image"]}
          browseLabel={formatMessage({ id: "fileUpload.browse" })}
          dropLabel={formatMessage({ id: "fileUpload.dropLabel" })}
        />
      ) : null}
    </div>
  );
}
