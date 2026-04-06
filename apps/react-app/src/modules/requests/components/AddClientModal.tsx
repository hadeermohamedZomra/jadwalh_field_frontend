import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { FormProvider, useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Modal } from "@jadwalh-field/ui";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { useAddClient, useGetLeadSources } from "@/services/client-service";
import { useHasPermission } from "@/hooks/usePermission";
import type { LeadSourceApi } from "@/services/types";
import {
  getBackendErrorMessage,
  setFormErrorsFromBackend,
} from "@/utils/form-errors";
import {
  DEFAULT_COMMUNICATION_SETTINGS,
  type ClientFormData,
} from "@/modules/clients/types";
import {
  buildAddDto,
  getCustomLeadSources,
} from "@/modules/clients/components/clientForm/utils/form";
import { CreateLeadSourcePopup } from "@/modules/clients/components/clientForm/popups/CreateLeadSourcePopup";
import { EditCustomLeadSourcesModal } from "@/modules/clients/components/clientForm/popups/EditCustomLeadSourcesModal";
import { PrimaryContactSection } from "@/modules/clients/components/clientForm/sections/PrimaryContactSection";
import { CommunicationSection } from "@/modules/clients/components/clientForm/sections/CommunicationSection";
export type AddClientModalFormData = ClientFormData;

/** Stable fallback so `useQuery` `data ?? []` does not create a new `[]` every render. */
const EMPTY_LEAD_SOURCES: LeadSourceApi[] = [];

const DEFAULT_CLIENT_VALUES: ClientFormData = {
  title: 0,
  first_name: "",
  last_name: "",
  company_name: "",
  is_company: false,
  phone_country_code: getBrowserDialCode(),
  phone_national_number: "",
  email: "",
  lead_source_id: "",
  communication_settings: DEFAULT_COMMUNICATION_SETTINGS,
};

export interface AddClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (result: {
    clientId: number;
    clientName: string;
    propertyId?: number;
    propertyDisplayText?: string;
  }) => void;
}

