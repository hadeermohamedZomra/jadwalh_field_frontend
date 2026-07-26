import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Navigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { useLayout } from "@/contexts/LayoutContext";
import {
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlinePencilSquare,
  HiOutlineMapPin,
} from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { ContactsPanel } from "./components/viewClient/ContactsPanel";
import { LocationPanel } from "./components/viewProperty/LocationPanel";
import { PropertyTabs } from "./components/viewProperty/PropertyTabs";
import { AddContactModal } from "./components/addContact/AddContact";
import { AddPropertyModal } from "./components/addProperty/AddProperty";
import type {
  ClientStatus,
  Contact,
  PropertyAddress,
  PropertyDetail,
} from "./types";
import {
  useGetPropertyAddressView,
  useAddContactToAddress,
  useEditContactInAddress,
  useDeleteContactFromAddress,
  useEditPropertyAddress,
  useGetContactInAddress,
} from "@/services/client-service";
import type { Contact as ContactDto } from "@/services/types";
import {
  mapApiContactToUi,
  mapApiPropertyToUi,
  mapAddressContactToFormValues,
  parseClientCustomFieldViewRows,
} from "./utils/clientListMapper";
import { ViewCustomFields } from "@/modules/customFields/ViewCustomFields";
import { useHasPermission } from "@/hooks/usePermission";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import { RequestClientCard } from "../requests/components/details/RequestClientCard";

// ─── Page ─────────────────────────────────────────────────────────────────────

