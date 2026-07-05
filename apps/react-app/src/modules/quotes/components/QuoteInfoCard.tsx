import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import {
  isAttachmentImage,
  AttachmentTypeBadge,
} from "@/components/shared/AttachmentTypeBadge";
import { ImageLightbox } from "@/modules/requests/components/note/ImageLightbox";
import type { UploadedFile } from "@/components/shared";

export interface QuoteInfoCardProps {
  introductionTitle?: string;
  introductionDescription?: string;
  clientMessage?: string;
  contractDisclaimer?: string;
  attachmentFiles?: UploadedFile[];
  imageFiles?: UploadedFile[];
  sectionTitle?: string;
}

function SectionBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="m-0 text-sm font-medium text-[#111827]">{title}</h4>
      <div className="text-sm text-[#374151] whitespace-pre-wrap break-words">
        {children}
      </div>
    </div>
  );
}

export function QuoteInfoCard({
  introductionTitle = "",
  introductionDescription = "",
  clientMessage = "",
  contractDisclaimer = "",
  attachmentFiles = [],
  imageFiles = [],
  sectionTitle = "",
}: QuoteInfoCardProps) {
  const intl = useIntl();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const allImages = useMemo(() => {
    const fromImageFiles = imageFiles.map((f) => ({
      url: f.url,
      id: f.id,
      name: f.name,
    }));
    const fromAttachments = attachmentFiles
      .filter((f) => isAttachmentImage(f.name, f.url))
      .map((f) => ({ url: f.url, id: f.id, name: f.name }));
    return [...fromImageFiles, ...fromAttachments];
  }, [imageFiles, attachmentFiles]);

  const imageAttachmentIds = useMemo(
    () =>
      new Set(
        attachmentFiles
          .filter((f) => isAttachmentImage(f.name, f.url))
          .map((f) => f.id),
      ),
    [attachmentFiles],
  );

  const hasIntroduction = Boolean(introductionTitle || introductionDescription);
  const hasClientMessage = Boolean(clientMessage);
  const hasContract = Boolean(contractDisclaimer);
  const hasAttachments = attachmentFiles.length > 0;
  const hasImages = imageFiles.length > 0;

  const showCard =
    hasIntroduction ||
    hasClientMessage ||
    hasContract ||
    hasAttachments ||
    hasImages;
  if (!showCard) return null;

  return (
    <div className="w-full overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
      <div className="min-h-[48px] border-b-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3">
        <h3 className="m-0 text-sm font-semibold text-[#111827]">
          {sectionTitle}
        </h3>
      </div>
      <div className="flex flex-col gap-4 p-4">
        {hasIntroduction && (
          <SectionBlock
            title={intl.formatMessage({
              id: "quotes.detail.introductionTitle",
            })}
          >
            {introductionTitle && (
              <p className="m-0 text-sm text-[#374151] whitespace-pre-wrap break-words">
                {introductionTitle}
              </p>
            )}
            
          </SectionBlock>
        )}

        {introductionDescription && (
          <SectionBlock
            title={intl.formatMessage({
              id: "quotes.detail.introductionDescription",
            })}
          >
            <p className="m-0 mt-1 text-sm text-[#374151] whitespace-pre-wrap break-words">
              {introductionDescription}
            </p>
          </SectionBlock>
        )}

        {hasClientMessage && (
          <SectionBlock
            title={intl.formatMessage({ id: "quotes.detail.clientMessage" })}
          >
            {clientMessage}
          </SectionBlock>
        )}

        {hasContract && (
          <SectionBlock
            title={intl.formatMessage({
              id: "quotes.detail.contractDisclaimer",
            })}
          >
            {contractDisclaimer}
          </SectionBlock>
        )}

        {hasAttachments && (
          <SectionBlock
            title={intl.formatMessage({ id: "quotes.detail.attachments" })}
          >
            <div className="flex flex-wrap gap-2 mt-1">
              {attachmentFiles.map((file) => {
                const title = file.name?.trim() || undefined;
                if (imageAttachmentIds.has(file.id)) {
                  const idx = allImages.findIndex((img) => img.id === file.id);
                  return (
                    <button
                      key={file.id}
                      type="button"
                      title={title}
                      onClick={() => setLightboxIndex(idx)}
                      className="p-0 border-none bg-transparent cursor-zoom-in rounded-lg overflow-hidden shrink-0"
                    >
                      <img
                        src={file.url}
                        alt={file.name || ""}
                        className="w-16 h-16 object-cover rounded-md border border-[#E5E7EB]"
                      />
                    </button>
                  );
                }
                return (
                  <a
                    key={file.id}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={title}
                    className="shrink-0 w-16 h-16 rounded-md overflow-hidden block transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#060606]"
                  >
                    <AttachmentTypeBadge
                      fileName={file.name}
                      className="size-full min-h-0 min-w-0 rounded-md text-[10px]"
                    />
                  </a>
                );
              })}
            </div>
          </SectionBlock>
        )}

        {hasImages && (
          <SectionBlock
            title={intl.formatMessage({ id: "quotes.detail.images" })}
          >
            <div className="flex flex-wrap gap-2 mt-1">
              {imageFiles.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  title={img.name?.trim() || undefined}
                  onClick={() => setLightboxIndex(idx)}
                  className="p-0 border-none bg-transparent cursor-zoom-in rounded-lg overflow-hidden shrink-0"
                >
                  <img
                    src={img.url}
                    alt={img.name || ""}
                    className="w-16 h-16 object-cover rounded-md border border-[#E5E7EB]"
                  />
                </button>
              ))}
            </div>
          </SectionBlock>
        )}
      </div>

      {lightboxIndex !== null && allImages.length > 0 && (
        <ImageLightbox
          images={allImages}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChange={setLightboxIndex}
        />
      )}
    </div>
  );
}
