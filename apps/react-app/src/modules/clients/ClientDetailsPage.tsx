import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useIntl } from 'react-intl'
import { useMediaQuery } from 'usehooks-ts'
import { useLayout } from '@/contexts/LayoutContext'
import { HiMiniArrowLeft, HiMiniArrowRight, HiOutlinePencilSquare } from 'react-icons/hi2'
import { SyncfusionButton } from '@jadwalh-field/ui'
import { useAddContactInClient, useDeleteContactInClient, useEditContactInClient, useGetClientView } from '@/services/client-service'
import type { Contact as ContactPayload } from '@/services/types'
import { mapClientContactApiToPayload, mapClientViewApiToClientDetail, mapNoteApiToNote } from './utils/clientListMapper'
import { useHasPermission } from '@/hooks/usePermission'
import { Navigate } from 'react-router-dom'

import { ClientInfoCard } from './components/ClientInfoCard'
import { ClientTabs } from './components/ClientTabs'
import { ContactsPanel } from './components/ContactsPanel'
import { NotesPanel } from './components/NotesPanel'
import { AddContactModal } from './components/addContact/AddContact'

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ClientDetailsPage() {
  const navigate = useNavigate()
  const { clientId } = useParams<{ clientId: string }>()
  const intl = useIntl()
  const isRTL = intl.locale === 'ar'
  const [isAddContactOpen, setIsAddContactOpen] = useState(false)
  const [editingContactId, setEditingContactId] = useState<number | null>(null)
  const { setHideSidebar } = useLayout()
  const isMobile = useMediaQuery('(max-width: 1000px)')
  const containerWidth = isMobile ? 'w-full' : 'w-[960px] max-w-[960px]'
  const numericClientId = clientId ? Number(clientId) : null

  const hasShow = useHasPermission("clients.show")
  const hasViewClient = useHasPermission("clients.viewClient")
  const hasUpdate = useHasPermission("clients.update")
  const hasContactsStore = useHasPermission("clients.contacts.store")
  const hasContactsUpdate = useHasPermission("clients.contacts.update")
  const hasContactsDestroy = useHasPermission("clients.contacts.destroy")
  const hasNotesIndex = useHasPermission("clients.notes.index")

  const canViewClient = hasShow || hasViewClient
  if (!canViewClient) {
    return <Navigate to="/clients" replace />
  }

  const { data: clientData } = useGetClientView(numericClientId)

  const client = clientData ? mapClientViewApiToClientDetail(clientData) : undefined
  const contacts = (clientData?.contacts ?? []).map((c) => ({
    id: String(c.id),
    name: [c.first_name, c.last_name].filter(Boolean).join(' '),
    phone: `+${c.phone_country_code}${c.phone_national_number}`,
    title: c.title_key !== 0 ? c.title_value : undefined,
  }))
  const notes = (clientData?.notes ?? []).map(mapNoteApiToNote)

  const addContactMutation = useAddContactInClient(
    undefined,
    () => {
      setIsAddContactOpen(false)
      setEditingContactId(null)
    },
  )

  const editContactMutation = useEditContactInClient(
    undefined,
    () => {
      setIsAddContactOpen(false)
      setEditingContactId(null)
    },
  )

  const deleteContactMutation = useDeleteContactInClient()

  const handleDeleteContact = (contactId: string) => {
    if (!numericClientId) return
    deleteContactMutation.mutate({ client_id: numericClientId, contact_id: Number(contactId) })
  }

  const editingContact = editingContactId
    ? clientData?.contacts.find((c) => c.id === editingContactId)
    : undefined

  const editingContactValues = editingContact
    ? mapClientContactApiToPayload({
        ...editingContact,
        title: editingContact.title_key ?? 0,
        role: '',
        email: '',
        outstanding_quote_follow_ups: 0,
        overdue_invoice_follow_ups: 0,
        upcoming_assessment_or_visit_reminders: 0,
        job_closure_follow_ups: 0,
      })
    : undefined

  const handleSaveContact = (data: ContactPayload) => {
    if (!numericClientId) return

    if (editingContactId) {
      editContactMutation.mutate({
        client_id: numericClientId,
        contact_id: editingContactId,
        dto: data,
      })
      return
    }

    addContactMutation.mutate({
      client_id: numericClientId,
      dto: data,
    })
  }

  const handleBack = () => navigate(-1)

  useEffect(() => {
    setHideSidebar(true)
    return () => setHideSidebar(false)
  }, [setHideSidebar])

  return (
    <div className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] ${isMobile ? 'px-4' : 'px-0'}`}>
      <div className="w-full flex flex-col items-center">
        {/* Page header */}
        <div className="w-full border-b-[0.5px] border-[#3C3C434A]/29 mb-[15px]">
          <div className={`flex items-center justify-between py-[15px] ${containerWidth} mx-auto`}>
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
              {intl.formatMessage({ id: 'client.details.title' })}
            </span>
          </button>

          {hasUpdate && (
            <SyncfusionButton
              variant="secondary"
              onClick={() => navigate(`/clients/${clientId}/edit`)}
            >
              <span className="flex items-center gap-2">
                <HiOutlinePencilSquare className="w-4 h-4" />
                {intl.formatMessage({ id: 'client.details.edit' })}
              </span>
            </SyncfusionButton>
          )}
          </div>
        </div>

        {/* Two-column layout */}
        <div className={`flex ${isMobile ? 'flex-col' : 'flex-row items-start'} gap-4 pb-10 ${containerWidth}`}>
          {/* Left column */}
          <div className={`${isMobile ? 'w-full' : 'flex-1'} min-w-0 space-y-4`}>
            {client && numericClientId && <ClientInfoCard client={client} clientId={numericClientId} />}
            <ClientTabs />
          </div>

          {/* Right column */}
          <div className={`${isMobile ? 'w-full' : 'w-[340px]'} shrink-0 space-y-4`}>
            <ContactsPanel
              contacts={contacts}
              onAdd={hasContactsStore ? () => {
                setEditingContactId(null)
                setIsAddContactOpen(true)
              } : undefined}
              onEdit={hasContactsUpdate ? (contact) => {
                setEditingContactId(Number(contact.id))
                setIsAddContactOpen(true)
              } : undefined}
              onDelete={hasContactsDestroy ? handleDeleteContact : undefined}
            />
            {numericClientId && hasNotesIndex && <NotesPanel notes={notes} clientId={numericClientId} />}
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
                }
              )}
            </p>
          </div>
        </div>
      </div>
    <AddContactModal
        isOpen={isAddContactOpen}
        onClose={() => {
          setIsAddContactOpen(false)
          setEditingContactId(null)
        }}
        onSave={handleSaveContact}
        initialValues={editingContactValues}
        isEditMode={editingContactId !== null}
      />
    </div>
  )
}
