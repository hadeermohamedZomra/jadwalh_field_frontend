import { useCallback, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
  HiOutlineDocumentText,
  HiOutlineHome,
  HiOutlineUser,
  HiOutlineUserGroup,
  HiOutlineWrenchScrewdriver,
} from "react-icons/hi2";
import { PiInvoice } from "react-icons/pi";
import { ModuleCustomFieldsCard } from "./ModuleCustomFieldsCard";
import { NewCustomFieldModal } from "./NewCustomFieldModal";
import type { CustomField, CustomFieldModuleId } from "./types";

const MODULE_ORDER: CustomFieldModuleId[] = [
  "client",
  "property",
  "quote",
  "job",
  "invoice",
  "team",
];

function initialByModule(): Record<CustomFieldModuleId, CustomField[]> {
  return {
    client: [],
    property: [],
    quote: [],
    job: [],
    invoice: [],
    team: [],
  };
}

function moduleIcon(id: CustomFieldModuleId) {
  const className = "h-7 w-7";
  switch (id) {
    case "client":
      return <HiOutlineUser className={className} strokeWidth={1.5} />;
    case "property":
      return <HiOutlineHome className={className} strokeWidth={1.5} />;
    case "quote":
      return <HiOutlineDocumentText className={className} strokeWidth={1.5} />;
    case "job":
      return <HiOutlineWrenchScrewdriver className={className} strokeWidth={1.5} />;
    case "invoice":
      return <PiInvoice className={className} strokeWidth={4} />;
    case "team":
      return <HiOutlineUserGroup className={className} strokeWidth={1.5} />;
    default:
      return <HiOutlineDocumentText className={className} strokeWidth={1.5} />;
  }
}

export default function CustomFieldsTab() {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidthClass = isMobile ? "w-full" : "w-[630px] max-w-[630px]";

  const [byModule, setByModule] = useState<Record<CustomFieldModuleId, CustomField[]>>(
    () => initialByModule(),
  );
  const [modalModule, setModalModule] = useState<CustomFieldModuleId | null>(null);

  const openModal = useCallback((moduleId: CustomFieldModuleId) => {
    setModalModule(moduleId);
  }, []);

  const closeModal = useCallback(() => setModalModule(null), []);

  const handleCreate = useCallback((field: CustomField) => {
    setByModule((prev) => ({
      ...prev,
      [field.moduleId]: [...prev[field.moduleId], field],
    }));
  }, []);

  const handleRemove = useCallback((moduleId: CustomFieldModuleId, fieldId: string) => {
    setByModule((prev) => ({
      ...prev,
      [moduleId]: prev[moduleId].filter((f) => f.id !== fieldId),
    }));
  }, []);

  const moduleDescription = useCallback(
    (id: CustomFieldModuleId) =>
      formatMessage(
        { id: "settings.customFields.emptyDescription" },
        {
          module: formatMessage({ id: `settings.customFields.moduleLabel.${id}` }),
        },
      ),
    [formatMessage],
  );

  const cardConfigs = useMemo(
    () =>
      MODULE_ORDER.map((id) => ({
        id,
        title: formatMessage({ id: `settings.customFields.moduleTitle.${id}` }),
        descriptionLine: moduleDescription(id),
        icon: moduleIcon(id),
      })),
    [formatMessage, moduleDescription],
  );

  return (
    <>
      <div
        className={`${containerWidthClass} min-h-[400px] overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] flex flex-col gap-4 p-4`}
      >
        <div className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
          <div className="border-b-[0.5px] border-[#3C3C434A] bg-white px-4 py-3">
            <h2 className="text-lg font-medium text-foreground">
              {formatMessage({ id: "settings.customFields.pageTitle" })}
            </h2>
          </div>
          <div className="bg-[#F9FAFB] px-4 py-3">
            <p className="text-sm leading-relaxed text-[#000000]">
              {formatMessage({ id: "settings.customFields.pageDescription" })}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {cardConfigs.map((cfg) => (
            <ModuleCustomFieldsCard
              key={cfg.id}
              title={cfg.title}
              descriptionLine={cfg.descriptionLine}
              icon={cfg.icon}
              fields={byModule[cfg.id]}
              onAddField={() => openModal(cfg.id)}
              onRemoveField={(fieldId) => handleRemove(cfg.id, fieldId)}
            />
          ))}
        </div>
      </div>

      {modalModule && (
        <NewCustomFieldModal
          isOpen
          onClose={closeModal}
          moduleId={modalModule}
          onCreate={handleCreate}
        />
      )}
    </>
  );
}
