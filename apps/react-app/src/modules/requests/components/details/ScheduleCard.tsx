import { useCallback, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
// import { HiOutlinePencil } from "react-icons/hi2";
import type { ScheduleAssessment, ScheduleTeamMember } from "../../types";
import { AssessmentCompletedModal } from "./AssessmentCompletedModal";
import {
  useUpdateRequestStatus,
  useUpdateCompleteAssessment,
} from "@/services/request-service";
import { useNavigate, useParams } from "react-router-dom";
import { getProfileData } from "@/store/profile.slice";
import { useSelector } from "react-redux";
import { IoInformationCircle } from "react-icons/io5";
import { BlackTooltip } from "@jadwalh-field/ui";

const AVATAR_COLORS = [
  "#5B4CF5",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
];

function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/** Same footprint as schedule skeleton placeholder (`w-7 h-7`). */
function TeamMemberAvatar({ member }: { member: ScheduleTeamMember }) {
  const bg = avatarColor(member.name);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const className =
    "w-7 h-7 rounded-full shrink-0 border border-[#E5E7EB] object-cover";
  const tooltipId = `team-member-tooltip-${member.id}`;

  useEffect(() => {
    if (!isTooltipOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (triggerRef.current?.contains(event.target as Node)) return;
      setIsTooltipOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsTooltipOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isTooltipOpen]);

  if (member.imageUrl) {
    return (
      <button
        ref={triggerRef}
        type="button"
        aria-label={member.name}
        aria-describedby={isTooltipOpen ? tooltipId : undefined}
        className="relative inline-flex rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)] focus-visible:ring-offset-2"
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") setIsTooltipOpen(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch") setIsTooltipOpen(false);
        }}
        onFocus={() => setIsTooltipOpen(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsTooltipOpen(false);
          }
        }}
        onClick={() => setIsTooltipOpen(true)}
      >
        <img
          src={member.imageUrl}
          alt=""
          aria-hidden="true"
          className={className}
        />
        <span
          id={tooltipId}
          role="tooltip"
          className={`pointer-events-none absolute left-1/2 top-full z-10 mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs font-medium text-white shadow-sm transition-opacity ${
            isTooltipOpen ? "opacity-100" : "opacity-0"
          }`}
        >
          {member.name}
        </span>
      </button>
    );
  }
  return (
    <button
      ref={triggerRef}
      type="button"
      aria-label={member.name}
      aria-describedby={isTooltipOpen ? tooltipId : undefined}
      className="relative inline-flex rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)] focus-visible:ring-offset-2"
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") setIsTooltipOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") setIsTooltipOpen(false);
      }}
      onFocus={() => setIsTooltipOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsTooltipOpen(false);
        }
      }}
      onClick={() => setIsTooltipOpen(true)}
    >
      <div
        className={`${className} flex items-center justify-center text-white text-xs font-semibold select-none`}
        style={{ backgroundColor: bg }}
        aria-hidden="true"
      >
        {initials(member.name)}
      </div>
      <span
        id={tooltipId}
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 top-full z-10 mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs font-medium text-white shadow-sm transition-opacity ${
          isTooltipOpen ? "opacity-100" : "opacity-0"
        }`}
      >
        {member.name}
      </span>
    </button>
  );
}

interface ScheduleCardProps {
  assessments: ScheduleAssessment[];
  statusKey: number;
  isAssessmentCompleted: boolean;
}

export function ScheduleCard({
  assessments,
  statusKey,
  isAssessmentCompleted,
}: ScheduleCardProps) {
  if (!assessments.length) return null;
  const navigate = useNavigate();
  const { requestId } = useParams();

  const firstAssessment = assessments[0];

  const handleEditVisit = () => {
    if (!requestId) return;
    navigate(`/requests/${requestId}/edit`);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          {intl.formatMessage({ id: "requests.details.schedule.title" })}
        </h3>
        <button
          type="button"
          onClick={handleAddVisit}
          className="text-sm font-medium text-[var(--color-text-primary)] hover:opacity-80 transition-opacity bg-transparent border-none cursor-pointer"
        >
          {intl.formatMessage({ id: "addRequest.addVisit" })}
        </button>
      </div> */}
      <AssessmentBlock
        assessment={firstAssessment}
        onEditVisit={handleEditVisit}
        statusKey={statusKey}
        isAssessmentCompleted={isAssessmentCompleted}
      />
    </div>
  );
}

function AssessmentBlock({
  assessment,
  statusKey,
  isAssessmentCompleted,
}: {
  assessment: ScheduleAssessment;
  onEditVisit: () => void;
  statusKey: number;
  isAssessmentCompleted: boolean;
}) {
  const intl = useIntl();
  const profile = useSelector(getProfileData);
  const [modalOpen, setModalOpen] = useState(false);
  const [isChecked, setIsChecked] = useState(false);

  useEffect(() => {
    setIsChecked(isAssessmentCompleted);
  }, [isAssessmentCompleted]);

  const { mutate: updateRequestStatus } = useUpdateRequestStatus();
  const { mutate: updateCompleteAssessment } = useUpdateCompleteAssessment();

  const { requestId } = useParams();

  const handleUpdateRequestStatus = useCallback(
    (status?: number, isUnarchive?: number) => {
      updateRequestStatus({
        requestId: requestId ?? "",
        status,
        isUnarchive,
      });
    },
    [requestId, updateRequestStatus],
  );

  const handleCompleteAssessment = (value: boolean) => {
    updateCompleteAssessment({
      requestId: requestId ?? "",
      isChecked: value,
    });
  };

  return (
    <>
      <div className="bg-[#F9FAFB] w-full bg-white rounded-lg border-[0.5px] bg-blue-500 border-[#3C3C434A]">
        {/* Header */}
        <div className="bg-[#F9FAFB] rounded-t-lg">
          <div className="flex items-start justify-between  px-4 py-4">
            <h3 className="text-base font-bold text-foreground">
              {intl.formatMessage({ id: "addRequest.onSiteAssessment" })}
            </h3>
            {/* <button
            type="button"
            onClick={onEditVisit}
            className="text-[#6B7280] hover:text-foreground transition-colors bg-transparent border-none cursor-pointer p-0"
            aria-label="Edit assessment"
          >
            <HiOutlinePencil className="w-5 h-5" />
          </button> */}
          </div>
        </div>
        <div className="border-t-[0.5px] border-[#3C3C434A] px-4" />
        {/* Instruction (from assessments.instructions), above schedule / team */}

        {assessment.hasAssessment ? (
          <>
            <div className="pb-8 px-4 py-4  bg-[#F9FAFB]">
              <p className="text-xs text-[#6B7280] mb-1">
                {intl.formatMessage({
                  id: "requests.details.schedule.instruction",
                })}
              </p>
              <p
                className={
                  assessment.instructions?.trim()
                    ? "text-sm text-foreground"
                    : "text-sm italic text-[#6B7280]"
                }
              >
                {assessment.instructions?.trim()
                  ? assessment.instructions
                  : intl.formatMessage({
                      id: "requests.details.schedule.noInstruction",
                    })}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 px-4 py-4 bg-[#F9FAFB]">
              {/* Schedule column */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-start gap-2">
                  <p className="text-xs text-[#6B7280]">
                    {intl.formatMessage({
                      id: "requests.details.schedule.schedule",
                    })}
                  </p>
                  <BlackTooltip
                    text={intl.formatMessage(
                      { id: "addRequest.timezone" },
                      { timezone: profile?.regional_settings?.timezone ?? "" },
                    )}
                  >
                    <IoInformationCircle className="w-4 h-4 text-[#111827]" />
                  </BlackTooltip>
                </div>
                <p className="text-sm font-medium text-foreground">
                  {assessment.scheduledAt && assessment.scheduledAt !== null
                    ? assessment.scheduledAt
                    : assessment.startDate
                      ? `${assessment.startDate}`
                      : intl.formatMessage({
                          id: "requests.details.schedule.notScheduled",
                        })}
                </p>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => {
                      const value = e.target.checked;
                      setIsChecked(value);
                      handleCompleteAssessment(value);
                      if (statusKey === 3) {
                        return;
                      }
                      if (value) {
                        setModalOpen(true);
                      }
                    }}
                    className="w-4 h-4 rounded border-[#D1D5DB] accent-foreground cursor-pointer"
                  />
                  <span className="text-sm text-label">
                    {intl.formatMessage({
                      id: "requests.details.schedule.completeAssessment",
                    })}
                  </span>
                </label>
              </div>

              {/* Team column */}
              <div className="flex flex-col gap-2">
                <p className="text-xs text-[#6B7280]">
                  {intl.formatMessage({ id: "requests.details.schedule.team" })}
                </p>
                <div className="flex flex-col gap-2">
                  {assessment.teamMembers.length > 0 ? (
                    assessment.teamMembers.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center gap-2 min-w-0"
                      >
                        <TeamMemberAvatar member={member} />
                        <span
                          className="text-sm text-foreground truncate"
                          title={member.name}
                        >
                          {member.name}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-[#6B7280]">-</p>
                  )}
                </div>
                {assessment.teamReminderText && (
                  <p className="text-xs italic text-[#6B7280] mt-1">
                    {assessment.teamReminderText}
                  </p>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="pb-8 px-4 py-4  bg-[#F9FAFB] rounded-b-lg flex items-center justify-center">
            <p className="text-sm text-[#6B7280] text-center py-2">
              {intl.formatMessage({
                id: "requests.details.schedule.noAssessment",
              })}
            </p>
          </div>
        )}
      </div>

      <AssessmentCompletedModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onArchive={() => {
          handleUpdateRequestStatus(1, 0);
          setModalOpen(false);
        }}
        onLeaveAsCompleted={() => {
          if (statusKey === 1) return;
          handleUpdateRequestStatus(2, 0);
          setModalOpen(false);
        }}
      />
    </>
  );
}
