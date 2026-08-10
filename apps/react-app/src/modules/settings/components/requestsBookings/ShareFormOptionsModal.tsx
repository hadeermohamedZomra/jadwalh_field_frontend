import { useCallback, useMemo } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { Link } from "react-router-dom";
import { HiOutlineClipboardDocument } from "react-icons/hi2";
import {
  FaFacebookF,
  FaGoogle,
  FaInstagram,
  FaYelp,
} from "react-icons/fa";
import { Modal, SyncfusionButton } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import type { FormListItem } from "@/services/forms-service";

const HELP_CENTER_URL = "https://help.jadwalh.com";
const CLIENT_HUB_SETTINGS_PATH = "/settings/client-hub";

const LEAD_TRACKING_SOURCES = [
  { id: "facebook" as const, icon: FaFacebookF },
  { id: "google" as const, icon: FaGoogle },
  { id: "instagram" as const, icon: FaInstagram },
  { id: "yelp" as const, icon: FaYelp },
];

export interface ShareFormOptionsModalProps {
  isOpen: boolean;
  form: FormListItem | null;
  onClose: () => void;
}

function buildPublicFormUrl(uuid: string): string {
  if (typeof window === "undefined") return `/forms/${uuid}`;
  return `${window.location.origin}/forms/${encodeURIComponent(uuid)}`;
}

function buildEmbedCode(shareUrl: string, uuid: string): string {
  return `<div id="jadwalh-form-${uuid}"><iframe src="${shareUrl}" title="Jadwalh form" style="width:100%;min-height:720px;border:0;"></iframe></div>`;
}

function withLeadSource(shareUrl: string, source: string): string {
  const url = new URL(shareUrl);
  url.searchParams.set("lead_source", source);
  return url.toString();
}

export function ShareFormOptionsModal({
  isOpen,
  form,
  onClose,
}: ShareFormOptionsModalProps) {
  const intl = useIntl();
  const uuid = form?.uuid?.trim() || "";
  const shareUrl = useMemo(
    () => (uuid ? buildPublicFormUrl(uuid) : ""),
    [uuid],
  );
  const embedCode = useMemo(
    () => (uuid && shareUrl ? buildEmbedCode(shareUrl, uuid) : ""),
    [shareUrl, uuid],
  );

  const copyText = useCallback(
    async (text: string, successMessageId: string) => {
      if (!text) {
        toast.warn(
          intl.formatMessage({
            id: "settings.requestsBookings.share.unavailable",
          }),
        );
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        toast.success(intl.formatMessage({ id: successMessageId }));
      } catch {
        toast.error(
          intl.formatMessage({
            id: "settings.requestsBookings.share.copyFailed",
          }),
        );
      }
    },
    [intl],
  );

  const linkClassName =
    "font-medium text-[#4F46E5] no-underline hover:underline";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({
        id: "settings.requestsBookings.share.title",
      })}
      maxWidth="640px"
      closeButtonLabel={intl.formatMessage({
        id: "settings.requestsBookings.close",
      })}
    >
      <div className="flex flex-col gap-5 text-sm text-[#374151]">
        <div className="flex flex-col gap-2">
          <p className="m-0 leading-relaxed text-[#6B7280]">
            <FormattedMessage
              id="settings.requestsBookings.share.intro"
              values={{
                helpCenter: (chunks) => (
                  <a
                    href={HELP_CENTER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClassName}
                  >
                    {chunks}
                  </a>
                ),
              }}
            />
          </p>
          <p className="m-0 leading-relaxed text-[#6B7280]">
            <FormattedMessage
              id="settings.requestsBookings.share.clientHubIntro"
              values={{
                clientHub: (chunks) => (
                  <Link
                    to={CLIENT_HUB_SETTINGS_PATH}
                    onClick={onClose}
                    className={linkClassName}
                  >
                    {chunks}
                  </Link>
                ),
              }}
            />
          </p>

          <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              readOnly
              value={shareUrl}
              placeholder="—"
              className="min-w-0 flex-1 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-[13px] text-[#374151] outline-none focus:border-[#4F46E5]"
              style={{ height: "38px" }}
              aria-label={intl.formatMessage({
                id: "settings.requestsBookings.share.linkAria",
              })}
            />
            <SyncfusionButton
              variant="outline"
              disabled={!shareUrl}
              onClick={() =>
                void copyText(
                  shareUrl,
                  "settings.requestsBookings.share.linkCopied",
                )
              }
              className="shrink-0"
            >
              <span className="flex items-center gap-2 text-[#4F46E5]">
                <HiOutlineClipboardDocument className="h-4 w-4" aria-hidden />
                {intl.formatMessage({
                  id: "settings.requestsBookings.share.copyLink",
                })}
              </span>
            </SyncfusionButton>
          </div>
        </div>

        <div className="border-t border-[#E5E7EB] pt-5">
          <p className="m-0 mb-2 text-sm font-semibold text-[#111827]">
            {intl.formatMessage({
              id: "settings.requestsBookings.share.embedHeading",
            })}
          </p>
          <p className="m-0 mb-3 text-[13px] leading-relaxed text-[#6B7280]">
            {intl.formatMessage({
              id: "settings.requestsBookings.share.embedNote",
            })}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              readOnly
              value={embedCode}
              placeholder="—"
              className="min-w-0 flex-1 truncate rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 font-mono text-[12px] text-[#374151] outline-none focus:border-[#4F46E5]"
              style={{ height: "38px" }}
              aria-label={intl.formatMessage({
                id: "settings.requestsBookings.share.embedAria",
              })}
            />
            <SyncfusionButton
              variant="outline"
              disabled={!embedCode}
              onClick={() =>
                void copyText(
                  embedCode,
                  "settings.requestsBookings.share.codeCopied",
                )
              }
              className="shrink-0"
            >
              <span className="flex items-center gap-2 text-[#4F46E5]">
                <HiOutlineClipboardDocument className="h-4 w-4" aria-hidden />
                {intl.formatMessage({
                  id: "settings.requestsBookings.share.copyCode",
                })}
              </span>
            </SyncfusionButton>
          </div>
        </div>

        <div className="border-t border-[#E5E7EB] pt-5">
          <p className="m-0 mb-2 text-sm font-semibold text-[#111827]">
            {intl.formatMessage({
              id: "settings.requestsBookings.share.leadTrackingHeading",
            })}
          </p>
          <p className="m-0 mb-3 text-[13px] leading-relaxed text-[#6B7280]">
            {intl.formatMessage({
              id: "settings.requestsBookings.share.leadTrackingDesc",
            })}
          </p>
          <div className="flex flex-wrap gap-2">
            {LEAD_TRACKING_SOURCES.map(({ id, icon: Icon }) => (
              <SyncfusionButton
                key={id}
                variant="outline"
                disabled={!shareUrl}
                onClick={() =>
                  void copyText(
                    withLeadSource(shareUrl, id),
                    "settings.requestsBookings.share.linkCopied",
                  )
                }
              >
                <span className="flex items-center gap-2 text-[#4F46E5]">
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {intl.formatMessage({
                    id: `settings.requestsBookings.share.source.${id}`,
                  })}
                </span>
              </SyncfusionButton>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
