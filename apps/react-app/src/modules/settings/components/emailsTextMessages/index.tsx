import { useIntl } from "react-intl";
import { useState } from "react";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";
import type { EmailTemplateType } from "@/services/email-templates-service";
import { EditEmailTemplateModal } from "./EditEmailTemplateModal";

function EmailsTextMessagesCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white shadow-none">
      {children}
    </div>
  );
}

function EmailsTextMessagesCardHeader({ titleId }: { titleId: string }) {
  const { formatMessage } = useIntl();

  return (
    <h2 className="flex h-[52px] items-center rounded-t-lg border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3 text-lg font-medium leading-tight text-[#111827]">
      {formatMessage({ id: titleId })}
    </h2>
  );
}

function EmailTemplateRow({
  titleId,
  descriptionId,
  isLast = false,
  onEdit,
}: {
  titleId: string;
  descriptionId: string;
  isLast?: boolean;
  onEdit?: () => void;
}) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`flex items-start justify-between gap-4 p-4 ${isLast ? "" : "border-b border-[#E5E7EB]"}`}
    >
      <div className="min-w-0 flex-1 text-start">
        <h3 className="text-sm font-medium text-[#111827]">
          {formatMessage({ id: titleId })}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[#374151]">
          {formatMessage({ id: descriptionId })}
        </p>
      </div>
      <div className="shrink-0 pt-0.5">
        <SyncfusionButton type="button" variant="outline" onClick={onEdit}>
          {formatMessage({ id: "settings.emailsTextMessages.edit" })}
        </SyncfusionButton>
      </div>
    </div>
  );
}

export default function EmailsTextMessagesTab() {
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const [openTemplateType, setOpenTemplateType] =
    useState<EmailTemplateType | null>(null);

  return (
    <>
      <div
        className={`emails-text-messages-root flex flex-col gap-5 ${isMobile ? "w-full" : "w-[630px] max-w-[630px]"}`}
      >
        <EmailsTextMessagesCard>
          <EmailsTextMessagesCardHeader titleId="settings.emailsTextMessages.quotes" />
          <EmailTemplateRow
            titleId="settings.emailsTextMessages.newQuote"
            descriptionId="settings.emailsTextMessages.newQuoteDescription"
            onEdit={() => setOpenTemplateType("new-quote")}
          />
          <EmailTemplateRow
            titleId="settings.emailsTextMessages.quoteApproval"
            descriptionId="settings.emailsTextMessages.quoteApprovalDescription"
            isLast
            onEdit={() => setOpenTemplateType("quote-approval")}
          />
        </EmailsTextMessagesCard>

        <EmailsTextMessagesCard>
          <EmailsTextMessagesCardHeader titleId="settings.emailsTextMessages.invoices" />
          <EmailTemplateRow
            titleId="settings.emailsTextMessages.newInvoice"
            descriptionId="settings.emailsTextMessages.newInvoiceDescription"
            isLast
            onEdit={() => setOpenTemplateType("new-invoice")}
          />
        </EmailsTextMessagesCard>
      </div>

      <EditEmailTemplateModal
        isOpen={openTemplateType != null}
        onClose={() => setOpenTemplateType(null)}
        type={openTemplateType ?? "new-invoice"}
      />
    </>
  );
}