export function PropertyDetailsPage() {
  const navigate = useNavigate();
  const { clientId, propertyId } = useParams<{
    clientId: string;
    propertyId: string;
  }>();
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [editingContactId, setEditingContactId] = useState<number | null>(null);
  const [isEditPropertyModalOpen, setIsEditPropertyModalOpen] = useState(false);
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const handleBack = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
    setTimeout(() => {
      navigate(`/clients/${clientId}?tab=properties`);
    }, 100);
  };

  const hasAddressesShow = useHasPermission("clients.addresses.show");
  const hasAddressesUpdate = useHasPermission("clients.addresses.update");
  const hasAddressContactsStore = useHasPermission(
    "clients.addresses.contacts.store",
  );
  const hasAddressContactsUpdate = useHasPermission(
    "clients.addresses.contacts.update",
  );
  const hasAddressContactsDestroy = useHasPermission(
    "clients.addresses.contacts.destroy",
  );

  const queryClient = useQueryClient();
  const clientIdNum = Number(clientId) || null;
  const propertyIdNum = Number(propertyId) || null;

  const { data: addressData, isLoading } = useGetPropertyAddressView(
    clientIdNum,
    propertyIdNum,
  );

  const addContact = useAddContactToAddress();
  const editContact = useEditContactInAddress();
  const deleteContact = useDeleteContactFromAddress();
  const editPropertyAddress = useEditPropertyAddress();

  const property: PropertyDetail | null = addressData
    ? mapApiPropertyToUi(addressData)
    : null;

  const propertyCustomFields = useMemo(
    () => parseClientCustomFieldViewRows(addressData?.custom_fields),
    [addressData],
  );

  const requestPrefill = useMemo(() => {
    if (!property) return undefined;
    const propertyDisplayText =
      property.title?.trim() ||
      [property.city, property.province].filter(Boolean).join(", ") ||
      property.short_address?.trim() ||
      undefined;
    const clientName = property.client?.name?.trim() || undefined;
    if (!clientName && !propertyDisplayText) return undefined;
    return { clientName, propertyDisplayText };
  }, [property]);
  

  const contacts: Contact[] =
    addressData?.contacts?.map(mapApiContactToUi) ?? [];

  const { data: contactInAddressData, isLoading: isContactInAddressLoading } =
    useGetContactInAddress(clientIdNum, propertyIdNum, editingContactId);

  const contactInAddressValues = contactInAddressData
    ? mapAddressContactToFormValues(contactInAddressData)
    : undefined;

  // Open the modal only after contact data has loaded to avoid flashing empty values
  useEffect(() => {
    if (
      editingContactId &&
      contactInAddressValues &&
      !isContactInAddressLoading
    ) {
      setIsContactModalOpen(true);
    }
  }, [contactInAddressValues, isContactInAddressLoading, editingContactId]);

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const closeModal = () => {
    if (
      editingContactId != null &&
      clientIdNum != null &&
      propertyIdNum != null
    ) {
      queryClient.invalidateQueries({
        queryKey: [
          "contact-in-address",
          clientIdNum,
          propertyIdNum,
          editingContactId,
        ],
      });
    }
    setIsContactModalOpen(false);
    setEditingContactId(null);
  };

  const handleSaveContact = async (dto: ContactDto) => {
    if (!clientIdNum || !propertyIdNum) return;
    if (editingContactId != null) {
      await editContact.mutateAsync({
        clientId: clientIdNum,
        addressId: propertyIdNum,
        contactId: editingContactId,
        dto,
      });
    } else {
      await addContact.mutateAsync({
        clientId: clientIdNum,
        addressId: propertyIdNum,
        dto,
      });
    }
    closeModal();
  };

  const handleEditContact = (contact: Contact) => {
    const apiContact = addressData?.contacts?.find(
      (c: ContactDto) => String(c.id) === contact.id,
    );
    if (!apiContact) return;
    setEditingContactId(apiContact.id);
    // Modal opens via useEffect once contactInAddressData loads
  };

  const handleDeleteContact = (contactId: string) => {
    if (!clientIdNum || !propertyIdNum) return;
    deleteContact.mutate({
      clientId: clientIdNum,
      addressId: propertyIdNum,
      contactId: Number(contactId),
    });
  };

  const handleSaveProperty = (dto: PropertyAddress) => {
    if (!clientIdNum || !propertyIdNum) return;
    editPropertyAddress.mutate(
      { clientId: clientIdNum, addressId: propertyIdNum, dto },
      { onSuccess: () => setIsEditPropertyModalOpen(false) },
    );
  };

  const propertyDetailsMainVisible =
    !isLoading && !!property && hasAddressesShow;
  const propertyDetailsScrollRef = useBoundedScrollRootRef(
    propertyDetailsMainVisible,
  );
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: propertyDetailsScrollRef,
  });

  if (isLoading) {
    return (
      <div className="-m-6  bg-[#f5f5f5] flex items-center justify-center">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "loading" })}
        </span>
      </div>
    );
  }

  if (!property) {
    return (
      <div
        className="-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] flex items-center justify-center"
        style={{ minHeight: "var(--app-content-height)" }}
      >
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "property.details.notFound" })}
        </span>
      </div>
    );
  }

  if (!hasAddressesShow) {
    return <Navigate to={`/clients/${clientId}`} replace />;
  }

  return (
    <div
      className={`flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isMobile ? "px-4" : "px-0"}`}
    >
      <div
        ref={propertyDetailsScrollRef}
        tabIndex={-1}
        className={boundedScrollRootClassName}
      >
        {/* Page header */}
        <div className="sticky mb-4 top-0 z-10 flex w-full shrink-0 min-h-[64px] border-b-[0.5px] border-[#E5E7EB] bg-[#EEEEEE]">
          <div
            className={`flex min-w-0 flex-col gap-3 py-[15px] md:flex-row md:items-center md:justify-between md:gap-2 ${containerWidth} mx-auto`}
          >
            <div className="flex min-w-0 w-full items-center gap-2 bg-transparent border-none p-0 text-start text-[#111827] md:w-auto md:flex-1 md:overflow-hidden">
              {isRTL ? (
                <HiMiniArrowRight
                  onClick={handleBack}
                  className="h-5 w-5 shrink-0 cursor-pointer"
                />
              ) : (
                <HiMiniArrowLeft
                  onClick={handleBack}
                  className="h-5 w-5 shrink-0 cursor-pointer"
                />
              )}
              <span className="min-w-0 text-lg font-semibold md:truncate">
                {property.title}
              </span>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:shrink-0 md:justify-end md:gap-3">
              <SyncfusionButton
                variant="primary"
                disabled
                className="client-form-header-primary-accent"
              >
                <span className="flex items-center gap-2">
                  <HiOutlineMapPin className="w-4 h-4" />
                  {intl.formatMessage({ id: "property.details.showOnMap" })}
                </span>
              </SyncfusionButton>
              {hasAddressesUpdate && (
                <SyncfusionButton
                  variant="secondary"
                  onClick={() => setIsEditPropertyModalOpen(true)}
                >
                  <span className="flex items-center gap-2">
                    <HiOutlinePencilSquare className="w-4 h-4" />
                    {intl.formatMessage({ id: "client.details.edit" })}
                  </span>
                </SyncfusionButton>
              )}
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col items-center">
          {/* Two-column layout — centered column; row direction only on desktop */}
          <div
            className={`flex gap-4 pb-10 ${containerWidth} ${isMobile ? "w-full flex-col" : "flex-row items-start"}`}
          >
            <div className="flex-1 min-w-0 flex flex-col gap-4">
              <RequestClientCard
                object={{
                  clientName: property.client?.name,
                  clientTitle: property.client?.title_key
                    ? property.client?.title_value
                    : "",
                  clientId: property.client?.id,
                  clientStatus: property.client?.status as ClientStatus,
                  clientStatusLabel: property.client?.statusLabel,
                }}
              />

              {/* Left column */}
              <div className="min-w-0 flex-1">
                <PropertyTabs requestPrefill={requestPrefill} />
              </div>
            </div>

            {/* Right column */}
            <div
              className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
            >
              <ContactsPanel
                contacts={contacts}
                onAdd={
                  hasAddressContactsStore
                    ? () => setIsContactModalOpen(true)
                    : undefined
                }
                onEdit={
                  hasAddressContactsUpdate ? handleEditContact : undefined
                }
                onDelete={
                  hasAddressContactsDestroy ? handleDeleteContact : undefined
                }
              />
              <LocationPanel property={property} />

              {propertyCustomFields.length > 0 ? (
                <ViewCustomFields
                  fields={propertyCustomFields}
                  sectionTitleId="property.details.extraDataSection"
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <AddContactModal
        isOpen={isContactModalOpen}
        onClose={closeModal}
        onSave={handleSaveContact}
        submitViaApi
        isSubmitting={
          isContactInAddressLoading ||
          addContact.isPending ||
          editContact.isPending
        }
        isPropertyBilling={true}
        initialValues={
          contactInAddressValues ? contactInAddressValues : undefined
        }
      />

      <AddPropertyModal
        isOpen={isEditPropertyModalOpen}
        clientId={clientIdNum}
        onClose={() => {
          if (editPropertyAddress.isPending) return;
          setIsEditPropertyModalOpen(false);
        }}
        onSave={handleSaveProperty}
        isEditMode
        isSubmitting={editPropertyAddress.isPending}
        initialValues={{
          id: Number(property.id),
          title: property.title,
          short_address: property.short_address,
          street: property.street_1,
          city: property.city,
          province: property.province,
          is_billing: property.is_billing ?? false,
        }}
      />
    </div>
  );
}
