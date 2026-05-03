import { useCallback, useState } from "react";
import { useIntl } from "react-intl";
import { HiPlus } from "react-icons/hi2";
import { TagBadge, Modal } from "@jadwalh-field/ui";
import { AddTagModal } from "./addTag/AddTag";
import { useAttachClientTag, useRemoveClientTag } from "@/services/tag-service";
import type { ClientDetail } from "../../types";
import { useHasPermission } from "@/hooks/usePermission";
import { StatusBadge } from "@jadwalh-field/ui";
import { IoCopyOutline } from "react-icons/io5";
import { MdWhatsapp } from "react-icons/md";
import { toast } from "react-toastify";

interface ClientInfoCardProps {
  client: ClientDetail;
  clientId: number;
}

const AVATAR_COLORS = [
  "#5B4CF5",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
];

function initials(name: string | undefined): string {
  const s = name ?? "";
  return s
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function avatarColor(name: string | undefined): string {
  const s = name ?? "";
  let hash = 0;
  for (let i = 0; i < s.length; i++)
    hash = s.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function ClientInfoCard({ client, clientId }: ClientInfoCardProps) {
  const intl = useIntl();
  const hasUpdateTags = useHasPermission("clients.updateTags");
  const hasClientUpdate = useHasPermission("clients.update");
  const canManageTags = hasUpdateTags || hasClientUpdate;
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [showAddTagModal, setShowAddTagModal] = useState(false);

  const attachTagMutation = useAttachClientTag();
  const removeTagMutation = useRemoveClientTag();
  const clearAttachTagError = useCallback(() => {
    attachTagMutation.reset();
  }, [attachTagMutation]);
  const abbr = initials(client.name);
  const bg = avatarColor(client.name);

  const handleDeleteConfirm = () => {
    if (pendingDeleteId == null) return;
    const tagId = Number(pendingDeleteId);
    if (Number.isNaN(tagId)) {
      setPendingDeleteId(null);
      return;
    }
    removeTagMutation.mutate(
      { clientId, tagId },
      {
        onSuccess: () => setPendingDeleteId(null),
      },
    );
  };

  const handleAddTagSave = (payload: { tagName: string; tagId?: number }) => {
    attachTagMutation.mutate(
      {
        clientId,
        tagName: payload.tagName,
        tagId: payload.tagId,
      },
      {
        onSuccess: () => setShowAddTagModal(false),
      },
    );
  };
  /** E.164-ish concat for display/links; `wa.me` requires digits only (no `+` or spaces). */
  const phoneNumber = `${client.phone_country_code ?? ""}${client.phone_national_number ?? ""}`;
  const whatsappDigits = phoneNumber.replace(/\D/g, "");
  return (
    <div className="w-full bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]">
      <div className="flex items-center gap-2  px-6 py-3 rounded-t-lg">
        <div
          className="cursor-pointer w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-white text-sm font-semibold select-none"
          style={{ backgroundColor: bg }}
        >
          {abbr || "—"}
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1">
            <h2 className="text-lg text-(--color-text-primary) font-semibold">
              {client.title_key !== 0 ? `${client.title_value}` : ""}{" "}
              {client.name}
            </h2>
            <StatusBadge
              status={client.status}
              label={client.statusLabel}
              showCircleOnly={true}
            />
          </div>
          <div className="flex items-start md:items-center md:gap-4 gap-1 md:flex-row flex-col">
            {client.phone_national_number && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-medium text-[#6B7280] leading-[18px] ![direction:ltr]">
                    {client.phone_national_number
                      ? `${client.phone_country_code} ${client.phone_national_number}`
                      : "-"}
                  </p>
                  <IoCopyOutline
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `${client.phone_country_code} ${client.phone_national_number ?? ""}`,
                      );
                      toast.success(
                        intl.formatMessage({
                          id: "client.details.copiedToClipboard",
                        }),
                      );
                    }}
                    className="w-[14px] h-[14px] text-[#6B7280] cursor-pointer"
                  />

                  <MdWhatsapp
                    onClick={() => {
                      if (!whatsappDigits) return;
                      window.open(`https://wa.me/${whatsappDigits}`, "_blank");
                    }}
                    className="h-[14px] w-[14px] cursor-pointer text-[#6B7280]"
                  />
                </div>
              </div>
            )}
            {client.phone_national_number && client.email && (
              <span className="h-[18px] w-[1px] border-l border-[#E5E7EB] hidden md:block"></span>
            )}
            {client.email && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-medium text-[#6B7280] leading-[18px] truncate ![direction:ltr]">
                    {client.email}
                  </p>
                  <IoCopyOutline
                    onClick={() => {
                      navigator.clipboard.writeText(client.email ?? "");
                      toast.success(
                        intl.formatMessage({
                          id: "client.details.copiedToClipboard",
                        }),
                      );
                    }}
                    className="w-[14px] h-[14px] text-[#6B7280] cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>
          <p className="text-sm text-[#111827] capitalize">{client.company}</p>
        </div>
      </div>
      <div className="px-6 pb-4 flex items-center gap-2 flex-wrap">
        {client.tags.map((tag) => (
          <TagBadge
            key={tag.id}
            label={tag.label}
            onRemove={
              canManageTags ? () => setPendingDeleteId(tag.id) : undefined
            }
          />
        ))}
        {canManageTags && (
          <button
            type="button"
            onClick={() => setShowAddTagModal(true)}
            className="inline-flex items-center gap-1 h-5 px-2 text-[10px] font-medium border border-dashed border-gray-300 text-gray-400 hover:border-gray-400 hover:text-gray-500 transition-colors cursor-pointer bg-transparent"
          >
            <HiPlus className="w-2.5 h-2.5" />
            {intl.formatMessage({ id: "client.details.addTag" })}
          </button>
        )}
      </div>

      {pendingDeleteId && (
        <Modal
          isOpen={!!pendingDeleteId}
          onClose={() => setPendingDeleteId(null)}
          maxWidth="400px"
          buttons={[
            {
              click: () => setPendingDeleteId(null),
              buttonModel: {
                content: intl.formatMessage({
                  id: "client.details.deleteTag.no",
                }),
                disabled: removeTagMutation.isPending,
              },
            },
            {
              click: handleDeleteConfirm,
              buttonModel: {
                isPrimary: true,
                content: intl.formatMessage({
                  id: "client.details.deleteTag.yes",
                }),
                disabled: removeTagMutation.isPending,
              },
            },
          ]}
          title={intl.formatMessage({
            id: "client.details.deleteTag.deleteTagNote",
          })}
        >
          <p className="text-sm text-(--color-text-label)">
            {intl.formatMessage({
              id: "client.details.deleteTag.confirm",
            })}
          </p>
        </Modal>
      )}

      <AddTagModal
        isOpen={showAddTagModal}
        onClose={() => setShowAddTagModal(false)}
        onSave={handleAddTagSave}
        isSubmitting={attachTagMutation.isPending}
        submitError={attachTagMutation.error}
        onClearSubmitError={clearAttachTagError}
      />
    </div>
  );
}
