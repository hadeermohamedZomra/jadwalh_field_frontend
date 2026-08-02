import { useState } from "react";
import { useIntl } from "react-intl";
import { FileUpload, type UploadedFile } from "@/components/shared/FileUpload";

const FORM_BUILDER_IMAGE_MAX_FILES = 10;

export function FormBuilderImageUploadField({
  /** When false (edit canvas), show UI only — no browse/drop/remove. */
  interactive = false,
}: {
  interactive?: boolean;
}) {
  const intl = useIntl();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const isRtl = intl.locale === "ar";

  return (
    <FileUpload
      allowedTypes={["image"]}
      maxFiles={FORM_BUILDER_IMAGE_MAX_FILES}
      value={files}
      onChange={setFiles}
      disabled={!interactive}
      hideBrowseWhenFull={interactive}
      browseLabel={intl.formatMessage({
        id: "settings.requestsBookings.preview.selectImages",
      })}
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
