import { useCallback, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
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
      })),
    [formatMessage, moduleDescription],
  );

  return (
    <>
      <div
        className={`${containerWidthClass} flex min-h-0 min-w-0 flex-col gap-6`}
      >
        <div className="flex flex-col gap-4">
          {cardConfigs.map((cfg) => (
            <ModuleCustomFieldsCard
              key={cfg.id}
              title={cfg.title}
              descriptionLine={cfg.descriptionLine}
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
