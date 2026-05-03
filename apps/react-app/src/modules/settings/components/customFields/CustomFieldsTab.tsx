import { useCallback, useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { ModuleCustomFieldsCard } from "./ModuleCustomFieldsCard";
import { NewCustomFieldModal } from "./NewCustomFieldModal";
import {
  emptyCustomFieldsByArchive,
  groupCustomFieldsByModuleAndArchive,
} from "./partitionCustomFieldsByArchive";
import { ownerEntityTypeMatchesModule } from "./parseCustomFieldsResponse";
import type {
  CustomField,
  CustomFieldEditPayload,
  CustomFieldModuleId,
  CustomFieldsByArchive,
} from "./types";
import {
  useGetCustomField,
  useGetCustomFields,
  useCreateCustomField,
  useDeleteCustomField,
  useUpdateCustomField,
  useChangeCustomFieldStatus,
  useReorderCustomFields,
} from "@/services/custom-fields-services";

const MODULE_ORDER: CustomFieldModuleId[] = [
  "client",
  "address",
  // "quote",
  "job",
  // "invoice",
  // "team",
];

function initialByModule(): Record<CustomFieldModuleId, CustomFieldsByArchive> {
  return {
    client: emptyCustomFieldsByArchive(),
    address: emptyCustomFieldsByArchive(),
    quote: emptyCustomFieldsByArchive(),
    job: emptyCustomFieldsByArchive(),
    invoice: emptyCustomFieldsByArchive(),
    team: emptyCustomFieldsByArchive(),
  };
}

export default function CustomFieldsTab() {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidthClass = isMobile ? "w-full" : "w-[630px] max-w-[630px]";

  const [byModule, setByModule] = useState<
    Record<CustomFieldModuleId, CustomFieldsByArchive>
  >(() => initialByModule());
  const [modal, setModal] = useState<{
    moduleId: CustomFieldModuleId;
    editingFieldId: string | null;
  } | null>(null);
  const { data: allCustomFields } = useGetCustomFields();
  const {
    data: editingField,
    isLoading: isEditFieldLoading,
    isError: isEditFieldError,
  } = useGetCustomField(modal?.editingFieldId ?? "", {
    enabled: Boolean(modal?.editingFieldId),
    moduleId: modal?.moduleId,
  });
  const createMutation = useCreateCustomField();
  const deleteMutation = useDeleteCustomField();
  const updateMutation = useUpdateCustomField();
  const changeStatusMutation = useChangeCustomFieldStatus();
  const reorderMutation = useReorderCustomFields();

  useEffect(() => {
    if (!allCustomFields) return;
    setByModule(groupCustomFieldsByModuleAndArchive(allCustomFields));
  }, [allCustomFields]);

  const openCreateModal = useCallback((moduleId: CustomFieldModuleId) => {
    setModal({ moduleId, editingFieldId: null });
  }, []);

  const openEditModal = useCallback(
    (moduleId: CustomFieldModuleId, fieldId: string) => {
      setModal({ moduleId, editingFieldId: fieldId });
    },
    [],
  );

  const closeModal = useCallback(() => setModal(null), []);

  /** Close edit if loaded field’s true owner does not match the module that opened the modal. */
  useEffect(() => {
    if (!modal?.editingFieldId || isEditFieldLoading || isEditFieldError) return;
    if (!editingField?.id) return;
    if (String(editingField.id) !== String(modal.editingFieldId)) return;
    if (
      !ownerEntityTypeMatchesModule(
        editingField.owner_entity_type,
        modal.moduleId,
      )
    ) {
      closeModal();
    }
  }, [
    modal?.editingFieldId,
    modal?.moduleId,
    editingField,
    isEditFieldLoading,
    isEditFieldError,
    closeModal,
  ]);

  const handleCreate = useCallback(
    (field: CustomField) => {
      const active: CustomField = { ...field };
      return createMutation.mutateAsync(active);
    },
    [createMutation],
  );

  const handleRemove = useCallback(
    (fieldId: string) => {
      deleteMutation.mutate(fieldId);
    },
    [deleteMutation],
  );

  const handleReorder = useCallback(
    (moduleId: CustomFieldModuleId, orderedFieldIds: string[]) => {
      const custom_fields: number[] = [];
      for (const id of orderedFieldIds) {
        const n = Number(id);
        if (!Number.isFinite(n)) return;
        custom_fields.push(n);
      }
      setByModule((prev) => {
        const m = prev[moduleId];
        const byId = new Map(m.unarchived.map((f) => [f.id!, f]));
        const next = orderedFieldIds
          .map((id) => byId.get(id))
          .filter((f): f is CustomField => f != null);
        if (next.length !== orderedFieldIds.length) return prev;
        return { ...prev, [moduleId]: { ...m, unarchived: next } };
      });
      reorderMutation.mutate({
        entity_type: moduleId,
        custom_fields,
      });
    },
    [reorderMutation],
  );

  const handleUpdate = useCallback(
    (fieldId: string, body: CustomFieldEditPayload) => {
      return updateMutation.mutateAsync({ id: fieldId, body });
    },
    [updateMutation],
  );

  const handleArchive = useCallback(
    (fieldId: string) => {
      changeStatusMutation.mutate({ id: fieldId, status: 2 });
    },
    [changeStatusMutation],
  );

  const handleUnarchive = useCallback(
    (fieldId: string) => {
      changeStatusMutation.mutate({ id: fieldId, status: 1 });
    },
    [changeStatusMutation],
  );

  const moduleDescription = useCallback(
    (id: CustomFieldModuleId) =>
      formatMessage(
        { id: "settings.customFields.emptyDescription" },
        {
          module: formatMessage({
            id: `settings.customFields.moduleLabel.${id}`,
          }),
        },
      ),
    [formatMessage],
  );

  const cardConfigs = useMemo(
    () =>
      MODULE_ORDER.map((id) => {
        return {
          id,
          title: formatMessage({
            id: `settings.customFields.moduleTitle.${id}`,
          }),
          descriptionLine: moduleDescription(id),
        };
      }),
    [formatMessage, moduleDescription],
  );

  return (
    <>
      <div
        className={`${containerWidthClass} flex min-h-0 min-w-0 flex-col gap-6`}
      >
        <div className="flex flex-col gap-4">
          {cardConfigs.map((cfg) => {
            const bucket = byModule[cfg.id] ?? emptyCustomFieldsByArchive();

            return (
              <ModuleCustomFieldsCard
                key={cfg.id}
                title={cfg.title}
                moduleType={cfg.id}
                descriptionLine={cfg.descriptionLine}
                unarchivedFields={bucket.unarchived}
                archivedFields={bucket.archived.filter((f) =>
                  ownerEntityTypeMatchesModule(f.owner_entity_type, cfg.id),
                )}
                onAddField={() => openCreateModal(cfg.id)}
                onArchiveField={(fieldId) => handleArchive(fieldId)}
                onUnarchiveField={(fieldId) => handleUnarchive(fieldId)}
                onRemoveField={(fieldId) => handleRemove(fieldId)}
                onFieldsReorder={(orderedIds) =>
                  handleReorder(cfg.id, orderedIds)
                }
                reorderDisabled={
                  reorderMutation.isPending &&
                  reorderMutation.variables?.entity_type === cfg.id
                }
                onUpdateField={(fieldId) => openEditModal(cfg.id, fieldId)}
              />
            );
          })}
        </div>
      </div>

      {modal && (
        <NewCustomFieldModal
          isOpen
          onClose={closeModal}
          moduleId={modal.moduleId}
          editingFieldId={modal.editingFieldId}
          isEditDataLoading={
            Boolean(modal.editingFieldId) && isEditFieldLoading
          }
          isEditDataError={Boolean(modal.editingFieldId) && isEditFieldError}
          isSaving={
            createMutation.isPending ||
            updateMutation.isPending ||
            reorderMutation.isPending
          }
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          customField={
            modal.editingFieldId && editingField ? editingField : undefined
          }
        />
      )}
    </>
  );
}
