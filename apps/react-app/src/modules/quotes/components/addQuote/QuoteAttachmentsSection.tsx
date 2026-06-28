import { useIntl } from "react-intl";
import { FiPlus } from "react-icons/fi";
import { HiOutlineTrash } from "react-icons/hi2";
import { FileUpload, type UploadedFile } from "@/components/shared";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_ATTACHMENTS = 10;
const MAX_IMAGES = 10;

function SectionUploadBlock({
  title,
  files,
  onChange,
  onRemoveSection,
  allowedTypes,
  browseLabel,
  dropLabel,
}: {
  title: string;
  files: UploadedFile[];
  onChange: (files: UploadedFile[]) => void;
  onRemoveSection: () => void;
  allowedTypes: ("image" | "pdf" | "excel")[];
  browseLabel: string;
  dropLabel: string;
}) {
  const { formatMessage } = useIntl();

  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3">
        <span className="text-sm font-semibold text-[#111827]">{title}</span>
        <button
          type="button"
          className="flex shrink-0 items-center justify-center rounded p-1.5 text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#111827]"
          aria-label={formatMessage({ id: "quotes.form.removeSection" })}
          onClick={onRemoveSection}
        >
          <HiOutlineTrash className="h-4 w-4" />
        </button>
      </div>
      <div className="p-4 md:p-5">
        <FileUpload
          maxFiles={allowedTypes.length === 1 && allowedTypes[0] === "image" ? MAX_IMAGES : MAX_ATTACHMENTS}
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

  const headerButtonClassName =
    "inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-1.5 text-sm font-medium text-[#374151] shadow-sm transition-colors hover:bg-[#F9FAFB]";

  return (
    <div
      className={`${containerWidth} rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3 md:px-6">
        <h2 className="m-0 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "quotes.form.attachments" })}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {!showAttachmentsBlock ? (
            <button
              type="button"
              className={headerButtonClassName}
              onClick={onExpandAttachments}
            >
              <FiPlus size={16} aria-hidden />
              {formatMessage({ id: "quotes.form.addFile" })}
            </button>
          ) : null}
          {!showImagesBlock ? (
            <button
              type="button"
              className={headerButtonClassName}
              onClick={onExpandImages}
            >
              <FiPlus size={16} aria-hidden />
              {formatMessage({ id: "quotes.form.addImageButton" })}
            </button>
          ) : null}
        </div>
      </div>

      {showAttachmentsBlock || showImagesBlock ? (
        <div className="flex flex-col gap-4 p-4 md:p-6">
          {showAttachmentsBlock ? (
            <SectionUploadBlock
              title={formatMessage({ id: "quotes.form.attachmentsList" })}
              files={attachmentFiles}
              onChange={onAttachmentFilesChange}
              onRemoveSection={onCollapseAttachments}
              allowedTypes={["pdf", "excel", "image"]}
              browseLabel={formatMessage({ id: "fileUpload.browse" })}
              dropLabel={formatMessage({ id: "fileUpload.dropLabel" })}
            />
          ) : null}
          {showImagesBlock ? (
            <SectionUploadBlock
              title={formatMessage({ id: "quotes.form.imagesList" })}
              files={imageFiles}
              onChange={onImageFilesChange}
              onRemoveSection={onCollapseImages}
              allowedTypes={["image"]}
              browseLabel={formatMessage({ id: "fileUpload.browse" })}
              dropLabel={formatMessage({ id: "fileUpload.dropLabel" })}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
