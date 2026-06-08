import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router-dom";
import {
  DeleteConfirmationModal,
  ListPagePrimaryActionButton,
  FilterSelect,
} from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import { VisitModal } from "./AddVisit";
import { VisitDetailsModal } from "./VisitDetailsModal";
import { VisitListCard } from "./VisitListCard";
import { createEmptyVisit, type VisitRecord, type VisitRow } from "./types";
import { mapVisitShowApiToRecord } from "./visitListUtils";
import { visitJobIdForApi } from "./visitJobId";
import {
  useDeleteVisit,
  useCreateVisit,
  useUpdateVisit,
  useUpdateVisitStatus,
  useUpdateJobStatus,
  VISIT_COMPLETED_STATUS_ID,
  type JobDetailApiResponse,
  useGetVisitShow,
} from "@/services/jobs-service";
import { isJobClosedFromDetail } from "@/modules/jobs/components/detail/jobDetailHeaderActions";
import { IoInformationCircle } from "react-icons/io5";
import { EditAllVisitsScheduleModal } from "./EditAllVisitsScheduleModal";
import {
  getVisitsStatusFilterOptions,
  JobsStatusEnum,
} from "@/modules/jobs/jobs-list-filters";
import { FinalVisitCompletedModal } from "./FinalVisitCompletedModal";
import { queryClient } from "@/lib/query-client";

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
  /** Job view payload (schedule tab) — used to prefill bulk “Edit all visits”. */
  jobDetailRaw?: JobDetailApiResponse;
  /**
   * When `true` (default), `jobId` is the parent job and is used as fallback for visit API routes
   * if a row has no `job` / `job_id`. Set `false` for client/property visit lists where `jobId` is not a job id.
   */
  listJobIdIsVisitParentJob?: boolean;
  visits?: VisitRow[];
  isLoading?: boolean;
  teamMemberOptions?: { value: string; text: string }[];
  summary?: Record<string, unknown>;
  hideActions?: boolean;
  /**
   * When `onStatusFilterChange` is set, status is controlled (e.g. parent syncs URL and refetches).
   * Otherwise the list keeps an internal filter value (no URL / same data as parent).
   */
  statusFilter?: string;
  onStatusFilterChange?: (value: string) => void;
  moduleName: string;
}

