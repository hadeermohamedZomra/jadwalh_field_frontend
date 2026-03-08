import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useMediaQuery } from 'usehooks-ts'
import { useLayout } from '@/contexts/LayoutContext'
import { HiMiniArrowLeft, HiMiniArrowRight, HiOutlinePencilSquare, HiOutlineEllipsisVertical } from 'react-icons/hi2'
import { SyncfusionButton, DropdownMenu, DeleteConfirmationModal } from '@jadwalh-field/ui'
import { useAddContactInClient, useDeleteContactInClient, useEditContactInClient, useGetClientView, useGetContact, useDeleteClient, useArchiveClient, useAddNote, useEditNote, useDeleteNote } from '@/services/client-service'
import type { Contact as ContactPayload } from '@/services/types'
import { mapClientContactApiToPayload, mapClientViewApiToClientDetail, mapNoteApiToNote } from './utils/clientListMapper'
import { useHasPermission } from '@/hooks/usePermission'
import { Navigate } from 'react-router-dom'

import { ClientInfoCard } from './components/viewClient/ClientInfoCard'
import { ClientTabs } from './components/viewClient/ClientTabs'
import { ContactsPanel } from './components/viewClient/ContactsPanel'
import { NotesPanel } from '@/components/notes/NotesPanel'
import type { NoteFormData } from '@/components/notes/NoteModal'
import { AddContactModal } from './components/addContact/AddContact'
import { ClientDetailsSkeleton } from './components/viewClient/ClientDetailsSkeleton'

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
  const numericClientId = clientId ? Number(clientId) : null;

  const hasShow = useHasPermission("clients.show")
  const hasViewClient = useHasPermission("clients.viewClient")
  const hasUpdate = useHasPermission("clients.update")
  const hasContactsStore = useHasPermission("clients.contacts.store")
  const hasContactsUpdate = useHasPermission("clients.contacts.update")
  const hasContactsDestroy = useHasPermission("clients.contacts.destroy")
  const hasNotesIndex = useHasPermission("clients.notes.index")
  const hasNotesStore = useHasPermission("clients.notes.store")
  const hasNotesUpdate = useHasPermission("clients.notes.update")
  const hasNotesDestroy = useHasPermission("clients.notes.destroy")

  const { data: clientData, isLoading } = useGetClientView(numericClientId);

  const canViewClient = hasShow || hasViewClient;
  if (!canViewClient) {
    return <Navigate to="/clients" replace />;
  }

  const client = clientData
    ? mapClientViewApiToClientDetail(clientData)
    : undefined;
  const contacts = (clientData?.contacts ?? []).map((c) => ({
    id: String(c.id),
    name: [c.first_name, c.last_name].filter(Boolean).join(" "),
    phone: `+${c.phone_country_code}${c.phone_national_number}`,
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

  const addNoteMutation = useAddNote()
  const editNoteMutation = useEditNote()
  const deleteNoteMutation = useDeleteNote()

  const handleNoteSave = (data: NoteFormData, noteId?: string) => {
    if (!numericClientId) return
    const images = data.newImageItems.map((item) => item.file)
    if (noteId) {
      editNoteMutation.mutate({
        clientId: numericClientId,
        noteId: Number(noteId),
        details: data.content,
        newImages: images,
        deleteImageIds: data.deleteImageIds ?? [],
      })
    } else {
      addNoteMutation.mutate({ clientId: numericClientId, details: data.content, images })
    }
  }

  const handleNoteDelete = (noteId: string) => {
    if (!numericClientId) return
    deleteNoteMutation.mutate({ clientId: numericClientId, noteId: Number(noteId) })
  }

  const handleBack = () => navigate(-1)

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  if (isLoading) return <ClientDetailsSkeleton />;

  return (
    <div
      className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="w-full flex flex-col items-center">
        {/* Page header */}
        <div className="w-full border-b-[0.5px] border-[#3C3C434A]/29 mb-[15px]">
          <div
            className={`flex items-center justify-between py-[15px] ${containerWidth} mx-auto`}
          >
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-2 text-[#111827] hover:opacity-70 transition-opacity bg-transparent border-none cursor-pointer p-0"
            >
              {isRTL ? (
                <HiMiniArrowRight className="w-4 h-4" />
              ) : (
                <HiMiniArrowLeft className="w-4 h-4" />
              )}
              <span className="text-lg font-semibold">
                {intl.formatMessage({ id: "client.details.title" })}
              </span>
            </button>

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
          <div className={`${isMobile ? 'w-full' : 'w-[314px]'} shrink-0 space-y-4`}>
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
                      setIsAddContactOpen(true);
                    }
                  : undefined
              }
              onDelete={hasContactsDestroy ? handleDeleteContact : undefined}
            />
            {numericClientId && hasNotesIndex && (
              <NotesPanel
                notes={notes}
                onSave={handleNoteSave}
                onDelete={handleNoteDelete}
                canAdd={hasNotesStore}
                canEdit={hasNotesUpdate}
                canDelete={hasNotesDestroy}
                isSubmitting={addNoteMutation.isPending || editNoteMutation.isPending}
              />
            )}
            <p className="text-xs text-[#6B7280] text-center">
              {intl.formatMessage(
                { id: "client.details.createdOn" },
                {
                  date: intl.formatDate(client?.createdAt, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                },
              )}
            </p>
          </div>
        </div>
      </div>
      <AddContactModal
        isOpen={isAddContactOpen}
        onClose={() => {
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
        isEditMode={editingContactId !== null}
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
