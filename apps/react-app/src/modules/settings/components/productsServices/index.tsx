import { useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { AddProductServiceModal } from "./AddProductServiceModal";
import type { ProductServiceSettingsPayload } from "./types";

export default function ProductsServicesTab() {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSave = (data: ProductServiceSettingsPayload) => {
    // TODO: integrate with API when ready
    console.log("Product/Service saved:", data);
  };

  return (
    <div className={`${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg ring-[0.5px] ring-[#3C3C434A]`}>
      {/* Header — matches CompanyDetailsTab header */}
      <div className="flex items-center justify-between px-4 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <h2 className="text-lg font-medium text-[#111827] py-[12px]">
          {formatMessage({ id: "settings.sidebar.productsServices" })}
        </h2>
        <SyncfusionButton
          variant="primary"
          onClick={() => setIsModalOpen(true)}
        >
          {formatMessage({ id: "settings.addNew" })}
        </SyncfusionButton>
      </div>

      {/* Content */}
      <div className="p-4">
        <p className="text-sm text-[#6B7280]">
          {/* Empty state — will be replaced with a list once API is integrated */}
        </p>
      </div>

      {isModalOpen && (
        <AddProductServiceModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
