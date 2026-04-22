import { useCallback, useState } from "react";
import { useIntl } from "react-intl";
import {
  DeleteConfirmationModal,
  ListPagePrimaryActionButton,
} from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import { VisitModal } from "./AddVisit";
import { VisitListCard } from "./VisitListCard";
import { createEmptyVisit, type VisitRecord } from "./types";
import {
  useDeleteVisit,
  useCreateVisit,
  useUpdateVisit,
  useUpdateVisitStatus,
  useGetVisit,
} from "@/services/jobs-service";
import { IoInformationCircle } from "react-icons/io5";

function Skeleton() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="h-[120px] animate-pulse rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]"
        />
      ))}
    </div>
  );
}

export interface ViewVisitsListProps {
  jobId: string;
  visits?: unknown[];
  isLoading?: boolean;
  teamMemberOptions?: { value: string; text: string }[];
}

export function ViewVisitsList({
  jobId,
  // visits = [],
  isLoading = false,
  teamMemberOptions = [],
}: ViewVisitsListProps) {
  const visits: VisitRecord[] = [];
  // const visits: any = [
  //   {
  //     id: "1",
  //     title: "Visit 1",
  //     instructions: "Instructions 1",
  //     assigned_team_member_ids: [
  //       {
  //         id: "1",
  //         name: "John Doe",
  //         email: "john.doe@example.com",
  //       },
  //       {
  //         id: "2",
  //         name: "Jane Doe",
  //         email: "jane.doe@example.com",
  //       },
  //     ],
  //     scheduleLater: false,
  //     startDate: "2026-01-01",
  //     endDate: "2026-01-01",
  //     anytime: false,
  //     startTime: "10:00",
  //     endTime: "11:00",
  //     repeated: false,
  //     repeatEvery: "1",
  //     repeatMode: "daily",
  //     "ends-after": "1",
  //     "ends-at": "2026-01-01",
  //     isCompleted: false,
  //     completedAt: null,
  //   },
  //   {
  //     id: "2",
  //     title: "Visit 2",
  //     instructions: "Instructions 2",
  //     assigned_team_member_ids: [],
  //     scheduleLater: false,
  //     startDate: "2026-01-01",
  //     endDate: "2026-01-01",
  //     anytime: false,
  //   },
  // ];
  const intl = useIntl();
  const [activeVisit, setActiveVisit] = useState<VisitRecord | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);

  const locale = intl.locale.startsWith("ar") ? "ar" : "en";
  const createVisit = useCreateVisit(jobId);
  const updateVisit = useUpdateVisit(jobId);
  const deleteVisit = useDeleteVisit(jobId);
  const updateVisitStatus = useUpdateVisitStatus(jobId);
  const getVisit = useGetVisit(jobId, editingVisitId || "");

  const handleCreateVisit = useCallback(
    (visit: VisitRecord) => {
      createVisit.mutate(visit);
    },
    [createVisit],
  );

  const handleUpdateVisit = useCallback(
    (visit: VisitRecord) => {
      updateVisit.mutate({ visitId: visit.id || "", data: visit });
    },
    [updateVisit],
  );

  const handleUpdateVisitStatus = useCallback(
    (visitId: string, status: number) => {
      updateVisitStatus.mutate(
        { visitId, status },
        {
          onSuccess: () => {
            if (status === 1) {
              toast.success(
                intl.formatMessage({ id: "jobs.visits.toastCompleted" }),
              );
            } else if (status === 0) {
              toast.success(
                intl.formatMessage({ id: "jobs.visits.toastIncomplete" }),
              );
            }
          },
        },
      );
    },
    [updateVisitStatus, intl],
  );

  const openEditModal = useCallback((visit: VisitRecord) => {
    setEditingVisitId(visit.id || "");
    getVisit.refetch();
  }, []);

  const openAddModal = useCallback(() => {
    setActiveVisit(createEmptyVisit());
  }, []);

  const closeModal = useCallback(() => {
    setActiveVisit(null);
    setEditingVisitId(null);
  }, []);

  const saveVisit = useCallback(
    (nextVisit: VisitRecord) => {
      if (editingVisitId) {
        handleUpdateVisit(nextVisit);
      } else {
        handleCreateVisit(nextVisit);
      }
    },
    [editingVisitId, handleCreateVisit, handleUpdateVisit],
  );

  const handleDelete = useCallback((id: string) => {
    setPendingDeleteId(id);
  }, []);

  const confirmDelete = useCallback(() => {
    const id = pendingDeleteId;
    if (!id) return;
    setPendingDeleteId(null);
    deleteVisit.mutate(id);
  }, [deleteVisit, pendingDeleteId]);

  const cancelDelete = useCallback(() => setPendingDeleteId(null), []);

  const updateCompletion = useCallback(
    (visitId: string, completed: boolean) => {
      handleUpdateVisitStatus(visitId, completed ? 1 : 0);
    },
    [handleUpdateVisitStatus],
  );

  const content = isLoading ? (
    <Skeleton />
  ) : visits.length === 0 ? (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-6 py-12 text-center">
      <p className="text-sm text-[#6B7280]">
        {intl.formatMessage({ id: "jobs.visits.empty" })}
      </p>
    </div>
  ) : (
    <>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {(visits as VisitRecord[]).map((visit) => (
          <li key={visit.id}>
            <VisitListCard
              visit={visit}
              intl={intl}
              locale={locale}
              onOpen={() => {}}
              onEdit={() => openEditModal(visit)}
              onDelete={() => handleDelete(visit.id || "")}
              onMarkComplete={() => updateCompletion(visit.id || "", true)}
              onMarkIncomplete={() => updateCompletion(visit.id || "", false)}
            />
          </li>
        ))}
      </ul>
    </>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-start gap-3 pb-1">
        <ListPagePrimaryActionButton
          label={intl.formatMessage({ id: "jobs.visits.addNew" })}
          onClick={openAddModal}
        />
        <ListPagePrimaryActionButton
          label={intl.formatMessage({ id: "jobs.visits.editAllVisits" })}
          onClick={() => {}}
          showIcon={false}
        />
      </div>
      {visits.length === 0 && (
        <div className="flex  items-start justify-start gap-3 rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-3 py-3">
          <IoInformationCircle className="text-sm text-[#111827] h-6 w-6 shrink-0" />
          <div className="flex flex-col items-start justify-start gap-1">
            <div className="flex items-start justify-start gap-1">
              <p className="text-sm text-[#111827] font-medium">
                {intl.formatMessage({ id: "jobs.visits.firstVisitDate" })} :
              </p>
              <p className="text-sm text-[#6B7280]">21/1/1222</p>
            </div>
            <div className="flex items-start justify-start gap-1">
              <p className="text-sm text-[#111827] font-medium">
                {intl.formatMessage({ id: "jobs.visits.lastVisitDate" })} :
              </p>
              <p className="text-sm text-[#6B7280]">21/1/1222</p>
            </div>
            <div className="flex items-start justify-start gap-1">
              <p className="text-sm text-[#111827] font-medium">
                {intl.formatMessage({ id: "jobs.visits.repeatedEvery" })} :
              </p>
              <p className="text-sm text-[#6B7280]">1</p>
            </div>
          </div>
        </div>
      )}
      {content}

      <VisitModal
        isOpen={activeVisit != null}
        visit={activeVisit}
        teamMemberOptions={teamMemberOptions}
        onClose={closeModal}
        onSubmit={saveVisit}
      />

      <DeleteConfirmationModal
        isOpen={pendingDeleteId != null}
        title={intl.formatMessage({ id: "jobs.visits.deleteTitle" })}
        message={intl.formatMessage({ id: "jobs.visits.deleteConfirm" })}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        cancelLabel={intl.formatMessage({ id: "cancel" })}
        confirmLabel={intl.formatMessage({ id: "jobs.visits.deleteOk" })}
      />
    </div>
  );
}
