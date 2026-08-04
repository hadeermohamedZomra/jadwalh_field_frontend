import { useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import {
  Controller,
  FormProvider,
  useForm,
  type FieldErrors,
} from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { useLayout } from "@/contexts/LayoutContext";
import {
  boundedScrollRootClassName,
  scheduleScrollToFormError,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import {
  DeleteConfirmationModal,
  FieldErrorMessage,
  Modal,
  SyncfusionCheckbox,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { ErrorMessage } from "@hookform/error-message";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { Navigate } from "react-router-dom";
import {
  useAddClient,
  useEditClient,
  useGetClient,
  useGetLeadSources,
  useValidateClient,
} from "@/services/client-service";
import { useGetProfileData } from "@/services/client-service";
import { useHasPermission } from "@/hooks/usePermission";
import type { ClientDetailApi, LeadSourceApi } from "@/services/types";
import {
  setFormErrorsFromBackend,
  extractContactErrorsFromBackend,
  extractAddressErrorsFromBackend,
} from "@/utils/form-errors";
import {
  DEFAULT_COMMUNICATION_SETTINGS,
  type ClientContact,
  type ClientFormData,
  type ClientTitle,
  type PropertyAddress,
} from "../../types";
import { ClientFormSkeleton } from "./ClientFormSkeleton";
import { ClientFormHeader } from "./sections/ClientFormHeader";
import { PrimaryContactSection } from "./sections/PrimaryContactSection";
import { CommunicationSection } from "./sections/CommunicationSection";
import { AdditionalContactsSection } from "./sections/AdditionalContactsSection";
import { PropertyAddressesSection } from "./sections/PropertyAddressesSection";
import { ClientFormSectionHeader } from "./sections/ClientFormSectionHeader";
import { CommunicationSettingsPopup } from "./popups/CommunicationSettingsPopup";
import { CreateLeadSourcePopup } from "./popups/CreateLeadSourcePopup";
import { EditCustomLeadSourcesModal } from "./popups/EditCustomLeadSourcesModal";
import {
  buildAddDto,
  buildEditDto,
  getCustomLeadSources,
  syncfusionChangeHandler,
  enforceSingleBillingContact,
  enforceSingleBillingAddress,
  normalizeContactsBilling,
  normalizeAddressesBilling,
} from "./utils/form";
import { AddContactModal } from "../addContact/AddContact";
import { AddPropertyModal } from "../addProperty/AddProperty";
import { CustomFieldsRenderer } from "@/modules/customFields/form/CustomFieldsRenderer";
import {
  applyCustomFieldFormValues,
  buildCustomFieldRenderDefinitions,
  buildInitialCustomFieldFormValues,
  type CustomFieldRenderDefinition,
} from "@/modules/customFields/form/customFieldFormValues";
import { useGetCustomFieldsByModule } from "@/services/custom-fields-services";
import "./clientForm.css";
import { ClientValidationPopup } from "./popups/ClientValidationPopup";
import {
  DEFAULT_CLIENT_LANGUAGE_KEY,
  resolveClientLanguageKey,
} from "../../utils/clientLanguage";

type DeleteTarget =
  | { type: "contact"; item: ClientContact }
  | { type: "address"; item: PropertyAddress }
  | null;

/** Stable fallback so `useQuery` `data ?? []` does not create a new `[]` each render. */
const EMPTY_LEAD_SOURCES: LeadSourceApi[] = [];

const DEFAULT_VALUES: ClientFormData = {
  title: 0,
  first_name: "",
  last_name: "",
  company_name: "",
  is_company: false,
  language: DEFAULT_CLIENT_LANGUAGE_KEY,
  phone_country_code: getBrowserDialCode(),
  phone_national_number: "",
  email: "",
  lead_source_id: "",
  communication_settings: DEFAULT_COMMUNICATION_SETTINGS,
  is_billing: false,
  vat_account_number: "",
  custom_fields: {},
};

function mapTitle(value?: string | number | null): ClientTitle {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function mapBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  return Number(value) === 1;
}

/** Normalize phone country code to +XX format so it matches PhoneInput dropdown options. */
function normalizePhoneCountryCode(value: string | null | undefined): string {
  const s = value != null ? String(value).trim() : "";
  if (!s) return getBrowserDialCode();
  return s.startsWith("+") ? s : `+${s}`;
}

function toCommunicationSettings(value: any) {
  return {
    outstanding_quote_follow_ups: mapBoolean(
      value?.outstanding_quote_follow_ups ?? value?.outstanding_quote_followups,
    ),
    overdue_invoice_follow_ups: mapBoolean(
      value?.overdue_invoice_follow_ups ?? value?.overdue_invoice_followups,
    ),
    upcoming_assessment_or_visit_reminders: mapBoolean(
      value?.upcoming_assessment_or_visit_reminders ??
        value?.upcoming_visit_reminders,
    ),
    job_closure_follow_ups: mapBoolean(
      value?.job_closure_follow_ups ?? value?.job_closure_followups,
    ),
  };
}

function mapClientResponseToForm(data: ClientDetailApi): ClientFormData {
  const isCompany =
    typeof (data as any).is_company !== "undefined"
      ? mapBoolean((data as any).is_company)
      : mapBoolean((data as any).is_company_account);
  return {
    title: mapTitle(data.title_key ?? data.title),
    first_name: data.first_name ?? "",
    last_name: data.last_name ?? "",
    company_name: data.company_name ?? "",
    is_company: isCompany,
    language: resolveClientLanguageKey(data),
    phone_country_code: normalizePhoneCountryCode(data.phone_country_code),
    phone_national_number: data.phone_national_number ?? "",
    email: data.email ?? "",
    lead_source_id:
      data.lead_source_id != null ? String(data.lead_source_id) : "",
    communication_settings: toCommunicationSettings(
      data.communication_settings ?? data,
    ),
    is_billing: mapBoolean(data.is_billing),
    vat_account_number: data.vat_account_number ?? "",
    custom_fields: {},
  };
}

function pickFiniteEntityId(value: unknown): number | null {
  if (value == null) return null;
  const n = typeof value === "string" ? parseInt(value, 10) : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : null;
}

function readBillingAddressId(data: ClientDetailApi): number | null {
  return pickFiniteEntityId(data.billing_address_id);
}

function readBillingContactId(data: ClientDetailApi): number | null {
  return pickFiniteEntityId(data.billing_contact_id);
}

function resolveContactIsBilling(
  contact: { id?: number; is_billing?: unknown },
  billingContactId: number | null,
): boolean {
  if (billingContactId != null && contact.id === billingContactId) {
    return true;
  }
  return mapBoolean(contact.is_billing);
}

function resolveAddressIsBilling(
  address: { id?: number; is_billing?: unknown },
  billingAddressId: number | null,
): boolean {
  if (billingAddressId != null && address.id === billingAddressId) {
    return true;
  }
  return mapBoolean(address.is_billing);
}

function mapContactResponse(
  contact: any,
  billingContactId: number | null = null,
): ClientContact {
  const comm = contact.communication_settings
    ? toCommunicationSettings(contact.communication_settings)
    : {
        outstanding_quote_follow_ups: mapBoolean(
          contact.outstanding_quote_follow_ups ??
            contact.outstanding_quote_followups,
        ),
        overdue_invoice_follow_ups: mapBoolean(
          contact.overdue_invoice_follow_ups ??
            contact.overdue_invoice_followups,
        ),
        upcoming_assessment_or_visit_reminders: mapBoolean(
          contact.upcoming_assessment_or_visit_reminders ??
            contact.upcoming_visit_reminders,
        ),
        job_closure_follow_ups: mapBoolean(
          contact.job_closure_follow_ups ?? contact.job_closure_followups,
        ),
      };
  return {
    _localId: crypto.randomUUID(),
    id: contact.id,
    title: mapTitle(contact.title_key ?? contact.title),
    first_name: contact.first_name ?? "",
    last_name: contact.last_name ?? "",
    role: contact.role ?? "",
    language: resolveClientLanguageKey(contact),
    phone_country_code: normalizePhoneCountryCode(contact.phone_country_code),
    phone_national_number: contact.phone_national_number ?? "",
    email: contact.email ?? "",
    is_billing: resolveContactIsBilling(contact, billingContactId),
    job_closure_follow_ups: comm.job_closure_follow_ups,
    upcoming_assessment_or_visit_reminders:
      comm.upcoming_assessment_or_visit_reminders,
    outstanding_quote_follow_ups: comm.outstanding_quote_follow_ups,
    overdue_invoice_follow_ups: comm.overdue_invoice_follow_ups,
  };
}

function mapAddressResponse(
  address: any,
  addressCustomFieldDefinitions: CustomFieldRenderDefinition[],
  billingAddressId: number | null = null,
): PropertyAddress {
  const hasCustomFields = address?.custom_fields !== undefined;
  return {
    _localId: crypto.randomUUID(),
    id: address.id,
    title: address.title ?? "",
    short_address: address.short_address ?? "",
    street: address.street ?? address.street_1 ?? "",
    city: address.city ?? "",
    province: address.province ?? "",
    is_billing: resolveAddressIsBilling(address, billingAddressId),
    ...(hasCustomFields
      ? {
          custom_fields: buildInitialCustomFieldFormValues(
            addressCustomFieldDefinitions,
            address.custom_fields,
          ),
        }
      : {}),
  };
}

function serializeContacts(contacts: ClientContact[]) {
  return JSON.stringify(
    contacts
      .map(({ ...rest }) => rest)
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
      .map(({ ...rest }) => rest)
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

  const { data: profileData, isPending: isProfilePending } =
    useGetProfileData();
  const hasCheckDuplicate = useHasPermission("clients.check-duplicate");
  const hasContactsStore = useHasPermission("clients.contacts.store");
  const hasContactsUpdate = useHasPermission("clients.contacts.update");
  const hasContactsDestroy = useHasPermission("clients.contacts.destroy");
  const hasAddressesStore = useHasPermission("clients.addresses.store");
  const hasAddressesUpdate = useHasPermission("clients.addresses.update");
  const hasAddressesDestroy = useHasPermission("clients.addresses.destroy");
  const hasLeadSourceIndex = useHasPermission("clients.lead_source.index");
  const hasLeadSourceStore = useHasPermission("clients.lead_source.store");
  const hasLeadSourceUpdate = useHasPermission("clients.lead_source.update");
  const hasLeadSourceDestroy = useHasPermission("clients.lead_source.destroy");
  const canManageCustomLeadSources =
    hasLeadSourceUpdate || hasLeadSourceDestroy;

  const { data: clientData, isLoading: isClientLoading } = useGetClient(
    isEditMode ? parsedClientId : null,
  );
  const {
    data: clientCustomFieldsData,
    isPending: isClientCustomFieldsPending,
  } = useGetCustomFieldsByModule("client");
  const {
    data: addressCustomFieldsData,
    isPending: isAddressCustomFieldsPending,
  } = useGetCustomFieldsByModule("address");
  const { data: leadSourcesData } = useGetLeadSources(hasLeadSourceIndex);
  const leadSources = useMemo(
    () =>
      Array.isArray(leadSourcesData) ? leadSourcesData : EMPTY_LEAD_SOURCES,
    [leadSourcesData],
  );
  const [isAddContactModalOpen, setIsAddContactModalOpen] = useState(false);
  const [isAddAddressModalOpen, setIsAddAddressModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<ClientContact | null>(
    null,
  );
  const [editingAddress, setEditingAddress] = useState<PropertyAddress | null>(
    null,
  );
  const [duplicateClients, setDuplicateClients] = useState<any[]>([]);

  const addClientMutation = useAddClient();
  const editClientMutation = useEditClient();
  const validateClientMutation = useValidateClient();
  const [isFormHydrated, setIsFormHydrated] = useState(!isEditMode);

  const [contacts, setContacts] = useState<ClientContact[]>([]);
  const [addresses, setAddresses] = useState<PropertyAddress[]>([]);
  const [isCreateLeadSourceOpen, setIsCreateLeadSourceOpen] = useState(false);
  const [isEditCustomLeadSourcesOpen, setIsEditCustomLeadSourcesOpen] =
    useState(false);
  const [isCommunicationSettingsOpen, setIsCommunicationSettingsOpen] =
    useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);

  const initialContactsRef = useRef<string>(serializeContacts([]));
  const initialAddressesRef = useRef<string>(serializeAddresses([]));
  const [isClientValidationPopupOpen, setIsClientValidationPopupOpen] =
    useState(false);
  const [contactErrors, setContactErrors] = useState<
    Map<number, Record<string, string>>
  >(new Map());
  const [addressErrors, setAddressErrors] = useState<
    Map<number, Record<string, string>>
  >(new Map());

  const methods = useForm<ClientFormData>({
    defaultValues: {
      ...DEFAULT_VALUES,
      phone_country_code: getBrowserDialCode(), // Always use browser location when form mounts
    },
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
  const selectedLeadSourceId = watch("lead_source_id");

  const customLeadSources = useMemo(
    () => getCustomLeadSources(leadSources),
    [leadSources],
  );
  const clientCustomFieldDefinitions = useMemo(
    () => buildCustomFieldRenderDefinitions(clientCustomFieldsData),
    [clientCustomFieldsData],
  );
  const addressCustomFieldDefinitions = useMemo(
    () => buildCustomFieldRenderDefinitions(addressCustomFieldsData),
    [addressCustomFieldsData],
  );
  const initialClientCustomFields = useMemo(
    () =>
      buildInitialCustomFieldFormValues(
        clientCustomFieldDefinitions,
        isEditMode ? clientData?.custom_fields : undefined,
      ),
    [clientCustomFieldDefinitions, isEditMode, clientData?.custom_fields],
  );
  const clientCustomFieldsHydrationKey = useMemo(
    () =>
      JSON.stringify({
        fields: clientCustomFieldDefinitions.map((field) => field.id),
        values: initialClientCustomFields,
      }),
    [clientCustomFieldDefinitions, initialClientCustomFields],
  );

  useEffect(() => {
    if (!clientData || isFormHydrated) return;
    if (isClientCustomFieldsPending || isAddressCustomFieldsPending) return;

    const billingAddressId = readBillingAddressId(clientData);
    const billingContactId = readBillingContactId(clientData);

    const mappedContacts = normalizeContactsBilling(
      (clientData.contacts ?? []).map((contact) =>
        mapContactResponse(contact, billingContactId),
      ),
    );
    const mappedAddresses = normalizeAddressesBilling(
      (clientData.addresses ?? []).map((address) =>
        mapAddressResponse(
          address,
          addressCustomFieldDefinitions,
          billingAddressId,
        ),
      ),
    );

    const formValues = mapClientResponseToForm(clientData);
    if (mappedContacts.some((c) => c.is_billing)) {
      formValues.is_billing = false;
    }

    reset({
      ...formValues,
      custom_fields: initialClientCustomFields,
    });
    setContacts(mappedContacts);
    setAddresses(mappedAddresses);
    initialContactsRef.current = serializeContacts(mappedContacts);
    initialAddressesRef.current = serializeAddresses(mappedAddresses);
    setIsFormHydrated(true);
  }, [
    clientData,
    isFormHydrated,
    reset,
    isClientCustomFieldsPending,
    isAddressCustomFieldsPending,
    addressCustomFieldDefinitions,
    initialClientCustomFields,
  ]);

  useEffect(() => {
    if (isEditMode) return;
    applyCustomFieldFormValues(
      setValue,
      "custom_fields",
      clientCustomFieldDefinitions,
      initialClientCustomFields,
    );
  }, [
    isEditMode,
    setValue,
    clientCustomFieldsHydrationKey,
    clientCustomFieldDefinitions,
    initialClientCustomFields,
  ]);

  const contactsDirty = useMemo(
    () => serializeContacts(contacts) !== initialContactsRef.current,
    [contacts],
  );
  const addressesDirty = useMemo(
    () => serializeAddresses(addresses) !== initialAddressesRef.current,
    [addresses],
  );

  const hasUnsavedChanges = isDirty || contactsDirty || addressesDirty;

  const clientFormMainVisible = !(
    isEditMode &&
    (isClientLoading || !isFormHydrated)
  );
  const clientFormScrollRef = useBoundedScrollRootRef(clientFormMainVisible);
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: clientFormScrollRef,
  });

  /** Gate after all hooks: use profile.permissions from the query (not `?? []`), and avoid full reload wiping Redux mid-check. */
  if (
    isProfilePending ||
    !profileData ||
    !Array.isArray(profileData.permissions)
  ) {
    return <ClientFormSkeleton />;
  }
  const canAccessForm = isEditMode
    ? profileData.permissions.includes("clients.update")
    : profileData.permissions.includes("clients.store");
  if (!canAccessForm) {
    return <Navigate to="/clients" replace />;
  }

  const scrollToFirstError = (fieldErrors?: FieldErrors<ClientFormData>) => {
    scheduleScrollToFormError<ClientFormData>({
      fieldErrors,
      scrollContainer: clientFormScrollRef.current,
    });
  };

  const handleApiFieldErrors = (error: unknown) => {
    const contactErrs = extractContactErrorsFromBackend(error);
    const addressErrs = extractAddressErrorsFromBackend(error);
    setContactErrors(contactErrs);
    setAddressErrors(addressErrs);

    const applied = setFormErrorsFromBackend<ClientFormData>({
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
      },
    });
    if (applied || contactErrs.size > 0 || addressErrs.size > 0)
      scrollToFirstError();
  };

  const handleBack = () => {
    if (hasUnsavedChanges) {
      setIsDiscardModalOpen(true);
      return;
    }
    navigate("/clients");
  };

  const onSubmit = (data: ClientFormData, saveAnyway: boolean = false) => {
    const comparedData = {
      first_name: data.first_name,
      last_name: data.last_name,
      title: data.title,
      phone_country_code: data.phone_country_code,
      phone_national_number: data.phone_national_number,
      company_name: data.company_name,
      email: data.email,
    };

    const runAddOrEdit = () => {
      if (isEditMode && parsedClientId) {
        editClientMutation.mutate(
          {
            id: parsedClientId,
            dto: buildEditDto(data, contacts, addresses, {
              clientCustomFieldDefinitions: clientCustomFieldDefinitions,
              addressCustomFieldDefinitions,
            }),
          },
          {
            onSuccess: () => {
              setContactErrors(new Map());
              setAddressErrors(new Map());
              navigate(`/clients/${parsedClientId}`);
            },
            onError: handleApiFieldErrors,
          },
        );
      } else {
        addClientMutation.mutate(
          buildAddDto(data, contacts, addresses, {
            clientCustomFieldDefinitions: clientCustomFieldDefinitions,
            addressCustomFieldDefinitions,
          }),
          {
            onSuccess: (response: any) => {
              setContactErrors(new Map());
              setAddressErrors(new Map());
              navigate(`/clients/${response.data.id}`);
            },
            onError: handleApiFieldErrors,
          },
        );
      }
    };

    if (saveAnyway) {
      runAddOrEdit();
      return;
    }

    if (hasCheckDuplicate && !isEditMode) {
      validateClientMutation.mutate(comparedData as any, {
        onSuccess: (response: any) => {
          if (response.matches.length > 0) {
            setDuplicateClients(response.matches);
            setIsClientValidationPopupOpen(true);
            return;
          }
          runAddOrEdit();
        },
        onError: (error: any) => {
          handleApiFieldErrors(error);
        },
      });
    } else {
      runAddOrEdit();
    }
  };

  const onSubmitAndCreateAnother = (
    data: ClientFormData,
    saveAnyway: boolean = false,
  ) => {
    const comparedData = {
      first_name: data.first_name,
      last_name: data.last_name,
      title: data.title,
      email: data.email,
      phone_country_code: data.phone_country_code,
      phone_national_number: data.phone_national_number,
      company_name: data.company_name,
    };

    const runAdd = () => {
      addClientMutation.mutate(
        {
          dto: buildAddDto(data, contacts, addresses, {
            clientCustomFieldDefinitions: clientCustomFieldDefinitions,
            addressCustomFieldDefinitions,
          }),
          successMessageId: "addClient.clientAddedSuccess",
        },
        {
          onSuccess: () => {
            setContactErrors(new Map());
            setAddressErrors(new Map());
            reset({
              ...DEFAULT_VALUES,
              phone_country_code: getBrowserDialCode(),
              lead_source_id: "",
              custom_fields: initialClientCustomFields,
            });
            setContacts([]);
            setAddresses([]);
            initialContactsRef.current = serializeContacts([]);
            initialAddressesRef.current = serializeAddresses([]);
          },
          onError: handleApiFieldErrors,
        },
      );
    };

    if (saveAnyway) {
      runAdd();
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
          runAdd();
        },
        onError: (error: any) => {
          handleApiFieldErrors(error);
        },
      });
    } else {
      runAdd();
    }
  };

  const isSaving =
    validateClientMutation.isPending ||
    addClientMutation.isPending ||
    editClientMutation.isPending;
  const containerWidth = isMobile
    ? "w-full"
    : "w-[960px] max-w-[960px] min-w-[960px] shrink-0 grow-0";

  if (isEditMode && (isClientLoading || !isFormHydrated)) {
    return <ClientFormSkeleton />;
  }

  return (
    <FormProvider {...methods}>
      <form
        id="client-form"
        className="flex h-full min-h-0 min-w-0 w-full shrink-0 flex-1 flex-col mb-5"
        onSubmit={handleSubmit(
          (data) => onSubmit(data, false),
          (errors) => scrollToFirstError(errors),
        )}
        autoComplete="off"
      >
        <div
          className={`flex min-h-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
        >
          <div
            ref={clientFormScrollRef}
            tabIndex={-1}
            className={boundedScrollRootClassName}
          >
            <ClientFormHeader
              isEditMode={isEditMode}
              isMobile={isMobile}
              isSaving={isSaving}
              onBack={handleBack}
              onSave={() =>
                handleSubmit(
                  (data) => onSubmit(data, false),
                  (errors) => scrollToFirstError(errors),
                )()
              }
              onSaveAndCreate={() =>
                handleSubmit(
                  (data) => onSubmitAndCreateAnother(data, false),
                  (errors) => scrollToFirstError(errors),
                )()
              }
            />
            <div className="flex w-full max-w-full flex-col items-center gap-5 pb-8">
              <div
                className={`${containerWidth} h-fit max-w-full shrink-0 rounded-lg border-[0.5px] border-[#E5E7EB] bg-white`}
              >
                <PrimaryContactSection>
                  <CommunicationSection
                    embedded
                    leadSources={leadSources}
                    onOpenCommunicationSettings={() =>
                      setIsCommunicationSettingsOpen(true)
                    }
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
                    showLeadSource={hasLeadSourceIndex}
                  />
                  {(hasContactsStore ||
                    hasContactsUpdate ||
                    hasContactsDestroy) && (
                    <AdditionalContactsSection
                      contacts={contacts}
                      {...(hasContactsStore && {
                        onAdd: () => {
                          setEditingContact(null);
                          setIsAddContactModalOpen(true);
                        },
                      })}
                      {...(hasContactsUpdate && {
                        onEdit: (contact: ClientContact) => {
                          setEditingContact(contact);
                          setIsAddContactModalOpen(true);
                        },
                      })}
                      {...(hasContactsDestroy && {
                        onDelete: (contact: ClientContact) =>
                          setDeleteTarget({ type: "contact", item: contact }),
                      })}
                      contactErrors={contactErrors}
                    />
                  )}
                </PrimaryContactSection>
              </div>

              <div
                className={`${containerWidth} h-fit max-w-full shrink-0 rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
              >
                <ClientFormSectionHeader
                  title={formatMessage({
                    id: "addClient.billingSection",
                  })}
                />
                <div className="flex flex-col gap-4 p-6">
                  <Controller
                    name="is_billing"
                    control={methods.control}
                    render={({ field }) => (
                      <SyncfusionCheckbox
                        checked={field.value}
                        change={(checked) => {
                          field.onChange(checked);
                          if (checked) {
                            setContacts((prev) =>
                              enforceSingleBillingContact(prev, null),
                            );
                          }
                        }}
                        label={formatMessage({
                          id: "addClient.billingContact",
                        })}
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
              </div>

              {clientCustomFieldDefinitions.length > 0 && (
                <div
                  className={`${containerWidth} h-fit max-w-full shrink-0 rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
                >
                  <ClientFormSectionHeader
                    title={formatMessage({
                      id: "jobs.form.customFields.sectionTitle",
                    })}
                  />
                  <div className="flex flex-col gap-[8px] p-6">
                    <CustomFieldsRenderer
                      control={methods.control}
                      fields={clientCustomFieldDefinitions}
                    />
                  </div>
                </div>
              )}

              {(hasAddressesStore ||
                hasAddressesUpdate ||
                hasAddressesDestroy) && (
                <div className={containerWidth}>
                  <PropertyAddressesSection
                    addresses={addresses}
                    {...(hasAddressesStore && {
                      onAdd: () => {
                        setEditingAddress(null);
                        setIsAddAddressModalOpen(true);
                      },
                    })}
                    {...(hasAddressesUpdate && {
                      onEdit: (address: PropertyAddress) => {
                        setEditingAddress(address);
                        setIsAddAddressModalOpen(true);
                      },
                    })}
                    {...(hasAddressesDestroy && {
                      onDelete: (address: PropertyAddress) =>
                        setDeleteTarget({ type: "address", item: address }),
                    })}
                    addressErrors={addressErrors}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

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

      {/* Add/Edit contact: form-only, no API — data is passed to form state and submitted with client (add or edit). */}
      <AddContactModal
        isOpen={isAddContactModalOpen}
        onClose={() => {
          setIsAddContactModalOpen(false);
          setEditingContact(null);
        }}
        externalErrors={
          editingContact
            ? (contactErrors.get(
                contacts.findIndex(
                  (c) => c._localId === editingContact._localId,
                ),
              ) ?? {})
            : {}
        }
        initialValues={
          editingContact
            ? {
                id: editingContact.id,
                title: editingContact.title_key ?? editingContact.title,
                first_name: editingContact.first_name,
                last_name: editingContact.last_name,
                role: editingContact.role,
                language: editingContact.language,
                phone_country_code: editingContact.phone_country_code,
                phone_national_number: editingContact.phone_national_number,
                email: editingContact.email,
                is_billing: editingContact.is_billing ?? false,
                outstanding_quote_follow_ups:
                  editingContact.outstanding_quote_follow_ups,
                overdue_invoice_follow_ups:
                  editingContact.overdue_invoice_follow_ups,
                upcoming_assessment_or_visit_reminders:
                  editingContact.upcoming_assessment_or_visit_reminders,
                job_closure_follow_ups: editingContact.job_closure_follow_ups,
              }
            : undefined
        }
        onSave={(data) => {
          const localId = editingContact?._localId ?? crypto.randomUUID();
          const contact: ClientContact = {
            _localId: localId,
            id: editingContact?.id ?? data.id,
            title: mapTitle(data.title_key ?? data.title),
            first_name: data.first_name ?? "",
            last_name: data.last_name ?? "",
            role: data.role ?? "",
            language: data.language ?? DEFAULT_CLIENT_LANGUAGE_KEY,
            phone_country_code: normalizePhoneCountryCode(
              data.phone_country_code,
            ),
            phone_national_number: data.phone_national_number ?? "",
            email: data.email ?? "",
            is_billing: data.is_billing ?? false,
            job_closure_follow_ups: data.job_closure_follow_ups ?? true,
            upcoming_assessment_or_visit_reminders:
              data.upcoming_assessment_or_visit_reminders ?? true,
            outstanding_quote_follow_ups:
              data.outstanding_quote_follow_ups ?? true,
            overdue_invoice_follow_ups: data.overdue_invoice_follow_ups ?? true,
          };
          setContacts((prev) => {
            const merged = editingContact
              ? prev.map((c) => (c._localId === editingContact._localId ? contact : c))
              : [...prev, contact];
            if (contact.is_billing) {
              setValue("is_billing", false, { shouldDirty: true });
              return enforceSingleBillingContact(merged, localId);
            }
            return merged;
          });
          setIsAddContactModalOpen(false);
          setEditingContact(null);
        }}
      />

      {/* Add/Edit property: form-only, no API — isSaveInFront so data is passed to form state and submitted with client (add or edit). */}
      {isAddAddressModalOpen && (
        <AddPropertyModal
          isOpen
          localFormOnly
          key={editingAddress?._localId ?? "new-property-address"}
          clientId={parsedClientId}
          onClose={() => {
            setIsAddAddressModalOpen(false);
            setEditingAddress(null);
          }}
          isEditMode={!!editingAddress}
          initialValues={editingAddress ?? undefined}
          externalErrors={
            editingAddress
              ? (addressErrors.get(
                  addresses.findIndex(
                    (a) => a._localId === editingAddress._localId,
                  ),
                ) ?? {})
              : {}
          }
          onSave={(data) => {
            const localId = editingAddress?._localId ?? crypto.randomUUID();
            const address: PropertyAddress = {
              _localId: localId,
              id: editingAddress?.id ?? data.id,
              title: data.title ?? "",
              short_address: data.short_address ?? "",
              street: data.street ?? "",
              city: data.city ?? "",
              province: data.province ?? "",
              is_billing: data.is_billing ?? false,
              custom_fields: data.custom_fields ?? {},
            };
            setAddresses((prev) => {
              const merged = editingAddress
                ? prev.map((a) =>
                    a._localId === editingAddress._localId ? address : a,
                  )
                : [...prev, address];
              if (address.is_billing) {
                return enforceSingleBillingAddress(merged, localId);
              }
              return merged;
            });
            setIsAddAddressModalOpen(false);
            setEditingAddress(null);
          }}
        />
      )}
      <ClientValidationPopup
        isOpen={isClientValidationPopupOpen}
        onClose={() => setIsClientValidationPopupOpen(false)}
        clients={duplicateClients}
        onSaveAnyway={() => {
          handleSubmit(
            (data) => onSubmit(data, true),
            (errors) => scrollToFirstError(errors),
          )();
          setIsClientValidationPopupOpen(false);
        }}
      />
    </FormProvider>
  );
}
