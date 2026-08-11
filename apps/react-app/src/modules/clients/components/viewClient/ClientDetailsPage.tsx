import { useCallback, useEffect, useMemo, useState } from "react";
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
import { IoIosInformationCircle } from "react-icons/io";
import {
  SyncfusionButton,
  SyncfusionCheckbox,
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
  useCanArchiveClient,
  useUnarchiveClient,
  useGetProfileData,
  useGetClientActivitiesCount,
} from "@/services/client-service";
import type { Contact as ContactPayload } from "@/services/types";
import {
  mapClientContactApiToPayload,
  mapClientViewApiToClientDetail,
  mapNoteApiToNote,
} from "../../utils/clientListMapper";
import { useHasPermission } from "@/hooks/usePermission";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import { Navigate } from "react-router-dom";

import { ViewCustomFields } from "@/modules/customFields/ViewCustomFields";
import { ClientInfoCard } from "./ClientInfoCard";
import { ClientTabs } from "./ClientTabs";
import { ContactsPanel } from "./ContactsPanel";
import { FinanceAccountPanel } from "./FinanceAccountPanel";
import { NotesPanel } from "../../../requests/components/note/NotesPanel";
import { AddContactModal } from "../addContact/AddContact";
import { ClientDetailsSkeleton } from "./ClientDetailsSkeleton";
import { ClientDeleteModalSkeleton } from "../ClientDeleteModalSkeleton";
import { extractClientDeleteImpact } from "../../utils/clientDeleteImpact";

type ClientDeleteLineKey =
  | "addresses"
  | "jobs"
  | "visits"
  | "jobsVisits"
  | "requests";

