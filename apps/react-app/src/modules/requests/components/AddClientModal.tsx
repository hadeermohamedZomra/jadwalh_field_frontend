import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { Modal, SyncfusionInput, FieldErrorMessage } from "@jadwalh-field/ui";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import {
  useAddClient,
  useGetLeadSources,
} from "@/services/client-service";
import { useHasPermission } from "@/hooks/usePermission";
import type { LeadSourceApi } from "@/services/types";
import {
  DEFAULT_COMMUNICATION_SETTINGS,
  type ClientFormData,
  type PropertyAddress,
} from "@/modules/clients/types";
import { buildAddDto } from "@/modules/clients/components/clientForm/utils/form";
import { PrimaryContactSection } from "@/modules/clients/components/clientForm/sections/PrimaryContactSection";
import { CommunicationSection } from "@/modules/clients/components/clientForm/sections/CommunicationSection";
export interface AddClientModalFormData extends ClientFormData {
  address_title: string;
  address_short_address: string;
  address_street: string;
  address_city: string;
  address_province: string;
}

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
  const [leadSources, setLeadSources] = useState<LeadSourceApi[]>([]);

  const hasStore = useHasPermission("clients.store");
  const hasLeadSourceIndex = useHasPermission("clients.lead_source.index");

  const { data: leadSourcesResponse = [] } = useGetLeadSources();
  const addClientMutation = useAddClient();

  useEffect(() => {
    setLeadSources(Array.isArray(leadSourcesResponse) ? leadSourcesResponse : []);
  }, [leadSourcesResponse]);

  const methods = useForm<AddClientModalFormData>({
    defaultValues: {
      ...DEFAULT_CLIENT_VALUES,
      phone_country_code: getBrowserDialCode(),
      address_title: "",
      address_short_address: "",
      address_street: "",
      address_city: "",
      address_province: "",
    },
  });

  const {
    handleSubmit,
    reset,
    formState: { errors },
  } = methods;

  useEffect(() => {
    if (isOpen) {
      reset({
        ...DEFAULT_CLIENT_VALUES,
        phone_country_code: getBrowserDialCode(),
        address_title: "",
        address_short_address: "",
        address_street: "",
        address_city: "",
        address_province: "",
      });
    }
  }, [isOpen, reset]);

  const onSubmit = handleSubmit((data: AddClientModalFormData) => {
    if (!hasStore) return;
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
    const singleAddress: PropertyAddress = {
      title: data.address_title || "",
      short_address: data.address_short_address || "",
      street: data.address_street || "",
      city: data.address_city || "",
      province: data.address_province || "",
    };
    const dto = buildAddDto(clientFormData, [], [singleAddress]);
    addClientMutation.mutate(
      { dto, successMessageId: "addClient.clientAddedSuccess" },
      {
        onSuccess: (response: any) => {
          const clientId =
            response?.data?.id ?? response?.id ?? Number(response?.id);
          const clientName = [data.first_name, data.last_name]
            .filter(Boolean)
            .join(" ")
            .trim() || data.company_name || formatMessage({ id: "addClient.title" });
          const addresses = response?.data?.addresses ?? response?.addresses;
          const firstAddress = Array.isArray(addresses) ? addresses[0] : undefined;
          const propertyId = firstAddress?.id != null ? Number(firstAddress.id) : undefined;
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
            />

            <div className="flex flex-col gap-5">
              <h2 className="text-lg font-medium text-[#111827]">
                {formatMessage({ id: "addClient.propertyAddresses" })}
              </h2>
              <div className="flex flex-col gap-5">
                <Controller
                  name="address_title"
                  control={methods.control}
                  rules={{
                    required: formatMessage({
                      id: "validation.propertyTitleRequired",
                    }),
                    maxLength: {
                      value: 100,
                      message: formatMessage({ id: "validation.maxLength100" }),
                    },
                  }}
                  render={({ field }) => (
                    <div className="flex flex-col gap-1">
                      <SyncfusionInput
                        label={formatMessage({
                          id: "clients.addProperty.titleLabel",
                        })}
                        placeholder={formatMessage({
                          id: "clients.addProperty.titlePlaceholder",
                        })}
                        value={field.value}
                        change={(e: { value?: string }) =>
                          field.onChange((e as { value?: string })?.value ?? "")
                        }
                        error={!!errors.address_title}
                        maxLength={100}
                      />
                      <ErrorMessage
                        errors={errors}
                        name="address_title"
                        render={({ message }) => (
                          <FieldErrorMessage message={message} className="mt-1" />
                        )}
                      />
                    </div>
                  )}
                />
                <Controller
                  name="address_short_address"
                  control={methods.control}
                  rules={{
                    maxLength: {
                      value: 100,
                      message: formatMessage({ id: "validation.maxLength100" }),
                    },
                  }}
                  render={({ field }) => (
                    <div className="flex flex-col gap-1">
                      <SyncfusionInput
                        label={formatMessage({
                          id: "clients.addProperty.shortAddress",
                        })}
                        placeholder={formatMessage({
                          id: "clients.addProperty.shortAddressPlaceholder",
                        })}
                        value={field.value}
                        change={(e: { value?: string }) =>
                          field.onChange((e as { value?: string })?.value ?? "")
                        }
                        error={!!errors.address_short_address}
                        maxLength={100}
                      />
                      <ErrorMessage
                        errors={errors}
                        name="address_short_address"
                        render={({ message }) => (
                          <FieldErrorMessage message={message} className="mt-1" />
                        )}
                      />
                    </div>
                  )}
                />
                <Controller
                  name="address_street"
                  control={methods.control}
                  rules={{
                    required: formatMessage({ id: "validation.streetRequired" }),
                    maxLength: {
                      value: 500,
                      message: formatMessage({ id: "validation.maxLength500" }),
                    },
                  }}
                  render={({ field }) => (
                    <div className="flex flex-col gap-1">
                      <SyncfusionInput
                        label={formatMessage({
                          id: "clients.addProperty.street1",
                        })}
                        placeholder={formatMessage({
                          id: "clients.addProperty.street1Placeholder",
                        })}
                        value={field.value}
                        change={(e: { value?: string }) =>
                          field.onChange((e as { value?: string })?.value ?? "")
                        }
                        error={!!errors.address_street}
                        maxLength={500}
                      />
                      <ErrorMessage
                        errors={errors}
                        name="address_street"
                        render={({ message }) => (
                          <FieldErrorMessage message={message} className="mt-1" />
                        )}
                      />
                    </div>
                  )}
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  <Controller
                    name="address_city"
                    control={methods.control}
                    rules={{
                      required: formatMessage({ id: "validation.cityRequired" }),
                      maxLength: {
                        value: 100,
                        message: formatMessage({ id: "validation.maxLength100" }),
                      },
                    }}
                    render={({ field }) => (
                      <div className="flex flex-col gap-1">
                        <SyncfusionInput
                          label={formatMessage({
                            id: "clients.addProperty.city",
                          })}
                          placeholder={formatMessage({
                            id: "clients.addProperty.cityPlaceholder",
                          })}
                          value={field.value}
                          change={(e: { value?: string }) =>
                            field.onChange(
                              (e as { value?: string })?.value ?? "",
                            )
                          }
                          error={!!errors.address_city}
                          maxLength={100}
                        />
                        <ErrorMessage
                          errors={errors}
                          name="address_city"
                          render={({ message }) => (
                            <FieldErrorMessage
                              message={message}
                              className="mt-1"
                            />
                          )}
                        />
                      </div>
                    )}
                  />
                  <Controller
                    name="address_province"
                    control={methods.control}
                    rules={{
                      required: formatMessage({
                        id: "validation.provinceRequired",
                      }),
                      maxLength: {
                        value: 100,
                        message: formatMessage({ id: "validation.maxLength100" }),
                      },
                    }}
                    render={({ field }) => (
                      <div className="flex flex-col gap-1">
                        <SyncfusionInput
                          label={formatMessage({
                            id: "clients.addProperty.province",
                          })}
                          placeholder={formatMessage({
                            id: "clients.addProperty.provincePlaceholder",
                          })}
                          value={field.value}
                          change={(e: { value?: string }) =>
                            field.onChange(
                              (e as { value?: string })?.value ?? "",
                            )
                          }
                          error={!!errors.address_province}
                          maxLength={100}
                        />
                        <ErrorMessage
                          errors={errors}
                          name="address_province"
                          render={({ message }) => (
                            <FieldErrorMessage
                              message={message}
                              className="mt-1"
                            />
                          )}
                        />
                      </div>
                    )}
                  />
                </div>
              </div>
            </div>
          </form>
        </FormProvider>
      </Modal>
    </>
  );
}
