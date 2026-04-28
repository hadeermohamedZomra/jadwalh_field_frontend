import { useIntl } from "react-intl";
import { SidePanel } from "@jadwalh-field/ui";
import type { PropertyDetail } from "../types";

interface LocationPanelProps {
  property: PropertyDetail;
}

export function LocationPanel({ property }: LocationPanelProps) {
  const intl = useIntl();

  const address = [property.street_1, property.city, property.province]
    .filter(Boolean)
    .join(", ");

  return (
    <SidePanel title={intl.formatMessage({ id: "property.details.location" })}>
      {address ? (
        <div className="text-sm text-[#374151]">{address}</div>
      ) : (
        <div className="text-sm text-[#374151]">{intl.formatMessage({ id: "property.details.noLocation" })}</div>
      )}
    </SidePanel>
  );
}
