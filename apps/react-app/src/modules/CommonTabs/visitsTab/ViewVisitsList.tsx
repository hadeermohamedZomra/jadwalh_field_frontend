import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useIntl } from "react-intl";
import {
  DeleteConfirmationModal,
  ListPagePrimaryActionButton,
} from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import { VisitModal } from "./AddVisit";
import { VisitListCard } from "./VisitListCard";
import { createEmptyVisit, type VisitRecord, type VisitRow } from "./types";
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
  const visits: VisitRow[] = [
    {
      id: 1,
      start_date: null,
      start_time: null,
      status_key: 3,
      status_value: "Unscheduled",
      completed_at: null,
      users: [
        {
          id: "1",
          name: "John Doe",
        },
        {
          id: "2",
          name: "Jane Doe",
        },
      ],
    },
    {
      id: 2,
      start_date: "2026-01-01",
      start_time: "10:00",
      status_key: 4,
      status_value: "overdue",
      completed_at: null,
      users: [],
    },
  ];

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
      createVisit.mutate(visit, {
        onSuccess: () => {
          setActiveVisit(null);
        },
      });
    },
    [createVisit],
  );

  const handleUpdateVisit = useCallback(
    (visit: VisitRecord) => {
      updateVisit.mutate(
        { visitId: visit.id || "", data: visit },
        {
          onSuccess: () => {
            setActiveVisit(null);
          },
        },
      );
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

  const openEditModal = useCallback((visit: VisitRow) => {
    setEditingVisitId(visit.id?.toString() || "");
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

  const infoTooltipId = useId();
  const [infoTooltipOpen, setInfoTooltipOpen] = useState(false);
  const infoTooltipWrapRef = useRef<HTMLDivElement | null>(null);
  const infoTooltipLeaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const infoTooltip = (
    <div className="flex flex-col items-start justify-start gap-1 text-start">
      <div className="flex items-start justify-start gap-1">
        <p className="text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "jobs.visits.firstVisitDate" })} :
        </p>
        <p className="text-sm text-[#6B7280]">21/1/1222</p>
      </div>
      <div className="flex items-start justify-start gap-1">
        <p className="text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "jobs.visits.lastVisitDate" })} :
        </p>
        <p className="text-sm text-[#6B7280]">21/1/1222</p>
      </div>
      <div className="flex items-start justify-start gap-1">
        <p className="text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "jobs.visits.repeatedEvery" })} :
        </p>
        <p className="text-sm text-[#6B7280]">1</p>
      </div>
    </div>
  );

  const clearInfoTooltipLeaveTimer = () => {
    if (infoTooltipLeaveTimerRef.current) {
      clearTimeout(infoTooltipLeaveTimerRef.current);
      infoTooltipLeaveTimerRef.current = null;
    }
  };

  const showInfoTooltip = useCallback(() => {
    clearInfoTooltipLeaveTimer();
    setInfoTooltipOpen(true);
  }, []);

  const scheduleHideInfoTooltip = useCallback(() => {
    clearInfoTooltipLeaveTimer();
    infoTooltipLeaveTimerRef.current = setTimeout(() => {
      setInfoTooltipOpen(false);
      infoTooltipLeaveTimerRef.current = null;
    }, 200);
  }, []);

  useEffect(
    () => () => {
      clearInfoTooltipLeaveTimer();
    },
    [],
  );

  useEffect(() => {
    if (!infoTooltipOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (infoTooltipWrapRef.current?.contains(event.target as Node)) return;
      setInfoTooltipOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setInfoTooltipOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [infoTooltipOpen]);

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
        {visits.map((visit) => (
          <li key={visit.id}>
            <VisitListCard
              visit={visit}
              intl={intl}
              locale={locale}
              onOpen={() => {}}
              onEdit={() => openEditModal(visit)}
              onDelete={() => handleDelete(visit.id?.toString() || "")}
              onMarkComplete={() =>
                updateCompletion(visit.id?.toString() || "", true)
              }
              onMarkIncomplete={() =>
                updateCompletion(visit.id?.toString() || "", false)
              }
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
        <div ref={infoTooltipWrapRef} className="relative inline-flex shrink-0">
          <button
            type="button"
            className="shrink-0 cursor-help rounded-lg border-0 bg-transparent p-0.5 text-gray-400 hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)] focus-visible:ring-offset-2"
            aria-label={intl.formatMessage({
              id: "jobs.visits.summaryInfoAria",
            })}
            aria-expanded={infoTooltipOpen}
            aria-describedby={infoTooltipOpen ? infoTooltipId : undefined}
            onPointerEnter={showInfoTooltip}
            onPointerLeave={scheduleHideInfoTooltip}
            onClick={() => {
              if (
                typeof matchMedia === "function" &&
                matchMedia("(hover: none)").matches
              ) {
                setInfoTooltipOpen((o) => !o);
              }
            }}
          >
            <IoInformationCircle size={20} aria-hidden color="#111827" />
          </button>
          <div
            id={infoTooltipId}
            role="tooltip"
            onPointerEnter={showInfoTooltip}
            onPointerLeave={scheduleHideInfoTooltip}
            className={`absolute start-0 top-full z-20 -mt-2.5 w-max min-w-[220px] max-w-[min(100vw-2rem,20rem)] rounded-lg border border-[#E5E7EB] bg-white pt-2.5 text-start shadow-lg transition-[opacity,visibility] ${
              infoTooltipOpen
                ? "visible pointer-events-auto opacity-100"
                : "invisible pointer-events-none opacity-0"
            }`}
          >
            <div className="p-3 pt-0">{infoTooltip}</div>
          </div>
        </div>
      </div>
      {content}

      <VisitModal
        isOpen={activeVisit != null}
        visit={activeVisit}
        teamMemberOptions={teamMemberOptions}
        onClose={closeModal}
        onSubmit={saveVisit}
        isFetching={isLoading}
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
