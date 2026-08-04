import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { Modal, SyncfusionCheckbox, SyncfusionInput } from "@jadwalh-field/ui";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import {
  useAddClient,
  useGetLeadSources,
  useValidateClient,
} from "@/services/client-service";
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
  syncfusionChangeHandler,
} from "@/modules/clients/components/clientForm/utils/form";
import { CustomFieldsRenderer } from "@/modules/customFields/form/CustomFieldsRenderer";
import {
  buildCustomFieldRenderDefinitions,
  buildInitialCustomFieldFormValues,
} from "@/modules/customFields/form/customFieldFormValues";
import { ClientValidationPopup } from "@/modules/clients/components/clientForm/popups/ClientValidationPopup";
import { CreateLeadSourcePopup } from "@/modules/clients/components/clientForm/popups/CreateLeadSourcePopup";
import { EditCustomLeadSourcesModal } from "@/modules/clients/components/clientForm/popups/EditCustomLeadSourcesModal";
import { PrimaryContactSection } from "@/modules/clients/components/clientForm/sections/PrimaryContactSection";
import { CommunicationSection } from "@/modules/clients/components/clientForm/sections/CommunicationSection";
import { useGetCustomFieldsByModule } from "@/services/custom-fields-services";
import { ErrorMessage } from "@hookform/error-message";
import { FieldErrorMessage } from "@jadwalh-field/ui";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";

export type AddClientModalFormData = ClientFormData;

/** Stable fallback so `useQuery` `data ?? []` does not create a new `[]` every render. */
const EMPTY_LEAD_SOURCES: LeadSourceApi[] = [];

