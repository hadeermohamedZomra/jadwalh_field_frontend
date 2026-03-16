import { useCallback, useState } from "react";
import { useIntl } from "react-intl";
import { HiOutlinePencil } from "react-icons/hi2";
import type { ScheduleAssessment, ScheduleTeamMember } from "../../types";
import { AssessmentCompletedModal } from "./AssessmentCompletedModal";
import { useUpdateRequestStatus } from "@/services/request-service";
import { useParams } from "react-router-dom";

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

function TeamMemberAvatar({ member }: { member: ScheduleTeamMember }) {
  const bg = avatarColor(member.name);
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white text-xs font-semibold select-none"
        style={{ backgroundColor: bg }}
      >
        {initials(member.name)}
      </div>
      <span className="text-sm text-foreground">{member.name}</span>
    </div>
  );
}

interface ScheduleCardProps {
  assessments: ScheduleAssessment[];
}

export function ScheduleCard({ assessments }: ScheduleCardProps) {
  if (!assessments.length) return null;

  return (
    <div className="flex flex-col gap-4">
      {assessments.map((assessment) => (
        <AssessmentBlock key={assessment.id} assessment={assessment} />
      ))}
    </div>
  );
}

function AssessmentBlock({ assessment }: { assessment: ScheduleAssessment }) {
  const intl = useIntl();
  const [modalOpen, setModalOpen] = useState(false);
  const { mutate: updateRequestStatus } = useUpdateRequestStatus();
  const { requestId } = useParams();

  const handleUpdateRequestStatus = useCallback((status: number) => {
    updateRequestStatus({
      requestId: requestId ?? "",
      status,
    });
  }, [requestId]);


  return (
    <>
      <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29 px-5 py-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-base font-bold text-foreground">
            {assessment.title}
          </h3>
          <button
            type="button"
            className="text-[#6B7280] hover:text-foreground transition-colors bg-transparent border-none cursor-pointer p-0"
            aria-label="Edit assessment"
          >
            <HiOutlinePencil className="w-5 h-5" />
          </button>
        </div>

        {/* Instructions */}
        {assessment.instructions && (
          <div className="mb-4">
            <p className="text-xs text-[#6B7280] mb-1">
              {intl.formatMessage({
                id: "requests.details.schedule.instructions",
              })}
            </p>
            <p className="text-sm text-foreground">{assessment.instructions}</p>
          </div>
        )}

        <div className="border-t-[0.5px] border-[#3C3C434A]/29 mb-4" />

        {/* Three-column grid */}
        <div className="grid grid-cols-3 gap-4">
          {/* Schedule column */}
          <div className="flex flex-col gap-2">
            <p className="text-xs text-[#6B7280]">
              {intl.formatMessage({ id: "requests.details.schedule.schedule" })}
            </p>
            <p className="text-sm font-medium text-foreground">
              {assessment.scheduledAt}
            </p>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={assessment.isCompleted || assessment.isArchived}
                onChange={() => {
                  if (!assessment.isCompleted && !assessment.isArchived) {
                    setModalOpen(true);
                  } else {
                    handleUpdateRequestStatus(7);
                  }
                }}
                className="w-4 h-4 rounded border-[#D1D5DB] accent-foreground"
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
            <div className="flex flex-col gap-1.5">
              {assessment.teamMembers.map((member) => (
                <TeamMemberAvatar key={member.id} member={member} />
              ))}
            </div>
            {assessment.teamReminderText && (
              <p className="text-xs italic text-[#6B7280] mt-1">
                {assessment.teamReminderText}
              </p>
            )}
          </div>

          {/* Assessment Reminder column */}
          <div className="flex flex-col gap-2">
            <p className="text-xs text-[#6B7280]">
              {intl.formatMessage({
                id: "requests.details.schedule.assessmentReminder",
              })}
            </p>
            <div className="flex flex-col gap-1">
              {assessment.clientReminders.map((reminder, i) => (
                <p key={i} className="text-sm text-foreground">
                  {reminder}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>

      <AssessmentCompletedModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onArchive={() => {
          handleUpdateRequestStatus(1);
          setModalOpen(false);
        }}
        onLeaveAsCompleted={() => {
          handleUpdateRequestStatus(2);
          setModalOpen(false);
        }}
      />
    </>
  );
}
