import { useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { FormProvider, useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { useLayout } from "@/contexts/LayoutContext";
import { DeleteConfirmationModal, Modal } from "@jadwalh-field/ui";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { toast } from "react-toastify";
import {
  useAddClient,
  useEditClient,
  useGetClient,
  useGetLeadSources,
} from "@/services/client-service";
import type { ClientDetailApi, LeadSourceApi } from "@/services/types";
import { setFormErrorsFromBackend } from "@/utils/form-errors";
import {
  DEFAULT_COMMUNICATION_SETTINGS,
  type AddressFormData,
  type ClientContact,
  type ClientFormData,
  type ClientTitle,
  type ContactFormData,
  type PropertyAddress,
} from "../../types";
import { ClientFormHeader } from "./sections/ClientFormHeader";
import { PrimaryContactSection } from "./sections/PrimaryContactSection";
import { CommunicationSection } from "./sections/CommunicationSection";
import { AdditionalContactsSection } from "./sections/AdditionalContactsSection";
import { PropertyAddressesSection } from "./sections/PropertyAddressesSection";
import { CommunicationSettingsPopup } from "./popups/CommunicationSettingsPopup";
import { CreateLeadSourcePopup } from "./popups/CreateLeadSourcePopup";
import { buildAddDto, buildEditDto } from "./utils/form";
import { AddContactModal } from "../addContact/AddContact";
import { AddPropertyModal } from "../addProperty/AddProperty";
import "./clientForm.css";
import { ClientValidationPopup } from "./popups/ClientValidationPopup";

type DeleteTarget =
  | { type: "contact"; item: ClientContact }
  | { type: "address"; item: PropertyAddress }
  | null;

const DEFAULT_VALUES: ClientFormData = {
  title: "",
  first_name: "",
  last_name: "",
  company_name: "",
  is_company_account: false,
  phone_code: getBrowserDialCode(),
  phone_number: "",
  email: "",
  lead_source_id: "",
  communication_settings: DEFAULT_COMMUNICATION_SETTINGS,
};

function mapTitle(value?: string | null): ClientTitle {
  const normalized = (value ?? "").toLowerCase().replace(/\./g, "");
  if (
    normalized === "mr" ||
    normalized === "ms" ||
    normalized === "mrs" ||
    normalized === "miss" ||
    normalized === "dr"
  ) {
    return normalized;
  }
  return "";
}

function mapBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  return Number(value) === 1;
}

function toCommunicationSettings(value: any) {
  return {
    outstanding_quote_followups: mapBoolean(value?.outstanding_quote_followups),
    overdue_invoice_followups: mapBoolean(value?.overdue_invoice_followups),
    upcoming_visit_reminders: mapBoolean(value?.upcoming_visit_reminders),
    job_closure_followups: mapBoolean(value?.job_closure_followups),
  };
}

function mapClientResponseToForm(data: ClientDetailApi): ClientFormData {
  return {
    title: mapTitle(data.title),
    first_name: data.first_name ?? "",
    last_name: data.last_name ?? "",
    company_name: data.company_name ?? "",
    is_company_account: mapBoolean(data.is_company_account),
    phone_code: data.phone_country_code ?? getBrowserDialCode(),
    phone_number: data.phone_national_number ?? "",
    email: data.email ?? "",
    lead_source_id: data.lead_source_id ? String(data.lead_source_id) : "",
    communication_settings: toCommunicationSettings(
      data.communication_settings,
    ),
  };
}

function mapContactResponse(contact: any): ClientContact {
  return {
    _localId: crypto.randomUUID(),
    id: contact.id,
    title: mapTitle(contact.title),
    first_name: contact.first_name ?? "",
    last_name: contact.last_name ?? "",
    role: contact.role ?? "",
    phone_country_code: contact.phone_country_code ?? getBrowserDialCode(),
    phone_national_number: contact.phone_national_number ?? "",
    email: contact.email ?? "",
    communication_settings: toCommunicationSettings(
      contact.communication_settings,
    ),
  };
}

function mapAddressResponse(address: any): PropertyAddress {
  return {
    _localId: crypto.randomUUID(),
    id: address.id,
    title: address.title ?? "",
    short_address: address.short_address ?? "",
    street: address.street ?? "",
    city: address.city ?? "",
    province: address.province ?? "",
  };
}

function serializeContacts(contacts: ClientContact[]) {
  return JSON.stringify(
    contacts
      .map(({ _localId, ...rest }) => rest)
      .sort((a, b) => {
        const aKey = a.id ?? a.email;
        const bKey = b.id ?? b.email;
        return String(aKey).localeCompare(String(bKey));
      }),
  );
}

function serializeAddresses(addresses: PropertyAddress[]) {
  return JSON.stringify(
    addresses
      .map(({ _localId, ...rest }) => rest)
      .sort((a, b) => {
        const aKey = a.id ?? a.short_address;
        const bKey = b.id ?? b.short_address;
        return String(aKey).localeCompare(String(bKey));
      }),
  );
}

export function ClientForm() {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const navigate = useNavigate();
  const { clientId } = useParams<{ clientId: string }>();
  const { setHideSidebar } = useLayout();

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const parsedClientId = clientId ? Number(clientId) : null;
  const isEditMode = parsedClientId !== null && Number.isFinite(parsedClientId);

  const { data: clientData, isLoading: isClientLoading } = useGetClient(
    isEditMode ? parsedClientId : null,
  );
  const { data: leadSourcesResponse = [] } = useGetLeadSources();
  const [leadSources, setLeadSources] = useState<LeadSourceApi[]>([]);
  const [isAddContactModalOpen, setIsAddContactModalOpen] = useState(false);
  const [isAddAddressModalOpen, setIsAddAddressModalOpen] = useState(false);
  const [duplicateClients, setDuplicateClients] = useState<any[]>([
    {
      id: "1",
      name: "John Doe",
      email: "john.doe@example.com",
      phone: "1234567890",
    },
    {
      id: "2",
      name: "Jane Doe",
      email: "jane.doe@example.com",
      phone: "1234567890",
    },
  ]);

  const addClientMutation = useAddClient();
  const editClientMutation = useEditClient();
  const [isFormHydrated, setIsFormHydrated] = useState(!isEditMode);

  const [contacts, setContacts] = useState<ClientContact[]>([]);
  const [addresses, setAddresses] = useState<PropertyAddress[]>([]);
  const [isCreateLeadSourceOpen, setIsCreateLeadSourceOpen] = useState(false);
  const [isCommunicationSettingsOpen, setIsCommunicationSettingsOpen] =
    useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);

  const initialContactsRef = useRef<string>(serializeContacts([]));
  const initialAddressesRef = useRef<string>(serializeAddresses([]));
  const [isClientValidationPopupOpen, setIsClientValidationPopupOpen] =
    useState(false);

  useEffect(() => {
    setLeadSources(leadSourcesResponse);
  }, [leadSourcesResponse]);

  const methods = useForm<ClientFormData>({
    defaultValues: DEFAULT_VALUES,
  });

  const {
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { isDirty },
  } = methods;

  const communicationSettings = watch("communication_settings");

  useEffect(() => {
    if (!clientData || isFormHydrated) return;

    const mappedContacts = (clientData.contacts ?? []).map(mapContactResponse);
    const mappedAddresses = (clientData.addresses ?? []).map(
      mapAddressResponse,
    );

    reset(mapClientResponseToForm(clientData));
    setContacts(mappedContacts);
    setAddresses(mappedAddresses);
    initialContactsRef.current = serializeContacts(mappedContacts);
    initialAddressesRef.current = serializeAddresses(mappedAddresses);
    setIsFormHydrated(true);
  }, [clientData, isFormHydrated, reset]);

  const contactsDirty = useMemo(
    () => serializeContacts(contacts) !== initialContactsRef.current,
    [contacts],
  );
  const addressesDirty = useMemo(
    () => serializeAddresses(addresses) !== initialAddressesRef.current,
    [addresses],
  );

  const hasUnsavedChanges = isDirty || contactsDirty || addressesDirty;

  const scrollToFirstError = () => {
    setTimeout(() => {
      document
        .querySelector(
          ".syncfusion-input-has-error, .syncfusion-select-has-error",
        )
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const handleApiFieldErrors = (error: unknown) => {
    const applied = setFormErrorsFromBackend<ClientFormData>({
      error,
      setError,
      fieldMap: {
        title: "title",
        first_name: "first_name",
        last_name: "last_name",
        company_name: "company_name",
        email: "email",
        phone_country_code: "phone_code",
        phone_national_number: "phone_number",
        phone_number: "phone_number",
        lead_source_id: "lead_source_id",
      },
    });
    if (applied) scrollToFirstError();
  };

  const handleBack = () => {
    if (hasUnsavedChanges) {
      setIsDiscardModalOpen(true);
      return;
    }
    navigate("/clients");
  };

  const onSubmit = (data: ClientFormData) => {
    if (isEditMode && parsedClientId) {
      editClientMutation.mutate(
        { id: parsedClientId, dto: buildEditDto(data, contacts, addresses) },
        {
          onSuccess: (response) => {
            if (response.data.clients.length > 0) {
              setDuplicateClients(response.data.clients);
              setIsClientValidationPopupOpen(true);
            } else {
              navigate("/clients");
            }
          },
          onError: handleApiFieldErrors,
        },
      );
      return;
    }

    addClientMutation.mutate(buildAddDto(data, contacts, addresses), {
      onSuccess: () => navigate("/clients"),
      onError: handleApiFieldErrors,
    });
  };

  const onSubmitAndCreateAnother = (data: ClientFormData) => {
    addClientMutation.mutate(buildAddDto(data, contacts, addresses), {
      onSuccess: () => {
        reset(DEFAULT_VALUES);
        setContacts([]);
        setAddresses([]);
        initialContactsRef.current = serializeContacts([]);
        initialAddressesRef.current = serializeAddresses([]);
        toast.success(
          formatMessage({ id: "addClient.clientSavedAndReadyForNext" }),
        );
      },
      onError: handleApiFieldErrors,
    });
  };

  const isSaving = addClientMutation.isPending || editClientMutation.isPending;
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  if (isEditMode && isClientLoading) {
    return (
      <div
        className={`min-h-screen bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} flex items-center justify-center`}
      >
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#111827] border-t-transparent" />
      </div>
    );
  }

  return (
    <FormProvider {...methods}>
      <div
        className={`min-h-screen bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
      >
        <div className="w-full flex flex-col items-center">
          <ClientFormHeader
            isEditMode={isEditMode}
            isMobile={isMobile}
            isSaving={isSaving}
            onBack={handleBack}
            onSave={() => handleSubmit(onSubmit, scrollToFirstError)()}
            onSaveAndCreate={() =>
              handleSubmit(onSubmitAndCreateAnother, scrollToFirstError)()
            }
          />

          <div className="flex flex-col gap-5 pb-10">
            <div
              className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
            >
              <PrimaryContactSection />
            </div>

            <div
              className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
            >
              <CommunicationSection
                leadSources={leadSources}
                onOpenCommunicationSettings={() =>
                  setIsCommunicationSettingsOpen(true)
                }
                onOpenCreateLeadSource={() => setIsCreateLeadSourceOpen(true)}
              />
            </div>

            <div className={containerWidth}>
              <AdditionalContactsSection
                contacts={contacts}
                onAdd={() => {
                  setIsAddContactModalOpen(true);
                }}
                onEdit={() => {}}
                onDelete={(contact) =>
                  setDeleteTarget({ type: "contact", item: contact })
                }
              />
            </div>

            <div className={containerWidth}>
              <PropertyAddressesSection
                addresses={addresses}
                onAdd={() => {
                  setIsAddAddressModalOpen(true);
                }}
                onEdit={() => {}}
                onDelete={(address) =>
                  setDeleteTarget({ type: "address", item: address })
                }
              />
            </div>
          </div>
        </div>
      </div>

      <CommunicationSettingsPopup
        isOpen={isCommunicationSettingsOpen}
        value={communicationSettings ?? DEFAULT_COMMUNICATION_SETTINGS}
        onSave={(value) => {
          setValue("communication_settings", value, { shouldDirty: true });
          setIsCommunicationSettingsOpen(false);
        }}
        onClose={() => setIsCommunicationSettingsOpen(false)}
      />

      <CreateLeadSourcePopup
        isOpen={isCreateLeadSourceOpen}
        onClose={() => setIsCreateLeadSourceOpen(false)}
        onCreated={(source) => {
          setLeadSources((prev) => {
            if (prev.some((item) => item.id === source.id)) return prev;
            return [...prev, source];
          });
          setValue("lead_source_id", String(source.id), { shouldDirty: true });
        }}
      />

      <DeleteConfirmationModal
        isOpen={!!deleteTarget}
        title={formatMessage({
          id:
            deleteTarget?.type === "contact"
              ? "addClient.deleteContactTitle"
              : "addClient.deleteAddressTitle",
        })}
        message={formatMessage({
          id:
            deleteTarget?.type === "contact"
              ? "addClient.deleteContactMessage"
              : "addClient.deleteAddressMessage",
        })}
        cancelLabel={formatMessage({ id: "settings.cancel" })}
        confirmLabel={formatMessage({ id: "addClient.yes" })}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === "contact") {
            setContacts((prev) =>
              prev.filter(
                (item) => item._localId !== deleteTarget.item._localId,
              ),
            );
          } else {
            setAddresses((prev) =>
              prev.filter(
                (item) => item._localId !== deleteTarget.item._localId,
              ),
            );
          }
          setDeleteTarget(null);
        }}
      />

      <Modal
        isOpen={isDiscardModalOpen}
        onClose={() => setIsDiscardModalOpen(false)}
        title={formatMessage({ id: "addClient.discardChanges" })}
        maxWidth="400px"
        buttons={[
          {
            click: () => setIsDiscardModalOpen(false),
            buttonModel: {
              content: formatMessage({ id: "addClient.keepEditing" }),
            },
          },
          {
            click: () => {
              setIsDiscardModalOpen(false);
              navigate("/clients");
            },
            buttonModel: {
              isPrimary: true,
              content: formatMessage({ id: "addClient.discard" }),
              cssClass: "discard-button",
            },
          },
        ]}
      >
        <p className="text-sm text-[#374151]">
          {formatMessage({ id: "addClient.discardChangesDesc" })}
        </p>
      </Modal>

      <AddContactModal
        isOpen={isAddContactModalOpen}
        onClose={() => setIsAddContactModalOpen(false)}
        onSave={(data) => {
          const contact: ClientContact = {
            _localId: crypto.randomUUID(),
            title: mapTitle(data.title),
            first_name: data.first_name ?? "",
            last_name: data.last_name ?? "",
            role: data.role ?? "",
            phone_country_code: data.phone_country_code ?? getBrowserDialCode(),
            phone_national_number: data.phone_national_number ?? "",
            email: data.email ?? "",
            communication_settings: DEFAULT_COMMUNICATION_SETTINGS,
          };
          setContacts((prev) => [...prev, contact]);
          setIsAddContactModalOpen(false);
        }}
      />

      <AddPropertyModal
        isOpen={isAddAddressModalOpen}
        onClose={() => setIsAddAddressModalOpen(false)}
        onSave={(data) => {
          const address: PropertyAddress = {
            _localId: crypto.randomUUID(),
            title: data.title ?? "",
            short_address: data.short_address ?? "",
            street: data.street ?? "",
            city: data.city ?? "",
            province: data.province ?? "",
          };
          setAddresses((prev) => [...prev, address]);
          setIsAddAddressModalOpen(false);
        }}
        isSaveInFront={true}
      />
      <ClientValidationPopup
        isOpen={isClientValidationPopupOpen}
        onClose={() => setIsClientValidationPopupOpen(false)}
        clients={duplicateClients}
        onSaveAnyway={() => {
          handleSubmit(onSubmit, scrollToFirstError)();
          setIsClientValidationPopupOpen(false);
        }}
      />
    </FormProvider>
  );
}
