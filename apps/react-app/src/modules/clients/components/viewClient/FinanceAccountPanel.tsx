import { useIntl } from "react-intl";
import { SidePanel } from "@jadwalh-field/ui";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";
import { useGetProfileData } from "@/services/client-service";

interface FinanceAccountPanelProps {
  balance: number | null | undefined;
}

export function FinanceAccountPanel({ balance }: FinanceAccountPanelProps) {
  const intl = useIntl();
  const profileData = useGetProfileData();
  const displayAmount =
    balance != null
      ? formatAmountWithProfileCurrency(balance, intl, profileData.currency)
      : formatAmountWithProfileCurrency(0, intl, profileData.currency);

  return (
    <SidePanel
      title={intl.formatMessage({ id: "client.details.financeAccount" })}
    >
      <p className="text-sm text-[#374151]">
        {intl.formatMessage(
          { id: "client.details.financeAccount.balance" },
          { amount: displayAmount },
        )}
      </p>
    </SidePanel>
  );
}
