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
import { mapVisitShowApiToRecord } from "./visitListUtils";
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
  visits?: VisitRow[];
  isLoading?: boolean;
  teamMemberOptions?: { value: string; text: string }[];
  summary?: Record<string, unknown>;
  hideActions?: boolean;
}

export function ViewVisitsList({
  jobId,
  visits = [],
  isLoading = false,
  teamMemberOptions = [],
  summary = {},
  hideActions = false,
}: ViewVisitsListProps) {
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
  /** Bumped on every add/edit open so VisitModal remounts with a fresh react-hook-form instance. */
  const [visitFormSession, setVisitFormSession] = useState(0);

  const locale = intl.locale.startsWith("ar") ? "ar" : "en";
  const createVisit = useCreateVisit(jobId);
  const updateVisit = useUpdateVisit(jobId);
  const isCreateOrUpdateVisitLoading =
    createVisit.isPending || updateVisit.isPending ; 
  const deleteVisit = useDeleteVisit(jobId);
  const updateVisitStatus = useUpdateVisitStatus(jobId);
  const getVisit = useGetVisit(jobId, editingVisitId ?? "", {
    enabled: Boolean(jobId) && Boolean(editingVisitId),
  });

  /** Once per (job, visit) edit; avoids resetting parent `visit` on every `getVisit.data` ref, which re-renders the modal. */
  const lastHydratedEditKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!editingVisitId) {
      lastHydratedEditKeyRef.current = null;
      return;
    }
    if (!getVisit.isSuccess || getVisit.data == null) return;
    const k = `${jobId}:${editingVisitId}`;
    if (lastHydratedEditKeyRef.current === k) return;
    const data = getVisit.data as { id?: unknown };
    if (String(data?.id) !== String(editingVisitId)) {
      // Avoid one frame of stale data from a previous view query while the key updates.
      return;
    }
    lastHydratedEditKeyRef.current = k;
    setActiveVisit(mapVisitShowApiToRecord(getVisit.data));
  }, [editingVisitId, jobId, getVisit.isSuccess, getVisit.data]);

  useEffect(() => {
    if (!editingVisitId || !getVisit.isError) return;
    toast.error(
      intl.formatMessage({
        id: "jobs.visits.loadVisitError",
        defaultMessage: "Could not load this visit. Try again.",
      }),
    );
    setEditingVisitId(null);
    setActiveVisit(null);
  }, [editingVisitId, getVisit.isError, intl]);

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
            setEditingVisitId(null);
          },
        },
      );
    },
    [updateVisit],
  );

  const handleUpdateVisitStatus = useCallback(
    (visitId: string, status: number | undefined) => {
      updateVisitStatus.mutate(
        { visitId, status: status },
        {
          onSuccess: () => {
            if (status === 5) {

              toast.success(
                intl.formatMessage({ id: "jobs.visits.toastCompleted" }),
              );
            } else {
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
    const idStr = visit.id?.toString() || "";
    if (!idStr) return;
    setVisitFormSession((n) => n + 1);
    setActiveVisit(null);
    setEditingVisitId(idStr);
  }, []);

  const openAddModal = useCallback(() => {
    setVisitFormSession((n) => n + 1);
    setEditingVisitId(null);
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
    (visitId: string, status: number | undefined) => {
      handleUpdateVisitStatus(visitId, status);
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
        <p className="text-sm text-[#6B7280]">
          {summary?.first_visit_date
            ? (summary?.first_visit_date as string)
            : "_"}
        </p>
      </div>
      <div className="flex items-start justify-start gap-1">
        <p className="text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "jobs.visits.lastVisitDate" })} :
        </p>
        <p className="text-sm text-[#6B7280]">
          {summary?.last_visit_date
            ? (summary?.last_visit_date as string)
            : "_"}
        </p>
      </div>
      {Boolean(summary?.repeats_every) && (
        <div className="flex items-start justify-start gap-1">
          <p className="text-sm font-medium text-[#111827]">
            {intl.formatMessage({ id: "jobs.visits.repeatedEvery" })} :
          </p>
          <p className="text-sm text-[#6B7280]">
            {String(summary?.repeats_every ?? "")}
          </p>
        </div>
      )}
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
        {visits.map((visit: VisitRow) => (
          <li key={visit.id?.toString()}>
            <VisitListCard
              visit={visit as VisitRow}
              intl={intl}
              locale={locale}
              hideActions={hideActions}
              onOpen={() => {}}
              onEdit={() => openEditModal(visit)}
              onDelete={() => handleDelete(visit.id?.toString() || "")}
              onMarkComplete={() =>
                updateCompletion(visit.id?.toString() || "", 5)
              }
              onMarkIncomplete={() =>
                updateCompletion(visit.id?.toString() || "", undefined)
              }
            />
          </li>
        ))}
      </ul>
    </>
  );

  return (
    <div className="flex flex-col gap-3">
      {!hideActions && (
      <div className="flex flex-wrap flex-unwrap items-center justify-start gap-2 pb-1">
        <ListPagePrimaryActionButton
          label={intl.formatMessage({ id: "jobs.visits.addNew" })}
          onClick={openAddModal}
        />
        <ListPagePrimaryActionButton
          label={intl.formatMessage({ id: "jobs.visits.editAllVisits" })}
          onClick={() => {}}
          showIcon={false}
        />
        {visits.length > 1 && (
          <div
            ref={infoTooltipWrapRef}
            className="relative inline-flex shrink-0"
          >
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
        )}
      </div>
      )}
      {content}

      <VisitModal
        key={visitFormSession}
        formInstanceKey={visitFormSession}
        isOpen={activeVisit != null || editingVisitId != null}
        visit={activeVisit}
        isEditingVisit={editingVisitId != null}
        editingVisitId={editingVisitId}
        teamMemberOptions={teamMemberOptions}
        onClose={closeModal}
        onSubmit={saveVisit}
        isFetching={
          isLoading ||
          (editingVisitId != null &&
            (getVisit.isPending || getVisit.isFetching))
        }
        isSubmitting={isCreateOrUpdateVisitLoading}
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