const initialDeleteLineAck: Record<ClientDeleteLineKey, boolean> = {
  addresses: false,
  jobs: false,
  visits: false,
  jobsVisits: false,
  requests: false,
};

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
  const hasDestroy = useHasPermission("clients.destroy");
  const hasContactsStore = useHasPermission("clients.contacts.store");
  const hasContactsUpdate = useHasPermission("clients.contacts.update");
  const hasContactsDestroy = useHasPermission("clients.contacts.destroy");

  const { data: clientData, isLoading } = useGetClientView(numericClientId);
  const { data: profileData, isPending: isProfilePending } =
    useGetProfileData();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [showClientJobsConfirm, setShowClientJobsConfirm] = useState(false);
  const [deleteLineAck, setDeleteLineAck] =
    useState<Record<ClientDeleteLineKey, boolean>>(initialDeleteLineAck);
  const [showDeleteAckWarning, setShowDeleteAckWarning] = useState(false);

  const deleteClientMutation = useDeleteClient(() => {
    setShowDeleteConfirm(false);
    setDeleteLineAck({ ...initialDeleteLineAck });
    setShowDeleteAckWarning(false);
    navigate("/clients");
  });

  // Reset when navigating to a different client only — the mutation result object
  // from useMutation must not be a dep (it can change every render) or reset() would
  // run repeatedly and clear a pending / successful delete before it completes.
  useEffect(() => {
    deleteClientMutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally only on client id
  }, [numericClientId]);

  const {
    data: clientActivitiesData,
    isPending: isDeleteActivitiesPending,
    isFetching: isDeleteActivitiesFetching,
    isError: isDeleteActivitiesError,
  } = useGetClientActivitiesCount(numericClientId ?? 0, {
    enabled: Boolean(
      numericClientId &&
      !deleteClientMutation.isPending &&
      !deleteClientMutation.isSuccess,
    ),
  });

  const isDeleteImpactLoading = Boolean(
    showDeleteConfirm &&
    !isDeleteActivitiesError &&
    (isDeleteActivitiesPending ||
      (isDeleteActivitiesFetching && clientActivitiesData == null)),
  );

  /** Delete modal lines + title name — only from `GET .../clients/:id/activities`. */
  const clientDeleteImpact = useMemo(
    () => extractClientDeleteImpact(clientActivitiesData),
    [clientActivitiesData],
  );

  const clientDeleteLines = useMemo((): {
    key: ClientDeleteLineKey;
    label: string;
  }[] => {
    if (!clientDeleteImpact) return [];
    const v = clientDeleteImpact;
    const rows: { key: ClientDeleteLineKey; label: string }[] = [];
    if (v.addresses != null && String(v.addresses).trim() !== "") {
      rows.push({
        key: "addresses",
        label: ` ${intl.formatMessage(
          { id: "jobs.addressCountMany" },
          { count: String(v.addresses).trim() },
        )}`,
      });
    }
    const hasJobs = v.jobs != null && String(v.jobs).trim() !== "";
    const hasVisits = v.visits != null && String(v.visits).trim() !== "";
    if (hasJobs && hasVisits) {
      const jobsPart = intl.formatMessage(
        { id: "jobs.jobCountMany" },
        { count: String(v.jobs).trim() },
      );
      const visitsPart = intl.formatMessage(
        { id: "jobs.visitCountMany" },
        { count: String(v.visits).trim() },
      );
      rows.push({
        key: "jobsVisits",
        label: ` ${intl.formatMessage(
          { id: "jobs.deleteImpactJobsAndVisits" },
          { jobs: jobsPart, visits: visitsPart },
        )}`,
      });
    } else {
      if (hasJobs) {
        rows.push({
          key: "jobs",
          label: ` ${intl.formatMessage(
            { id: "jobs.jobCountMany" },
            { count: String(v.jobs).trim() },
          )}`,
        });
      }
      if (hasVisits) {
        rows.push({
          key: "visits",
          label: ` ${intl.formatMessage(
            { id: "jobs.visitCountMany" },
            { count: String(v.visits).trim() },
          )}`,
        });
      }
    }
    if (v.requests != null && String(v.requests).trim() !== "") {
      rows.push({
        key: "requests",
        label: ` ${intl.formatMessage(
          { id: "requests.requestCountMany" },
          { count: String(v.requests).trim() },
        )}`,
      });
    }
    return rows;
  }, [clientDeleteImpact, intl]);

  const allDeleteLinesChecked = useMemo(() => {
    if (clientDeleteLines.length === 0) return true;
    return clientDeleteLines.every((line) => deleteLineAck[line.key] === true);
  }, [clientDeleteLines, deleteLineAck]);

  const archiveClientMutation = useArchiveClient(() => {
    setShowArchiveConfirm(false);
    queryClient.invalidateQueries({
      queryKey: ["clients", "view", numericClientId],
    });
  });

  const { data: canArchiveClientData } = useCanArchiveClient(
    numericClientId ?? 0,
    {
      enabled:
        numericClientId != null &&
        !deleteClientMutation.isPending &&
        !deleteClientMutation.isSuccess,
    },
  );

  const unarchiveClientMutation = useUnarchiveClient(() => {
    queryClient.invalidateQueries({
      queryKey: ["clients", "view", numericClientId],
    });
  });

  const handleClientDeleteConfirm = useCallback(() => {
    if (isDeleteImpactLoading) return;
    if (deleteClientMutation.isPending) return;
    if (clientDeleteLines.length > 0) {
      if (!allDeleteLinesChecked) {
        setShowDeleteAckWarning(true);
        return;
      }
    }
    if (numericClientId != null) {
      deleteClientMutation.mutate(numericClientId);
    }
  }, [
    allDeleteLinesChecked,
    clientDeleteLines.length,
    deleteClientMutation,
    numericClientId,
    isDeleteImpactLoading,
  ]);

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
    email: c.email ?? "",
  }));
  const notes = (clientData?.notes ?? []).map(mapNoteApiToNote);

  const jobsPrefill = useMemo(() => {
    const clientName = client?.name?.trim();
    return clientName ? { clientName } : undefined;
  }, [client?.name]);

  const addContactMutation = useAddContactInClient(undefined, () => {
    setIsAddContactOpen(false);
    setEditingContactId(null);
  });

  const editContactMutation = useEditContactInClient(undefined, () => {
    setIsAddContactOpen(false);
    setEditingContactId(null);
  });

  const deleteContactMutation = useDeleteContactInClient();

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
      return editContactMutation.mutateAsync({
        client_id: numericClientId,
        contact_id: editingContactId,
        dto: data,
      });
    }

    return addContactMutation.mutateAsync({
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

  const clientDetailsMainVisible = !isLoading;
  const clientDetailsScrollRef = useBoundedScrollRootRef(
    clientDetailsMainVisible,
  );
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: clientDetailsScrollRef,
  });

  if (isLoading) return <ClientDetailsSkeleton />;

  const clientNameForDelete =
    clientDeleteImpact?.client_name?.trim() || client?.name || "";
  const deleteClientModalTitle = intl.formatMessage({
    id: "client.details.deleteConfirmTitle",
  });


  return (
    <div
      className={`flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${isMobile ? "px-4" : "px-0"}`}
    >
      <div
        ref={clientDetailsScrollRef}
        tabIndex={-1}
        className={`${boundedScrollRootClassName} bg-[#EEEEEE]`}
      >
        {/* Page header */}
        <div className="sticky mb-4 top-0 z-10 flex w-full shrink-0 min-h-[64px] border-b-[0.5px] border-[#E5E7EB] bg-[#EEEEEE]">
          <div
            className={`flex md:flex-row flex-col md:items-center justify-between md:gap-0 gap-3 py-[15px] ${containerWidth} mx-auto`}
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
                    className="flex items-center gap-1.5 px-3 h-[38px] text-sm font-medium border border-[#D1D5DB] rounded-lg bg-white text-[#374151] hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <HiOutlineEllipsisVertical className="w-4 h-4" />
                    {intl.formatMessage({ id: "settings.more" })}
                  </button>
                }
              >
                {(close) => (
                  <>
                    {numericClientId ? (
                      <button
                        type="button"
                        onClick={() => {
                          navigate(`/quotes/new?client_id=${numericClientId}`);
                          close();
                        }}
                        className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                      >
                        {intl.formatMessage({ id: "quotes.newQuote" })}
                      </button>
                    ) : null}
                    {client?.statusKey !== 2 ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            numericClientId &&
                            !canArchiveClientData?.can_archive
                          ) {
                            setShowClientJobsConfirm(true);
                            close();
                          } else {
                            setShowArchiveConfirm(true);
                            close();
                          }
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
                            close();
                          }
                        }}
                      >
                        {intl.formatMessage({ id: "client.list.unarchive" })}
                      </button>
                    )}
                    {hasDestroy && (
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
                    )}
                  </>
                )}
              </DropdownMenu>
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col items-center">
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
              <ClientTabs jobsPrefill={jobsPrefill} />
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
              <FinanceAccountPanel
                balance={client?.balance}
                lifetimeValue={client?.lifetime_value}
              />
              {client?.custom_fields?.length ? (
                <ViewCustomFields fields={client.custom_fields} />
              ) : null}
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
        title={deleteClientModalTitle}
        message={undefined}
        maxWidth={
          isDeleteImpactLoading || clientDeleteLines.length > 0
            ? "480px"
            : "400px"
        }
        onConfirm={handleClientDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setDeleteLineAck({ ...initialDeleteLineAck });
          setShowDeleteAckWarning(false);
        }}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteConfirmButton",
        })}
        confirmDisabled={
          isDeleteImpactLoading || deleteClientMutation.isPending
        }
        children={
          <>
            <p className="text-sm text-label break-words mb-2">
              {intl.formatMessage({
                id: "client.details.deleteConfirmBodyBefore",
              })}
              <b>{clientNameForDelete}</b>
              {intl.formatMessage({
                id: "client.details.deleteConfirmBodyAfter",
              })}
            </p>
            {isDeleteImpactLoading ? (
              <ClientDeleteModalSkeleton />
            ) : clientDeleteLines.length > 0 ? (
              <div className="flex flex-col gap-3">
                {showDeleteAckWarning && (
                  <div className="flex items-center gap-1 text-sm text-[#B91C1C] bg-[#FEE2E2] p-2 rounded-md">
                    <div
                      className="box-border flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#B91C1C]"
                      aria-hidden
                    >
                      <IoIosInformationCircle className="h-3.5 w-3.5 text-white" />
                    </div>
                    {intl.formatMessage({
                      id: "jobs.detail.deleteJobInfoConfirm",
                    })}
                  </div>
                )}
                <p className="m-0 text-sm text-[#374151]">
                  {intl.formatMessage({
                    id: "client.details.deleteAlsoDelete",
                  })}
                </p>
                {clientDeleteLines.map((line) => (
                  <SyncfusionCheckbox
                    key={line.key}
                    checked={deleteLineAck[line.key]}
                    label={line.label}
                    change={(checked) => {
                      setDeleteLineAck((prev) => {
                        const next = { ...prev, [line.key]: checked };
                        if (
                          clientDeleteLines.every((l) => next[l.key] === true)
                        ) {
                          setShowDeleteAckWarning(false);
                        }
                        return next;
                      });
                    }}
                  />
                ))}
              </div>
            ) : undefined}
          </>
        }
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

      <DeleteConfirmationModal
        isOpen={showClientJobsConfirm}
        title={intl.formatMessage({ id: "client.list.archiveConfirmTitle" })}
        children={
          <div className="flex flex-col gap-2">
            <p className="text-sm text-[#374151]">
              {intl.formatMessage({ id: "client.list.archiveWarningMessage" })}
            </p>
            <ul className="list-disc list-inside">
              <li className="text-sm text-[#374151] px-3 ">
                {intl.formatMessage({
                  id: "client.list.archiveWarningMessageJob",
                })}
              </li>
            </ul>
          </div>
        }
        onConfirm={() => setShowClientJobsConfirm(false)}
        onClose={() => setShowClientJobsConfirm(false)}
        cancelLabel={""}
        confirmLabel={intl.formatMessage({
          id: "ok",
        })}
      />
    </div>
  );
}