export function ViewVisitsList({
  jobId,
  jobDetailRaw,
  listJobIdIsVisitParentJob = true,
  visits = [],
  isLoading = false,
  teamMemberOptions = [],
  summary = {},
  hideActions = false,
  statusFilter: statusFilterProp,
  onStatusFilterChange,
  moduleName,
}: ViewVisitsListProps) {
  const intl = useIntl();
  const infoTooltipId = useId();
  const [localStatusFilter, setLocalStatusFilter] = useState("");
  const statusFilterControlled = onStatusFilterChange != null;
  const statusFilter = statusFilterControlled
    ? (statusFilterProp ?? "")
    : localStatusFilter;
  const setStatusFilter = statusFilterControlled
    ? onStatusFilterChange
    : setLocalStatusFilter;
  const [activeVisit, setActiveVisit] = useState<VisitRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    visitId: string;
    jobId: string;
  } | null>(null);
  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [editingVisitJobId, setEditingVisitJobId] = useState<string | null>(
    null,
  );
  const [detailsOpen, setDetailsOpen] = useState<{
    visitId: string;
    jobId: string;
  } | null>(null);
  /** Bumped on every add/edit open so VisitModal remounts with a fresh react-hook-form instance. */
  const [visitFormSession, setVisitFormSession] = useState(0);
  const [editAllVisitsOpen, setEditAllVisitsOpen] = useState(false);
  /** After completing the last incomplete visit on a job, prompt for job status / next step. */
  const [finalVisitJobId, setFinalVisitJobId] = useState<string | null>(null);
  const statusOptions = useMemo(
    () => getVisitsStatusFilterOptions(intl),
    [intl],
  );

  const locale = intl.locale.startsWith("ar") ? "ar" : "en";
  const teamMembersForBulk = useMemo(
    () =>
      teamMemberOptions.map((o) => ({
        id: String(o.value),
        name: String(o.text ?? o.value),
      })),
    [teamMemberOptions],
  );
  const createVisit = useCreateVisit(jobId);
  const visitsListClientId = listJobIdIsVisitParentJob ? undefined : jobId;
  const updateVisit = useUpdateVisit(editingVisitJobId ?? jobId, moduleName, {
    visitsListClientId,
  });
  const isCreateOrUpdateVisitLoading =
    createVisit.isPending || updateVisit.isPending;
  const deleteVisit = useDeleteVisit(jobId, {
    moduleName,
    visitsListClientId,
  });
  const updateVisitStatus = useUpdateVisitStatus(jobId, {
    visitsListClientId,
    visitsListKind:
      visitsListClientId == null
        ? undefined
        : ((moduleName === "property" ? "property" : "client") as
            | "client"
            | "property"),
  });
  const updateJobStatusMutation = useUpdateJobStatus();
  const editVisitQuery = useGetVisitShow(
    editingVisitJobId ?? "",
    editingVisitId ?? "",
    {
      enabled: Boolean(editingVisitJobId) && Boolean(editingVisitId),
    },
  );

  const isJobClosed = isJobClosedFromDetail(
    jobDetailRaw as Record<string, unknown> | undefined,
    jobDetailRaw?.status_key ?? undefined,
    jobDetailRaw?.status_value ?? undefined,
  );

  /** Once per (job, visit) edit; avoids resetting parent `visit` on every `getVisit.data` ref, which re-renders the modal. */
  const lastHydratedEditKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!editingVisitId) {
      lastHydratedEditKeyRef.current = null;
      return;
    }
    if (!editVisitQuery.isSuccess || editVisitQuery.data == null) return;
    const k = `${editingVisitJobId}:${editingVisitId}`;
    if (lastHydratedEditKeyRef.current === k) return;
    const data = editVisitQuery.data as { id?: unknown };
    if (String(data?.id) !== String(editingVisitId)) {
      // Avoid one frame of stale data from a previous view query while the key updates.
      return;
    }
    lastHydratedEditKeyRef.current = k;
    setActiveVisit(mapVisitShowApiToRecord(editVisitQuery.data));
  }, [
    editingVisitId,
    editingVisitJobId,
    editVisitQuery.isSuccess,
    editVisitQuery.data,
  ]);

  useEffect(() => {
    if (!editingVisitId || !editVisitQuery.isError) return;
    toast.error(
      intl.formatMessage({
        id: "jobs.visits.loadVisitError",
        defaultMessage: "Could not load this visit. Try again.",
      }),
    );
    setEditingVisitId(null);
    setEditingVisitJobId(null);
    setActiveVisit(null);
  }, [editingVisitId, editVisitQuery.isError, intl]);

  const handleCreateVisit = useCallback(
    (visit: VisitRecord) => {
      createVisit.mutate(visit, {
        onSuccess: () => {
          setActiveVisit(null);
          toast.success(intl.formatMessage({ id: "savedSuccessfully" }));
          queryClient.invalidateQueries({ queryKey: ["jobs", "view", jobId] });
        },
      });
    },
    [createVisit, intl],
  );

  const handleUpdateVisit = useCallback(
    (visit: VisitRecord) => {
      updateVisit.mutate(
        { visitId: visit.id || "", data: visit },
        {
          onSuccess: () => {
            setActiveVisit(null);
            setEditingVisitId(null);
            setEditingVisitJobId(null);
            toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
            queryClient.invalidateQueries({ queryKey: ["jobs", "view", jobId] });

          },
        },
      );
    },
    [updateVisit, intl],
  );

  const resolveVisitJobId = useCallback(
    (visit: VisitRow) =>
      visitJobIdForApi(visit, jobId, listJobIdIsVisitParentJob),
    [jobId, listJobIdIsVisitParentJob],
  );

  const handleUpdateVisitStatus = useCallback(
    (
      visitId: string,
      jobIdForApi: string,
      status: number | undefined,
      options?: { onSuccess?: () => void },
    ) => {
      updateVisitStatus.mutate(
        { visitId, jobId: jobIdForApi, status: status },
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
            options?.onSuccess?.();
          },
        },
      );
    },
    [updateVisitStatus, intl],
  );

  const beginEditVisit = useCallback(
    (visitIdStr: string, jobIdForApi: string) => {
      if (!visitIdStr || !jobIdForApi) return;
      setVisitFormSession((n) => n + 1);
      setActiveVisit(null);
      setEditingVisitJobId(jobIdForApi);
      setEditingVisitId(visitIdStr);
    },
    [],
  );

  const openEditModal = useCallback(
    (visit: VisitRow) => {
      const jid = visitJobIdForApi(visit, jobId, listJobIdIsVisitParentJob);
      if (!jid) {
        toast.error(intl.formatMessage({ id: "visits.details.missingJobId" }));
        return;
      }
      beginEditVisit(visit.id?.toString() || "", jid);
    },
    [jobId, listJobIdIsVisitParentJob, intl, beginEditVisit],
  );

  const openAddModal = useCallback(() => {
    setVisitFormSession((n) => n + 1);
    setEditingVisitId(null);
    setEditingVisitJobId(null);
    setActiveVisit(createEmptyVisit());
  }, []);

  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get("addVisit") !== "1") return;
    openAddModal();
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("addVisit");
        return next;
      },
      { replace: true },
    );
  }, [openAddModal, searchParams, setSearchParams]);

  const closeModal = useCallback(() => {
    setActiveVisit(null);
    setEditingVisitId(null);
    setEditingVisitJobId(null);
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

  const handleDelete = useCallback(
    (visit: VisitRow) => {
      const jid = resolveVisitJobId(visit);
      if (!jid) {
        toast.error(intl.formatMessage({ id: "visits.details.missingJobId" }));
        return;
      }
      setPendingDelete({ visitId: visit.id?.toString() || "", jobId: jid });
    },
    [intl, resolveVisitJobId],
  );

  const confirmDelete = useCallback(() => {
    const pending = pendingDelete;
    if (!pending) return;
    setPendingDelete(null);
    deleteVisit.mutate(
      { visitId: pending.visitId, jobId: pending.jobId },
      {
        onSuccess: () => {
          setDetailsOpen((cur) =>
            cur?.visitId === pending.visitId ? null : cur,
          );
          toast.success(intl.formatMessage({ id: "deletedSuccessfully" }));
          queryClient.invalidateQueries({ queryKey: ["jobs", "view", jobId] });
        },
      },
    );
  }, [deleteVisit, pendingDelete, intl]);

  const cancelDelete = useCallback(() => setPendingDelete(null), []);

  const updateCompletion = useCallback(
    (visit: VisitRow, status: number | undefined) => {
      const jid = resolveVisitJobId(visit);
      if (!jid) {
        toast.error(intl.formatMessage({ id: "visits.details.missingJobId" }));
        return;
      }
      handleUpdateVisitStatus(visit.id?.toString() || "", jid, status);
    },
    [handleUpdateVisitStatus, intl, resolveVisitJobId],
  );

  const isVisitIncomplete = useCallback((v: VisitRow) => {
    const k = Number(v.status_key);
    return !Number.isFinite(k) || k !== VISIT_COMPLETED_STATUS_ID;
  }, []);

  const isLastIncompleteVisit = useCallback(
    (visit: VisitRow) => {
      const incomplete = visits.filter(isVisitIncomplete);
      return (
        incomplete.length === 1 &&
        String(incomplete[0]?.id) === String(visit.id)
      );
    },
    [visits, isVisitIncomplete],
  );

  const handleMarkCompleteClick = useCallback(
    (visit: VisitRow) => {
      if (!listJobIdIsVisitParentJob) {
        updateCompletion(visit, VISIT_COMPLETED_STATUS_ID);
        return;
      }
      if (!isLastIncompleteVisit(visit)) {
        updateCompletion(visit, VISIT_COMPLETED_STATUS_ID);
        return;
      }
      const jid = resolveVisitJobId(visit);
      if (!jid) {
        toast.error(intl.formatMessage({ id: "visits.details.missingJobId" }));
        return;
      }
      handleUpdateVisitStatus(
        visit.id?.toString() || "",
        jid,
        VISIT_COMPLETED_STATUS_ID,
        {
          onSuccess: () => {
            setFinalVisitJobId(jid);
          },
        },
      );
    },
    [
      listJobIdIsVisitParentJob,
      isLastIncompleteVisit,
      updateCompletion,
      resolveVisitJobId,
      intl,
      handleUpdateVisitStatus,
    ],
  );

  const handleFinalVisitChoice = useCallback(
    (choice: "close" | "schedule" | "actionRequired") => {
      if (!finalVisitJobId) return;
      const jid = finalVisitJobId;
      const status = (
        choice === "close"
          ? JobsStatusEnum["Requires Invoices"]
          : choice === "actionRequired" || choice === "schedule"
            ? JobsStatusEnum["Action Required"]
            : JobsStatusEnum.Active
      ) as number;

      updateJobStatusMutation.mutate(
        { jobId: jid, status: status as number },
        {
          onSuccess: () => {
            setFinalVisitJobId(null);
            toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
            if (choice === "schedule") {
              openAddModal();
            }
          },
          onError: () => {
            toast.error(
              intl.formatMessage({
                id: "jobs.visits.finalVisitModal.jobStatusError",
                defaultMessage: "Could not update job status. Try again.",
              }),
            );
          },
        },
      );
    },
    [finalVisitJobId, updateJobStatusMutation, intl, openAddModal],
  );

  const [infoTooltipOpen, setInfoTooltipOpen] = useState(false);
  const [infoTooltipStyle, setInfoTooltipStyle] =
    useState<CSSProperties | null>(null);
  const infoTooltipWrapRef = useRef<HTMLDivElement | null>(null);
  const infoTooltipButtonRef = useRef<HTMLButtonElement | null>(null);
  const infoTooltipPanelRef = useRef<HTMLDivElement | null>(null);
  const infoTooltipLeaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const updateInfoTooltipPosition = useCallback(() => {
    const btn = infoTooltipButtonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const pad = 12;
    const minW = 220;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxW = Math.min(vw - pad * 2, 22 * 16);
    const maxH = Math.min(vh * 0.45, 288);
    /** Slight overlap with the icon so pointer can reach the panel without crossing “dead” space. */
    const top = rect.top + 6;
    const left = Math.max(pad, Math.min(rect.left, vw - pad - minW));
    setInfoTooltipStyle({
      position: "fixed",
      top,
      left,
      transform: "translateY(-100%)",
      maxWidth: maxW,
      maxHeight: maxH,
      minWidth: minW,
      zIndex: 10000,
      overflowY: "auto",
      overflowX: "hidden",
      boxSizing: "border-box",
      padding: 12,
    });
  }, []);

  const infoTooltip = (
    <div className="flex flex-col items-start justify-start gap-1 text-start">
      <div className="flex min-w-0 max-w-full flex-wrap items-start justify-start gap-1">
        <p className="shrink-0 text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "jobs.visits.firstVisitDate" })} :
        </p>
        <p className="min-w-0 break-words text-sm text-[#6B7280]">
          {summary?.first_visit_date
            ? (summary?.first_visit_date as string)
            : "_"}
        </p>
      </div>
      <div className="flex min-w-0 max-w-full flex-wrap items-start justify-start gap-1">
        <p className="shrink-0 text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "jobs.visits.lastVisitDate" })} :
        </p>
        <p className="min-w-0 break-words text-sm text-[#6B7280]">
          {summary?.last_visit_date
            ? (summary?.last_visit_date as string)
            : "_"}
        </p>
      </div>
      {Boolean(summary?.repeats_every) && (
        <div className="flex min-w-0 max-w-full flex-wrap items-start justify-start gap-1">
          <p className="shrink-0 text-sm font-medium text-[#111827]">
            {intl.formatMessage({ id: "jobs.visits.repeatedEvery" })} :
          </p>
          <p className="min-w-0 break-words text-sm text-[#6B7280]">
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

  useLayoutEffect(() => {
    if (!infoTooltipOpen) {
      setInfoTooltipStyle(null);
      return;
    }
    updateInfoTooltipPosition();
    const onReposition = () => {
      updateInfoTooltipPosition();
    };
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
  }, [infoTooltipOpen, updateInfoTooltipPosition, summary]);

  useEffect(() => {
    if (!infoTooltipOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const t = event.target as Node;
      if (
        infoTooltipWrapRef.current?.contains(t) ||
        infoTooltipPanelRef.current?.contains(t)
      ) {
        return;
      }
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
              isJobClosed={isJobClosed}
              onOpen={() => {
                const jid = resolveVisitJobId(visit);
                if (!jid) {
                  toast.error(
                    intl.formatMessage({ id: "visits.details.missingJobId" }),
                  );
                  return;
                }
                setDetailsOpen({
                  visitId: visit.id?.toString() || "",
                  jobId: jid,
                });
              }}
              onEdit={() => openEditModal(visit)}
              onDelete={() => handleDelete(visit)}
              onMarkComplete={() => handleMarkCompleteClick(visit)}
              onMarkIncomplete={() => updateCompletion(visit, undefined)}
            />
          </li>
        ))}
      </ul>
    </>
  );

  const showStatusFilter = statusFilterControlled;
  const showJobActions = !hideActions;

  return (
    <div className="flex flex-col gap-3">
      {(showStatusFilter || showJobActions) && (
        <div className="flex flex-wrap flex-unwrap items-center justify-start gap-2 overflow-visible pb-1">
          <FilterSelect
            options={statusOptions}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            placeholder={intl.formatMessage({ id: "jobs.status" })}
            className="h-[30px]"
            dropdownMinWidth="114px"
          />
          {showJobActions && !isJobClosed ? (
            <>
              <ListPagePrimaryActionButton
                label={intl.formatMessage({ id: "jobs.visits.addNew" })}
                onClick={openAddModal}
              />
              <ListPagePrimaryActionButton
                label={intl.formatMessage({ id: "jobs.visits.editAllVisits" })}
                onClick={() => setEditAllVisitsOpen(true)}
                showIcon={false}
                disabled={!jobDetailRaw}
              />
              {visits.length > 1 && (
                <div
                  ref={infoTooltipWrapRef}
                  className="relative z-30 inline-flex shrink-0 overflow-visible"
                >
                  <button
                    ref={infoTooltipButtonRef}
                    type="button"
                    className="shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0.5 text-gray-400 hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)] focus-visible:ring-offset-2"
                    aria-label={intl.formatMessage({
                      id: "jobs.visits.summaryInfoAria",
                    })}
                    aria-expanded={infoTooltipOpen}
                    aria-describedby={
                      infoTooltipOpen ? infoTooltipId : undefined
                    }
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
                    <IoInformationCircle
                      size={20}
                      aria-hidden
                      color="#111827"
                    />
                  </button>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}
      {content}

      <VisitDetailsModal
        isOpen={detailsOpen != null}
        onClose={() => setDetailsOpen(null)}
        jobId={detailsOpen?.jobId ?? ""}
        visitId={detailsOpen?.visitId ?? null}
        isJobClosed={isJobClosed}
        listJobIdIsVisitParentJob={listJobIdIsVisitParentJob}
        jobVisitsForCompletionCheck={visits}
        onLastIncompleteVisitCompleted={
          listJobIdIsVisitParentJob
            ? (jid) => {
                setFinalVisitJobId(jid);
                setDetailsOpen(null);
              }
            : undefined
        }
        visitsListInvalidate={
          visitsListClientId == null
            ? undefined
            : {
                clientId: visitsListClientId,
                kind: (moduleName === "property" ? "property" : "client") as
                  | "client"
                  | "property",
              }
        }
        onRequestEdit={({ visitId, jobId: jId }) => {
          setDetailsOpen(null);
          beginEditVisit(visitId, jId);
        }}
      />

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
            (editVisitQuery.isPending || editVisitQuery.isFetching))
        }
        isSubmitting={isCreateOrUpdateVisitLoading}
      />

      {listJobIdIsVisitParentJob && (
        <EditAllVisitsScheduleModal
          isOpen={editAllVisitsOpen}
          onClose={() => setEditAllVisitsOpen(false)}
          jobId={jobId}
          jobDetailRaw={jobDetailRaw}
          teamMembers={teamMembersForBulk}
        />
      )}

      {listJobIdIsVisitParentJob && (
        <FinalVisitCompletedModal
          isOpen={finalVisitJobId != null}
          intl={intl}
          isBusy={updateJobStatusMutation.isPending}
          onClose={() => setFinalVisitJobId(null)}
          onCloseJob={() => handleFinalVisitChoice("close")}
          onScheduleNewVisit={() => handleFinalVisitChoice("schedule")}
          onLeaveActionRequired={() => handleFinalVisitChoice("actionRequired")}
        />
      )}

      <DeleteConfirmationModal
        isOpen={pendingDelete != null}
        title={intl.formatMessage({ id: "jobs.visits.deleteTitle" })}
        message={intl.formatMessage({ id: "jobs.visits.deleteConfirm" })}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        cancelLabel={intl.formatMessage({ id: "settings.cancel" })}
        confirmLabel={intl.formatMessage({ id: "jobs.visits.deleteOk" })}
      />

      {infoTooltipOpen &&
        infoTooltipStyle &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={infoTooltipPanelRef}
            id={infoTooltipId}
            role="tooltip"
            dir={locale === "ar" ? "rtl" : "ltr"}
            style={infoTooltipStyle}
            onPointerEnter={showInfoTooltip}
            onPointerLeave={scheduleHideInfoTooltip}
            className="overscroll-contain rounded-lg border border-[#E5E7EB] bg-white text-start shadow-lg transition-opacity"
          >
            {infoTooltip}
          </div>,
          document.body,
        )}
    </div>
  );
}
