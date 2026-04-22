import { useIntl } from "react-intl";
import type { ClientDetail } from "../../types";
import { SidePanel } from "@jadwalh-field/ui";

interface ClientPanelProps {
  client: ClientDetail;
}

export function ClientPanel({ client }: ClientPanelProps) {
  const intl = useIntl();

  return (
    <SidePanel
      title={intl.formatMessage({ id: "client.details.clientInfo" })}
      showPlusIcon={false}
    >
      <div className="flex  justify-between">
        <p className="text-xs text-(--color-text-secondary) min-w-[80px] w-[80px]">
          {intl.formatMessage({ id: "client.details.email" })}
        </p>
        <p className="text-xs text-(--color-text-secondary) truncate ![direction:ltr]">{client.email? client.email : '-'}</p>
      </div>
      <div className="flex  justify-between">
        <p className="text-xs text-(--color-text-secondary) min-w-[80px] w-[80px]">
          {intl.formatMessage({ id: "client.details.phone" })}
        </p>
        <p className="text-xs text-(--color-text-secondary) ![direction:ltr]">
            {client.phone_national_number ? `${client.phone_country_code} ${client.phone_national_number}` : '-'}
        </p>
      </div>
    </SidePanel>
  );
}
