import { useState } from "react";
import { useIntl } from "react-intl";
import { FileUpload, type UploadedFile } from "@/components/shared/FileUpload";

const FORM_BUILDER_IMAGE_MAX_FILES = 10;

export function FormBuilderImageUploadField({
  /** When false (edit canvas), show UI only — no browse/drop/remove. */
  interactive = false,
  buttonLabel,
  maxFileMb = 50,
}: {
  interactive?: boolean;
  buttonLabel?: string;
  maxFileMb?: number;
}) {
  const intl = useIntl();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const isRtl = intl.locale === "ar";

  return (
    <FileUpload
      allowedTypes={["image"]}
      maxFiles={FORM_BUILDER_IMAGE_MAX_FILES}
      maxFileSize={Math.max(1, maxFileMb) * 1024 * 1024}
      value={files}
      onChange={setFiles}
      disabled={!interactive}
      hideBrowseWhenFull={interactive}
      browseLabel={
        buttonLabel?.trim() ||
        intl.formatMessage({
          id: "settings.requestsBookings.preview.selectImages",
        })
      }
      dropLabel={intl.formatMessage({
        id: "settings.requestsBookings.preview.uploadHint",
      })}
      maxFilesReachedMessage={intl.formatMessage({
        id: "settings.requestsBookings.preview.uploadMaxFilesReached",
      })}
      contentDir={isRtl ? "rtl" : "ltr"}
      className="w-full"
    />
  );
}
