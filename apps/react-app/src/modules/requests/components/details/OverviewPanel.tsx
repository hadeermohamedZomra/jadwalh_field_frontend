import type { ReactNode } from "react";
import { useState, useMemo } from "react";
import { useIntl } from "react-intl";
import { StatusBadge } from "@jadwalh-field/ui";
import type { RequestDetail, RequestDetailImage } from "../../types";
import { ImageLightbox } from "../note/ImageLightbox";

interface OverviewPanelProps {
  request: RequestDetail;
}

export function OverviewPanel({ request }: OverviewPanelProps) {
  const intl = useIntl();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const overviewAttachments =
    request.attachments?.length ? request.attachments : request.images ?? [];
  const imageAttachments = useMemo(
    () => overviewAttachments.filter((f) => isImageAttachment(f)),
    [overviewAttachments],
  );

  return (
    <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29 min-h-[48px]">
        <h3 className="text-foreground text-sm font-semibold">
          {intl.formatMessage({ id: "requests.details.overview" })}
        </h3>
      </div>

      <div className="px-4 pt-3 pb-4 flex flex-col">
        <div className="flex flex-col gap-2">
          <OverviewRow label={intl.formatMessage({ id: "requests.details.status" })}>
            <StatusBadge status={request.status} label={request.statusLabel} />
          </OverviewRow>

          <OverviewRow label={intl.formatMessage({ id: "requests.details.requestId" })}>
            <span className="text-sm text-foreground">{request.requestNumber}</span>
          </OverviewRow>

          <OverviewRow label={intl.formatMessage({ id: "requests.details.requestDate" })}>
            <span className="text-sm text-foreground">{request.date}</span>
          </OverviewRow>
        </div>

        <div
          className="border-t-[0.5px] border-[#3C3C434A]/29 -mx-4 mt-3"
          role="presentation"
        />

        <div className="pt-3">
          <p className="text-xs font-medium text-[#6B7280] mb-2">
            {intl.formatMessage({ id: "requests.details.requestDescription" })}
          </p>
          <p className="text-sm text-foreground leading-relaxed">{request.description}</p>
        </div>

        <div
          className="border-t-[0.5px] border-[#3C3C434A]/29 -mx-4 mt-3"
          role="presentation"
        />

        <div className="pt-3">
          <p className="text-xs font-medium text-[#6B7280] mb-2">
            {intl.formatMessage({ id: "requests.details.attachments" })}
          </p>
          {overviewAttachments.length > 0 ? (
            <>
              <div className="flex flex-wrap gap-2">
                {overviewAttachments.map((file) => {
                  const title = [file.name, formatAttachmentSize(file.size)]
                    .filter(Boolean)
                    .join(" · ");
                  if (isImageAttachment(file)) {
                    const idx = imageAttachments.findIndex((x) => x.id === file.id);
                    return (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => setLightboxIndex(idx >= 0 ? idx : 0)}
                        title={title || undefined}
                        className="p-0 border-none bg-transparent cursor-zoom-in rounded-lg overflow-hidden shrink-0 size-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#060606]"
                      >
                        <img
                          src={file.url}
                          alt=""
                          className="size-8 object-cover rounded-lg border border-[#E5E7EB]"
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
                      title={title || undefined}
                      className="shrink-0 size-8 rounded-lg overflow-hidden border border-[#E5E7EB] bg-[#F3F4F6] hover:border-[#D1D5DB] transition-colors flex items-center justify-center p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#060606]"
                    >
                      <span className="text-[7px] font-medium text-[#6B7280] text-center leading-tight line-clamp-2 break-all">
                        {file.name}
                      </span>
                    </a>
                  );
                })}
              </div>
              {lightboxIndex !== null && imageAttachments.length > 0 && (
                <ImageLightbox
                  images={imageAttachments}
                  index={lightboxIndex}
                  onClose={() => setLightboxIndex(null)}
                  onChange={setLightboxIndex}
                />
              )}
            </>
          ) : (
            <p className="text-sm text-[#6B7280]">
              {intl.formatMessage({ id: "requests.details.noAttachments" })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function OverviewRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-medium text-[#6B7280] shrink-0">{label}</span>
      <div className="flex-1 flex justify-end min-w-0">{children}</div>
    </div>
  );
}

function isImageAttachment(file: RequestDetailImage): boolean {
  const name = file.name.toLowerCase();
  const path = file.url.split("?")[0]?.toLowerCase() ?? "";
  return /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(name) || /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(path);
}

function formatAttachmentSize(size: string | number | undefined): string | null {
  if (size == null || size === "") return null;
  if (typeof size === "string") return size.trim() || null;
  if (typeof size === "number" && Number.isFinite(size) && size >= 0) {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }
  return null;
}
