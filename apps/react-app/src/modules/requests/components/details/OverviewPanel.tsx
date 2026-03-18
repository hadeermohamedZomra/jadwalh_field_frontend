import { useIntl } from "react-intl";
import { StatusBadge } from "@jadwalh-field/ui";
import type { RequestDetail } from "../../types";

interface OverviewPanelProps {
  request: RequestDetail;
}

export function OverviewPanel({ request }: OverviewPanelProps) {
  const intl = useIntl();

  console.log(request, "requesttttttttttttttttttttt");

  return (
    <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29 min-h-[48px]">
        <h3 className="text-foreground text-sm">
          {intl.formatMessage({ id: "requests.details.overview" })}
        </h3>
      </div>

      {/* Info rows */}
      <div className="px-4 pt-3 pb-2 flex flex-col gap-2">
        <OverviewRow label={intl.formatMessage({ id: "requests.details.status" })}>
          <StatusBadge status={request.status} label={request.statusLabel} />
        </OverviewRow>

        <OverviewRow label={intl.formatMessage({ id: "requests.details.requestId" })}>
          <span className="text-sm text-foreground">{request.requestNumber}</span>
        </OverviewRow>

        <OverviewRow label={intl.formatMessage({ id: "requests.details.date" })}>
          <span className="text-sm text-foreground">{request.date}</span>
        </OverviewRow>

        <OverviewRow label={intl.formatMessage({ id: "requests.details.salesPerson" })}>
          <span className="text-sm text-foreground">
            {request.salesPerson || "-"}
          </span>
        </OverviewRow>

      </div>

      <div className="border-t-[0.5px] border-[#3C3C434A]/29 mx-4" />

      {/* Description */}
      <div className="px-4 pt-3 pb-3">
        <p className="text-xs font-medium text-[#6B7280] mb-2">
          {intl.formatMessage({ id: "requests.details.description" })}
        </p>
        <p className="text-sm text-foreground leading-relaxed">{request.description}</p>
      </div>

      {/* Images section */}
      {(request.images && request.images.length > 0) && (
        <>
          <div className="border-t-[0.5px] border-[#3C3C434A]/29 mx-4" />
          <div className="px-4 pt-3 pb-4">
            <p className="text-xs font-medium text-[#6B7280] mb-2">
              {intl.formatMessage({ id: "requests.details.images" })}
            </p>
            <div className="flex flex-wrap gap-2">
              {request.images.map((img) => (
                <img
                  key={img.id}
                  src={img.url}
                  alt={img.name}
                  className="w-14 h-14 rounded-lg object-cover border border-[#E5E7EB]"
                />
              ))}
            </div>
          </div>
        </>
      )}

      {(!request.images || request.images.length === 0) && (
        <>
          <div className="border-t-[0.5px] border-[#3C3C434A]/29 mx-4" />
          <div className="px-4 pt-3 pb-4">
            <p className="text-xs font-medium text-[#6B7280] mb-2">
              {intl.formatMessage({ id: "requests.details.images" })}
            </p>
            <div className="w-14 h-14 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB]" />
          </div>
        </>
      )}
    </div>
  );
}

function OverviewRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-[#6B7280] shrink-0">{label}</span>
      <div className="flex-1 flex justify-end">{children}</div>
    </div>
  );
}