const DEFAULT_CLIENT_VALUES: ClientFormData = {
  title: 0,
  first_name: "",
  last_name: "",
  company_name: "",
  is_company: false,
  language: 2,
  phone_country_code: getBrowserDialCode(),
  phone_national_number: "",
  email: "",
  lead_source_id: "",
  communication_settings: DEFAULT_COMMUNICATION_SETTINGS,
  is_billing: false,
  vat_account_number: "",
  custom_fields: {},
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
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";

  const hasStore = useHasPermission("clients.store");
  const hasCheckDuplicate = useHasPermission("clients.check-duplicate");
  const hasLeadSourceIndex = useHasPermission("clients.lead_source.index");
  const hasLeadSourceStore = useHasPermission("clients.lead_source.store");
  const hasLeadSourceUpdate = useHasPermission("clients.lead_source.update");
  const hasLeadSourceDestroy = useHasPermission("clients.lead_source.destroy");
  const canManageCustomLeadSources =
    hasLeadSourceUpdate || hasLeadSourceDestroy;

  const { data: leadSourcesData } = useGetLeadSources(
    isOpen && hasLeadSourceIndex,
  );
  
  const { data: clientCustomFieldsData } = useGetCustomFieldsByModule("client");
  const addClientMutation = useAddClient();
  const validateClientMutation = useValidateClient();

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
  const [duplicateClients, setDuplicateClients] = useState<any[]>([]);
  const [isClientValidationPopupOpen, setIsClientValidationPopupOpen] =
    useState(false);

  const customLeadSources = useMemo(
    () => getCustomLeadSources(leadSources),
    [leadSources],
  );
  const clientCustomFieldDefinitions = useMemo(
    () => buildCustomFieldRenderDefinitions(clientCustomFieldsData),
    [clientCustomFieldsData],
  );
  const initialClientCustomFields = useMemo(
    () =>
      buildInitialCustomFieldFormValues(
        clientCustomFieldDefinitions,
        undefined,
      ),
    [clientCustomFieldDefinitions],
  );

  const scrollToFirstError = () => {
    setTimeout(() => {
      document
        .querySelector(
          ".syncfusion-input-has-error, .syncfusion-select-has-error, .contact-preview-error, .address-preview-error",
        )
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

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
        vat_account_number: "vat_account_number",
      },
    });
    if (!applied) {
      const msg = getBackendErrorMessage(error);
      if (msg) toast.error(msg);
    }
    scrollToFirstError();
  };

  useEffect(() => {
    if (isOpen) {
      reset({
        ...DEFAULT_CLIENT_VALUES,
        phone_country_code: getBrowserDialCode(),
        custom_fields: initialClientCustomFields,
      });
      setIsClientValidationPopupOpen(false);
      setDuplicateClients([]);
    }
  }, [isOpen, reset, initialClientCustomFields]);

  const runAddClient = (data: AddClientModalFormData) => {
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
      custom_fields: data.custom_fields,
      language: data.language,
      is_billing: data.is_billing,
      vat_account_number: data.vat_account_number,
    };
    const dto = buildAddDto(clientFormData, [], [], {
      clientCustomFieldDefinitions,
    });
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
  };

  const submitClient = (
    data: AddClientModalFormData,
    saveAnyway: boolean = false,
  ) => {
    const comparedData = {
      first_name: data.first_name,
      last_name: data.last_name,
      title: data.title,
      phone_country_code: data.phone_country_code,
      phone_national_number: data.phone_national_number,
      company_name: data.company_name,
      email: data.email,
    };

    if (saveAnyway) {
      runAddClient(data);
      return;
    }

    if (hasCheckDuplicate) {
      validateClientMutation.mutate(comparedData as any, {
        onSuccess: (response: any) => {
          if (response.matches.length > 0) {
            setDuplicateClients(response.matches);
            setIsClientValidationPopupOpen(true);
            return;
          }
          runAddClient(data);
        },
        onError: (error: any) => {
          handleApiFieldErrors(error);
        },
      });
    } else {
      runAddClient(data);
    }
  };

  const onSubmit = handleSubmit(
    (data) => submitClient(data, false),
    scrollToFirstError,
  );

  if (!hasStore) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={formatMessage({ id: "addClient.modalTitle" })}
        maxWidth="548px"
        className="modal-scroll-layout "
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
              disabled:
                addClientMutation.isPending || validateClientMutation.isPending,
            },
          },
        ]}
      >
        <div className="modal-scroll-body p-6">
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
              <div className="flex flex-col gap-4">
                <h3 className="text-base font-semibold text-[#111827]">
                  {formatMessage({ id: "addClient.billingSection" })}
                </h3>
                <Controller
                  name="is_billing"
                  control={methods.control}
                  render={({ field }) => (
                    <SyncfusionCheckbox
                      checked={field.value}
                      change={(checked) => field.onChange(checked)}
                      label={formatMessage({ id: "addClient.billingContact" })}
                      enableRtl={isRTL}
                    />
                  )}
                />

                <Controller
                  name="vat_account_number"
                  control={methods.control}
                  rules={{
                    pattern: {
                      value: FORM_REGEX_VALIDATORS.alphanumericEnglishOnly,
                      message: formatMessage({
                        id: "addClient.validation.vatAccountEnglishOnly",
                      }),
                    },
                  }}
                  render={({ field }) => (
                    <SyncfusionInput
                      id="client-vat-account"
                      label={formatMessage({
                        id: "addClient.vatAccountNumber",
                      })}
                      placeholder={formatMessage({
                        id: "addClient.vatAccountNumberPlaceholder",
                      })}
                      value={field.value}
                      change={syncfusionChangeHandler(field.onChange)}
                      error={!!methods.formState.errors.vat_account_number}
                    />
                  )}
                />

                <ErrorMessage
                  errors={methods.formState.errors}
                  name="vat_account_number"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>

              {clientCustomFieldDefinitions.length > 0 && (
                <div className="flex flex-col gap-4">
                  <h3 className="text-base font-semibold text-[#111827]">
                    {formatMessage({
                      id: "jobs.form.customFields.sectionTitle",
                    })}
                  </h3>
                  <CustomFieldsRenderer
                    control={methods.control}
                    fields={clientCustomFieldDefinitions}
                  />
                </div>
              )}
            </form>
          </FormProvider>
        </div>
      </Modal>

      <CreateLeadSourcePopup
        isOpen={isCreateLeadSourceOpen}
        onClose={() => setIsCreateLeadSourceOpen(false)}
        onCreated={(source) => {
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

      <ClientValidationPopup
        isOpen={isClientValidationPopupOpen}
        onClose={() => setIsClientValidationPopupOpen(false)}
        clients={duplicateClients}
        onSaveAnyway={() => {
          handleSubmit(
            (data) => submitClient(data, true),
            scrollToFirstError,
          )();
          setIsClientValidationPopupOpen(false);
        }}
      />
    </>
  );
}
