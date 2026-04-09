import { useCallback, useState } from "react";
import { useIntl } from "react-intl";
// import { HiOutlinePencil } from "react-icons/hi2";
import type { ScheduleAssessment, ScheduleTeamMember } from "../../types";
import { AssessmentCompletedModal } from "./AssessmentCompletedModal";
import { useUpdateRequestStatus } from "@/services/request-service";
import { useNavigate, useParams } from "react-router-dom";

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
  const className =
    "w-7 h-7 rounded-full shrink-0 border border-[#E5E7EB] object-cover";
  if (member.imageUrl) {
    return (
      <img
        src={member.imageUrl}
        alt=""
        aria-label={member.name}
        className={className}
      />
    );
  }
  return (
    <div
      className={`${className} flex items-center justify-center text-white text-xs font-semibold select-none`}
      style={{ backgroundColor: bg }}
      title={member.name}
      role="img"
      aria-label={member.name}
    >
      {initials(member.name)}
    </div>
  );
}

interface ScheduleCardProps {
  assessments: ScheduleAssessment[];
}

export function ScheduleCard({ assessments }: ScheduleCardProps) {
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
      />
    </div>
  );
}

function AssessmentBlock({
  assessment,
}: {
  assessment: ScheduleAssessment;
  onEditVisit: () => void;
}) {
  const intl = useIntl();
  const [modalOpen, setModalOpen] = useState(false);
  const { mutate: updateRequestStatus } = useUpdateRequestStatus();
  const { requestId } = useParams();
  const navigate = useNavigate();

  const handleUpdateRequestStatus = useCallback(
    (status?: number) => {
      updateRequestStatus({
        requestId: requestId ?? "",
        status,
      });
    },
    [requestId, updateRequestStatus],
  );

  const handleConvertToJob = () => {
    if (!requestId) return;
    navigate(`/requests/${requestId}/edit?convert=job`);
  };

  const handleConvertToQuote = () => {
    if (!requestId) return;
    navigate(`/requests/${requestId}/edit?convert=quote`);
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
            <p className="text-xs text-[#6B7280]">
              {intl.formatMessage({ id: "requests.details.schedule.schedule" })}
            </p>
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
                checked={assessment.isCompleted || assessment.isArchived}
                onChange={() => {
                  if (!assessment.isCompleted && !assessment.isArchived) {
                    setModalOpen(true);
                  } else {
                    handleUpdateRequestStatus(undefined);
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
        onConvertToJob={handleConvertToJob}
        onConvertToQuote={handleConvertToQuote}
      />
    </>
  );
}