export function AddClientModal({
  isOpen,
  onClose,
  onSuccess,
}: AddClientModalProps) {
  const { formatMessage } = useIntl();

  const hasStore = useHasPermission("clients.store");
  const hasLeadSourceIndex = useHasPermission("clients.lead_source.index");
  const hasLeadSourceStore = useHasPermission("clients.lead_source.store");
  const hasLeadSourceUpdate = useHasPermission("clients.lead_source.update");
  const hasLeadSourceDestroy = useHasPermission("clients.lead_source.destroy");
  const canManageCustomLeadSources =
    hasLeadSourceUpdate || hasLeadSourceDestroy;

  const queryClient = useQueryClient();
  const { data: leadSourcesData } = useGetLeadSources();
  const addClientMutation = useAddClient();

  const leadSources = useMemo(
    () =>
      Array.isArray(leadSourcesData) ? leadSourcesData : EMPTY_LEAD_SOURCES,
    [leadSourcesData],
  );

  const methods = useForm<AddClientModalFormData>({
    defaultValues: {
      ...DEFAULT_CLIENT_VALUES,
      phone_country_code: getBrowserDialCode(),
    },
  });

  const { handleSubmit, reset, setError, setValue, watch } = methods;
  const selectedLeadSourceId = watch("lead_source_id");
  const [isCreateLeadSourceOpen, setIsCreateLeadSourceOpen] = useState(false);
  const [isEditCustomLeadSourcesOpen, setIsEditCustomLeadSourcesOpen] =
    useState(false);

  const customLeadSources = useMemo(
    () => getCustomLeadSources(leadSources),
    [leadSources],
  );

  const handleApiFieldErrors = (error: unknown) => {
    const applied = setFormErrorsFromBackend<AddClientModalFormData>({
      error,
      setError,
      skipUnmappedFields: true,
      fieldMap: {
        title: "title",
        first_name: "first_name",
        last_name: "last_name",
        company_name: "company_name",
        email: "email",
        phone_country_code: "phone_country_code",
        phone_national_number: "phone_national_number",
        lead_source_id: "lead_source_id",
        is_company: "is_company",
      },
    });
    if (!applied) {
      const msg = getBackendErrorMessage(error);
      if (msg) toast.error(msg);
    }
    setTimeout(() => {
      document
        .querySelector(
          ".syncfusion-input-has-error, .syncfusion-select-has-error, .contact-preview-error, .address-preview-error",
        )
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  useEffect(() => {
    if (isOpen) {
      reset({
        ...DEFAULT_CLIENT_VALUES,
        phone_country_code: getBrowserDialCode(),
      });
    }
  }, [isOpen, reset]);

  const onSubmit = handleSubmit((data: AddClientModalFormData) => {
    const clientFormData: ClientFormData = {
      title: data.title,
      first_name: data.first_name,
      last_name: data.last_name,
      company_name: data.company_name,
      is_company: data.is_company,
      phone_country_code: data.phone_country_code,
      phone_national_number: data.phone_national_number,
      email: data.email,
      lead_source_id: data.lead_source_id,
      communication_settings: data.communication_settings,
    };
    const dto = buildAddDto(clientFormData, [], []);
    addClientMutation.mutate(
      { dto, successMessageId: "addClient.clientAddedSuccess" },
      {
        onSuccess: (response: any) => {
          const clientId =
            response?.data?.id ?? response?.id ?? Number(response?.id);
          const clientName =
            [data.first_name, data.last_name]
              .filter(Boolean)
              .join(" ")
              .trim() ||
            data.company_name ||
            formatMessage({ id: "addClient.title" });
          const addresses = response?.data?.addresses ?? response?.addresses;
          const firstAddress = Array.isArray(addresses)
            ? addresses[0]
            : undefined;
          const propertyId =
            firstAddress?.id != null ? Number(firstAddress.id) : undefined;
          const propertyDisplayText =
            firstAddress?.short_address ||
            (firstAddress?.city && firstAddress?.province
              ? `${firstAddress.city}, ${firstAddress.province}`
              : firstAddress?.title) ||
            undefined;
          onClose();
          onSuccess({
            clientId: Number(clientId),
            clientName,
            propertyId,
            propertyDisplayText,
          });
        },
        onError: handleApiFieldErrors,
      },
    );
  });

  if (!hasStore) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={formatMessage({ id: "addClient.modalTitle" })}
        maxWidth="640px"
        buttons={[
          {
            click: onClose,
            buttonModel: {
              content: formatMessage({ id: "settings.cancel" }),
            },
          },
          {
            click: () => onSubmit(),
            buttonModel: {
              isPrimary: true,
              content: formatMessage({ id: "save" }),
              disabled: addClientMutation.isPending,
            },
          },
        ]}
      >
        <FormProvider {...methods}>
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <PrimaryContactSection hideHeader />

            <CommunicationSection
              leadSources={leadSources}
              showLeadSource={!!hasLeadSourceIndex}
              hideHeader
              showCommunicationSettingsLink={false}
              onOpenCreateLeadSource={
                hasLeadSourceStore
                  ? () => setIsCreateLeadSourceOpen(true)
                  : undefined
              }
              onOpenEditCustomLeadSources={
                canManageCustomLeadSources
                  ? () => setIsEditCustomLeadSourcesOpen(true)
                  : undefined
              }
            />
          </form>
        </FormProvider>
      </Modal>

      <CreateLeadSourcePopup
        isOpen={isCreateLeadSourceOpen}
        onClose={() => setIsCreateLeadSourceOpen(false)}
        onCreated={(source) => {
          queryClient.setQueryData<LeadSourceApi[]>(
            ["client-lead-sources"],
            (prev) => {
              const list = Array.isArray(prev) ? prev : [];
              if (list.some((item) => item.id === source.id)) return list;
              return [...list, source];
            },
          );
          setValue("lead_source_id", String(source.id), { shouldDirty: true });
        }}
      />

      <EditCustomLeadSourcesModal
        isOpen={isEditCustomLeadSourcesOpen}
        onClose={() => setIsEditCustomLeadSourcesOpen(false)}
        customSources={customLeadSources}
        selectedLeadSourceId={selectedLeadSourceId}
        canUpdate={hasLeadSourceUpdate}
        canDestroy={hasLeadSourceDestroy}
        onDeletedSelectedSource={(id) => {
          if (selectedLeadSourceId === String(id)) {
            setValue("lead_source_id", "", { shouldDirty: true });
          }
        }}
      />
    </>
  );
}
