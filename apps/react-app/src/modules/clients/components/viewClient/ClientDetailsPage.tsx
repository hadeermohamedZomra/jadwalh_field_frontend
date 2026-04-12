import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { useLayout } from "@/contexts/LayoutContext";
import {
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlinePencilSquare,
  HiOutlineEllipsisVertical,
} from "react-icons/hi2";
import {
  SyncfusionButton,
  DropdownMenu,
  DeleteConfirmationModal,
} from "@jadwalh-field/ui";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAddContactInClient,
  useDeleteContactInClient,
  useEditContactInClient,
  useGetClientView,
  useGetContact,
  useDeleteClient,
  useArchiveClient,
  useUnarchiveClient,
  useGetProfileData,
} from "@/services/client-service";
import type { Contact as ContactPayload } from "@/services/types";
import {
  mapClientContactApiToPayload,
  mapClientViewApiToClientDetail,
  mapNoteApiToNote,
} from "../../utils/clientListMapper";
import { useHasPermission } from "@/hooks/usePermission";
import { Navigate } from "react-router-dom";

import { ClientInfoCard } from "./ClientInfoCard";
import { ClientTabs } from "./ClientTabs";
import { ContactsPanel } from "./ContactsPanel";
import { NotesPanel } from "../../../requests/components/note/NotesPanel";
import { AddContactModal } from "../addContact/AddContact";
import { ClientDetailsSkeleton } from "./ClientDetailsSkeleton";

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ClientDetailsPage() {
  const navigate = useNavigate();
  const { clientId } = useParams<{ clientId: string }>();
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [editingContactId, setEditingContactId] = useState<number | null>(null);
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const queryClient = useQueryClient();
  const numericClientId = clientId ? Number(clientId) : null;

  const hasUpdate = useHasPermission("clients.update");
  const hasContactsStore = useHasPermission("clients.contacts.store");
  const hasContactsUpdate = useHasPermission("clients.contacts.update");
  const hasContactsDestroy = useHasPermission("clients.contacts.destroy");

  const { data: clientData, isLoading } = useGetClientView(numericClientId);
  /** Reserves vertical space for fixed `ClientDetailsFormHeader` (same pattern as client form). */
  const clientDetailsFormHeaderRef = useRef<HTMLDivElement>(null);
  const [clientDetailsFormHeaderSpacerPx, setClientDetailsFormHeaderSpacerPx] =
    useState(64);
  const { data: profileData, isPending: isProfilePending } =
    useGetProfileData();

  useLayoutEffect(() => {
    const el = clientDetailsFormHeaderRef.current;
    if (!el) return;
    const sync = () => {
      const h = el.getBoundingClientRect().height;
      setClientDetailsFormHeaderSpacerPx(Math.max(0, Math.round(h)));
    };
    sync();
    const ro = new ResizeObserver(() => sync());
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile, isLoading, clientData]);

  /** Use profile query permissions, not Redux — on a fresh tab Redux may be empty until Header syncs. */
  const canViewClientFromProfile =
    Array.isArray(profileData?.permissions) &&
    (profileData.permissions.includes("clients.show") ||
      profileData.permissions.includes("clients.viewClient"));

  if (!isProfilePending && profileData && !canViewClientFromProfile) {
    return <Navigate to="/clients" replace />;
  }

  const client = clientData
    ? mapClientViewApiToClientDetail(clientData)
    : undefined;
  const contacts = (clientData?.contacts ?? []).map((c) => ({
    id: String(c.id),
    name: [c.first_name, c.last_name].filter(Boolean).join(" "),
    phone: `${c.phone_country_code}${c.phone_national_number}`,
    title: c.title_key !== 0 ? c.title_value : undefined,
  }));
  const notes = (clientData?.notes ?? []).map(mapNoteApiToNote);

  const addContactMutation = useAddContactInClient(undefined, () => {
    setIsAddContactOpen(false);
    setEditingContactId(null);
  });

  const editContactMutation = useEditContactInClient(undefined, () => {
    setIsAddContactOpen(false);
    setEditingContactId(null);
  });

  const deleteContactMutation = useDeleteContactInClient();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);

  const deleteClientMutation = useDeleteClient(() => {
    setShowDeleteConfirm(false);
    navigate("/clients");
  });
  const archiveClientMutation = useArchiveClient(() => {
    setShowArchiveConfirm(false);
  });
  const unarchiveClientMutation = useUnarchiveClient(() => {
    navigate("/clients");
  });

  const handleDeleteContact = (contactId: string) => {
    if (!numericClientId) return;
    deleteContactMutation.mutate({
      client_id: numericClientId,
      contact_id: Number(contactId),
    });
  };

  const { data: editingContactData, isLoading: isContactLoading } =
    useGetContact(numericClientId, editingContactId);

  const editingContactValues = editingContactData
    ? mapClientContactApiToPayload(editingContactData)
    : undefined;

  // Open the modal only after contact data has loaded to avoid flashing empty values
  useEffect(() => {
    if (editingContactId && editingContactData && !isContactLoading) {
      setIsAddContactOpen(true);
    }
  }, [editingContactData, isContactLoading, editingContactId]);

  const handleSaveContact = (data: ContactPayload) => {
    if (!numericClientId) return;

    if (editingContactId) {
      editContactMutation.mutate({
        client_id: numericClientId,
        contact_id: editingContactId,
        dto: data,
      });
      return;
    }

    addContactMutation.mutate({
      client_id: numericClientId,
      dto: data,
    });
  };

  const handleBack = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
    setTimeout(() => {
      navigate("/clients");
    }, 100);
  };

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  if (isLoading) return <ClientDetailsSkeleton />;

  return (
    <div
      className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] ${isMobile ? "px-4" : "px-0"}`}
      style={{ minHeight: "var(--app-content-height)" }}
    >
      <div className="w-full flex flex-col items-center">
        {/* Page header */}
        <div
          ref={clientDetailsFormHeaderRef}
          className="fixed top-[64px] min-h-[64px] left-0 right-0  z-10 mb-[15px]  w-full border-b-[0.5px] border-[#3C3C434A] mb-[15px]"
        >
          <div
            className={`flex items-center justify-between py-[15px] ${containerWidth} mx-auto`}
          >
            <div className="flex  items-center gap-2 text-[#111827]  border-none p-0">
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
              <span className="text-[18px] leading-[28px] font-semibold">
                {intl.formatMessage({ id: "client.details.title" })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {hasUpdate && (
                <SyncfusionButton
                  variant="secondary"
                  onClick={() => navigate(`/clients/${clientId}/edit`)}
                >
                  <span className="flex items-center gap-2">
                    <HiOutlinePencilSquare className="w-4 h-4" />
                    {intl.formatMessage({ id: "client.details.edit" })}
                  </span>
                </SyncfusionButton>
              )}

              <DropdownMenu
                isRTL={isRTL}
                width={160}
                trigger={
                  <button
                    type="button"
                    className="flex items-center gap-1.5 px-3 h-[34px] text-sm font-medium border border-[#D1D5DB] rounded-lg bg-white text-[#374151] hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <HiOutlineEllipsisVertical className="w-4 h-4" />
                    {intl.formatMessage({ id: "settings.more" })}
                  </button>
                }
              >
                {(close) => (
                  <>
                    {client?.statusKey !== 2 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setShowArchiveConfirm(true);
                          close();
                        }}
                        className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                      >
                        {intl.formatMessage({ id: "client.list.archive" })}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                        onClick={() => {
                          if (numericClientId) {
                            unarchiveClientMutation.mutate(numericClientId);
                          }
                        }}
                      >
                        {intl.formatMessage({ id: "client.list.unarchive" })}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeleteConfirm(true);
                        close();
                      }}
                      className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                    >
                      {intl.formatMessage({ id: "client.list.delete" })}
                    </button>
                  </>
                )}
              </DropdownMenu>
            </div>
          </div>
        </div>

        <div
          className="mb-7 shrink-0"
          style={{ height: clientDetailsFormHeaderSpacerPx - 5 }}
          aria-hidden
        />

        {/* Two-column layout */}
        <div
          className={`flex ${isMobile ? "flex-col" : "flex-row items-start"} gap-4 pb-10 ${containerWidth}`}
        >
          {/* Left column */}
          <div
            className={`${isMobile ? "w-full" : "flex-1"} min-w-0 space-y-4`}
          >
            {client && numericClientId && (
              <ClientInfoCard client={client} clientId={numericClientId} />
            )}
            <ClientTabs />
          </div>

          {/* Right column */}
          <div
            className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
          >
            <ContactsPanel
              contacts={contacts}
              onAdd={
                hasContactsStore
                  ? () => {
                      setEditingContactId(null);
                      setIsAddContactOpen(true);
                    }
                  : undefined
              }
              onEdit={
                hasContactsUpdate
                  ? (contact) => {
                      setEditingContactId(Number(contact.id));
                      // Modal opens via useEffect once editingContactData loads
                    }
                  : undefined
              }
              onDelete={hasContactsDestroy ? handleDeleteContact : undefined}
            />
            {numericClientId && (
              <NotesPanel
                moduleInfo={{
                  moduleId: Number(numericClientId),
                  module: "client",
                }}
                notes={notes}
                isInAddView={false}
              />
            )}
            <p className="text-xs text-[#6B7280] text-center">
              {intl.formatMessage(
                { id: "client.details.createdOn" },
                {
                  date: client?.created_at,
                },
              )}
            </p>
          </div>
        </div>
      </div>
      <AddContactModal
        isOpen={isAddContactOpen}
        onClose={() => {
          if (editingContactId != null && numericClientId != null) {
            queryClient.invalidateQueries({
              queryKey: [
                "clients",
                numericClientId,
                "contacts",
                editingContactId,
              ],
            });
          }
          setIsAddContactOpen(false);
          setEditingContactId(null);
        }}
        onSave={handleSaveContact}
        initialValues={editingContactValues}
        isSubmitting={
          isContactLoading ||
          addContactMutation.isPending ||
          editContactMutation.isPending
        }
      />
      <DeleteConfirmationModal
        isOpen={showDeleteConfirm}
        title={intl.formatMessage({ id: "client.list.deleteConfirmTitle" })}
        message={intl.formatMessage({ id: "client.list.deleteConfirmMessage" })}
        onConfirm={() =>
          numericClientId && deleteClientMutation.mutate(numericClientId)
        }
        onClose={() => setShowDeleteConfirm(false)}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteTag.yes",
        })}
      />
      <DeleteConfirmationModal
        isOpen={showArchiveConfirm}
        title={intl.formatMessage({ id: "client.list.archiveConfirmTitle" })}
        message={intl.formatMessage({
          id: "client.list.archiveConfirmMessage",
        })}
        onConfirm={() =>
          numericClientId && archiveClientMutation.mutate(numericClientId)
        }
        onClose={() => setShowArchiveConfirm(false)}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteTag.yes",
        })}
      />
    </div>
  );
}
