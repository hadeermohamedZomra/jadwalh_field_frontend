import { useCallback, useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { toast } from "react-toastify";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { ModuleCustomFieldsCard } from "./ModuleCustomFieldsCard";
import { NewCustomFieldModal } from "./NewCustomFieldModal";
import {
  emptyCustomFieldsByArchive,
  groupCustomFieldsByModuleAndArchive,
} from "./partitionCustomFieldsByArchive";
import type {
  CustomField,
  CustomFieldModuleId,
  CustomFieldsByArchive,
} from "./types";
import {
  useGetCustomField,
  useGetCustomFields,
  useCreateCustomField,
  useDeleteCustomField,
  useUpdateCustomField,
  useArchiveCustomField,
  useUnarchiveCustomField,
} from "@/services/custom-fields-services";

const MODULE_ORDER: CustomFieldModuleId[] = [
  "client",
  "property",
  "quote",
  "job",
  "invoice",
  "team",
];

function initialByModule(): Record<CustomFieldModuleId, CustomFieldsByArchive> {
  return {
    client: emptyCustomFieldsByArchive(),
    property: emptyCustomFieldsByArchive(),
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
  });
  const createMutation = useCreateCustomField();
  const deleteMutation = useDeleteCustomField();
  const updateMutation = useUpdateCustomField();
  const archiveMutation = useArchiveCustomField();
  const unarchiveMutation = useUnarchiveCustomField();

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

  const handleCreate = useCallback(
    (field: CustomField) => {
      const active: CustomField = { ...field};
      const mod = active.owner_entity_type as CustomFieldModuleId;
      createMutation.mutate(active, {
        onSuccess: () => {
          setByModule((prev) => {
            const bucket = prev[mod];
            return {
              ...prev,
              [mod]: {
                ...bucket,
                unarchived: [...bucket.unarchived, active],
              },
            };
          });
        },
        onError: (error) => {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          if (status === 422 || status === 409) {
            const msg = getBackendErrorMessage(error);
            if (msg) toast.error(msg);
          }
        },
      });
    },
    [createMutation],
  );

  const handleRemove = useCallback(
    (moduleId: CustomFieldModuleId, fieldId: string) => {
      deleteMutation.mutate(fieldId, {
        onSuccess: () => {
          setByModule((prev) => {
            const m = prev[moduleId];
            return {
              ...prev,
              [moduleId]: {
                unarchived: m.unarchived.filter((f) => f.id !== fieldId),
                archived: m.archived.filter((f) => f.id !== fieldId),
              },
            };
          });
        },
      });
    },
    [deleteMutation],
  );

  const handleReorder = useCallback(
    (moduleId: CustomFieldModuleId, fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      setByModule((prev) => {
        const m = prev[moduleId];
        const list = [...m.unarchived];
        const [removed] = list.splice(fromIndex, 1);
        list.splice(toIndex, 0, removed);
        return { ...prev, [moduleId]: { ...m, unarchived: list } };
      });
    },
    [],
  );

  const handleUpdate = useCallback(
    (fieldId: string, field: CustomField) => {
      const payload: CustomField = { ...field, id: fieldId };
      updateMutation.mutate(payload, {
        onSuccess: () => {
          setByModule((prev) => {
            const moduleId = field.owner_entity_type as CustomFieldModuleId;
            const m = prev[moduleId];
            const merge = (list: CustomField[]) =>
              list.map((f) => (f.id === fieldId ? { ...f, ...payload } : f));
            return {
              ...prev,
              [moduleId]: {
                unarchived: merge(m.unarchived),
                archived: merge(m.archived),
              },
            };
          });
        },
        onError: (error: unknown) => {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          if (status === 422 || status === 409) {
            const msg = getBackendErrorMessage(error);
            if (msg) toast.error(msg);
          }
        },
      });
    },
    [updateMutation],
  );

  const handleArchive = useCallback(
    (moduleId: CustomFieldModuleId, fieldId: string) => {
      archiveMutation.mutate(fieldId, {
        onSuccess: () => {
          setByModule((prev) => {
            const m = prev[moduleId];
            const fromUnarchived = m.unarchived.find((f) => f.id === fieldId);
            if (!fromUnarchived) return prev;
            return {
              ...prev,
              [moduleId]: {
                unarchived: m.unarchived.filter((f) => f.id !== fieldId),
                archived: [
                  ...m.archived,
                  { ...fromUnarchived, archived: true },
                ],
              },
            };
          });
        },
      });
    },
    [archiveMutation],
  );

  const handleUnarchive = useCallback(
    (moduleId: CustomFieldModuleId, fieldId: string) => {
      unarchiveMutation.mutate(fieldId, {
        onSuccess: () => {
          setByModule((prev) => {
            const m = prev[moduleId];
            return {
              ...prev,
              [moduleId]: {
                ...m,
                unarchived: m.unarchived.filter((f) => f.id !== fieldId),
              },
            };
          });
        },
        onError: (error) => {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          if (status === 422 || status === 409) {
            const msg = getBackendErrorMessage(error);
            if (msg) toast.error(msg);
          }
        },
      });
    },
    [unarchiveMutation],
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
          {cardConfigs.map((cfg) => (
            <ModuleCustomFieldsCard
              key={cfg.id}
              title={cfg.title}
              descriptionLine={cfg.descriptionLine}
              unarchivedFields={byModule[cfg.id].unarchived}
              archivedFields={byModule[cfg.id].archived}
              onAddField={() => openCreateModal(cfg.id)}
              onArchiveField={(fieldId) => handleArchive(cfg.id, fieldId)}
              onUnarchiveField={(fieldId) => handleUnarchive(cfg.id, fieldId)}
              onRemoveField={(fieldId) => handleRemove(cfg.id, fieldId)}
              onFieldsReorder={(from, to) => handleReorder(cfg.id, from, to)}
              onUpdateField={(fieldId) => openEditModal(cfg.id, fieldId)}
            />
          ))}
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
