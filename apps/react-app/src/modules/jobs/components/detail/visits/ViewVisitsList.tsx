import { useCallback, useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { DeleteConfirmationModal, ListPagePrimaryActionButton } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import { getProfileData } from "@/store/profile.slice";
import { VisitModal } from "./addVisit";
import { VisitListCard } from "./VisitListCard";
import { createEmptyVisit, type VisitRecord } from "./types";
import { normalizeVisit, sortVisits } from "./visitListUtils";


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
  visits?: unknown[];
  isLoading?: boolean;
  onVisitsChange?: (visits: VisitRecord[]) => void;
  teamMemberOptions?: { value: string; text: string }[];
}

export function ViewVisitsList({
  // visits = [],
  isLoading = false,
  onVisitsChange,
  teamMemberOptions = [],
}: ViewVisitsListProps) {
  const visits : any = [
    {
      id: "1",
      title: "Visit 1",
      instructions: "Instructions 1",
      assign_to: [{
        id: "1",
        name: "John Doe",
        email: "john.doe@example.com",
      },{
        id: "2",
        name: "Jane Doe",
        email: "jane.doe@example.com",
      }],
      scheduleLater: false,
      startDate: "2026-01-01",
      endDate: "2026-01-01",
      anytime: false,
      startTime: "10:00",
      endTime: "11:00",
      repeated: false,
      repeatEvery: "1",
      repeatMode: "daily",
      "ends-after": "1",
      "ends-at": "2026-01-01",
      isCompleted: false,
      completedAt: null,
    },
    {
      id: "2",
      title: "Visit 2",
      instructions: "Instructions 2",
      assign_to: [],
      scheduleLater: false,
      startDate: "2026-01-01",
      endDate: "2026-01-01",
      anytime: false,
    },
  ]
  const intl = useIntl();
  const [activeVisit, setActiveVisit] = useState<VisitRecord | null>(null);
  const [modalMode, setModalMode] = useState<"view" | "edit" | "add">("view");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const locale = intl.locale.startsWith("ar") ? "ar" : "en";
  const profileData = useSelector(getProfileData) as {
    regional_settings?: { date_format?: string; time_format?: string };
  };

  const normalizedFromProps = useMemo(
    () => visits.map((v: any, i: number) => normalizeVisit(v, i)).sort(sortVisits),
    [visits],
  );

  useEffect(() => {
    if (normalizedFromProps.length > 0) {
      onVisitsChange?.(normalizedFromProps);
    }
  }, [normalizedFromProps, onVisitsChange]);


  const openViewModal = useCallback((visit: VisitRecord) => {
    setActiveVisit(visit);
    setModalMode("view");
  }, []);

  const openEditModal = useCallback((visit: VisitRecord) => {
    setActiveVisit(visit);
    setModalMode("edit");
  }, []);

  const openAddModal = useCallback(() => {
    setActiveVisit(createEmptyVisit());
    setModalMode("add");
  }, []);

  const closeModal = useCallback(() => {
    setActiveVisit(null);
    setModalMode("view");
  }, []);

  const saveVisit = useCallback(
    (nextVisit: VisitRecord) => {
      onVisitsChange?.([nextVisit, ...(visits as VisitRecord[])]);
      closeModal();
    },
    [closeModal, onVisitsChange, visits],
  );

  const handleDelete = useCallback((id: string) => {
    setPendingDeleteId(id);
  }, []);

  const confirmDelete = useCallback(() => {
    const id = pendingDeleteId;
    if (!id) return;
    setPendingDeleteId(null);
    onVisitsChange?.([...(visits as VisitRecord[]).filter((item) => item.id !== id)]);
    setActiveVisit((v) => (v?.id === id ? null : v));
  }, [onVisitsChange, pendingDeleteId]);

  const cancelDelete = useCallback(() => setPendingDeleteId(null), []);

  const updateCompletion = useCallback(
    (visitId: string, completed: boolean) => {
      onVisitsChange?.([...(visits as VisitRecord[]).map((visit) => {
        if (visit.id !== visitId) return visit;
        return { ...visit, isCompleted: completed };
      })]);
      toast.success(
        intl.formatMessage({
          id: completed ? "jobs.visits.toastCompleted" : "jobs.visits.toastIncomplete",
        }),
      );
    },
    [intl, onVisitsChange],
  );

  const dateFormat = profileData?.regional_settings?.date_format;
  const timeFormat = profileData?.regional_settings?.time_format;

  const content = isLoading ? (
    <Skeleton />
  ) : visits.length === 0 ? (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-6 py-12 text-center">
      <p className="text-sm text-[#6B7280]">{intl.formatMessage({ id: "jobs.visits.empty" })}</p>
      <div className="mt-4">
        <ListPagePrimaryActionButton  
          label={intl.formatMessage({ id: "jobs.visits.addNew" })}
          onClick={openAddModal}
        />
      </div>
    </div>
  ) : (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <ListPagePrimaryActionButton
          label={intl.formatMessage({ id: "jobs.visits.addNew" })}
          onClick={openAddModal}
        />
      </div>

      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {(visits as VisitRecord[]).map((visit) => (
          <li key={visit.id}>
            <VisitListCard
              visit={visit}
              intl={intl}
              locale={locale}
              dateFormat={dateFormat}
              timeFormat={timeFormat}
              onOpen={() => openViewModal(visit)}
              onEdit={() => openEditModal(visit)}
              onDelete={() => handleDelete(visit.id)}
              onMarkComplete={() => updateCompletion(visit.id, true)}
              onMarkIncomplete={() => updateCompletion(visit.id, false)}
            />
          </li>
        ))}
      </ul>
    </>
  );

  return (
    <div className="flex flex-col gap-3">
      {content}

      <VisitModal
        isOpen={activeVisit != null}
        mode={modalMode}
        visit={activeVisit}
        teamMemberOptions={teamMemberOptions}
        onClose={closeModal}
        onSubmit={saveVisit}
        onSwitchToEdit={() => setModalMode("edit")}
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
