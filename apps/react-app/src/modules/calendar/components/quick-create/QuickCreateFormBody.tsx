import { useIntl } from "react-intl";
import { ClientAddressSearch } from "./fields/ClientAddressSearch";
import { InstructionsField } from "./fields/InstructionsField";
import { LineItemsField } from "./fields/LineItemsField";
import { AssignField } from "./fields/AssignField";
import { SchedulingField } from "./fields/SchedulingField";
import { JobNumberField } from "./fields/JobNumberField";
import type { QuickCreateFormState, QuickCreateLineItem, QuickCreateSchedule } from "./types";
import type { QuickCreateScheduleErrors } from "./validateQuickCreateSchedule";

interface QuickCreateFormBodyProps {
  state: QuickCreateFormState;
  validationError: boolean;
  jobNumberError?: boolean;
  jobNumberErrorMessage?: string;
  scheduleErrors?: QuickCreateScheduleErrors;
  onClientChange: (
    clientId: string,
    propertyId: string,
    clientName: string,
    propertyText: string,
  ) => void;
  onTitleChange: (value: string) => void;
  onJobNumberChange: (value: string) => void;
  onToggleInstructions: () => void;
  onInstructionsChange: (value: string) => void;
  onAddLineItem: (item: QuickCreateLineItem) => void;
  onRemoveLineItem: (id: string) => void;
  onAssignChange: (ids: string[]) => void;
  onScheduleChange: (patch: Partial<QuickCreateSchedule>) => void;
  onScheduleReset: () => void;
  /** Opens the client chooser popup (always). */
  onOpenChooser: () => void;
}

export function QuickCreateFormBody({
  state,
  validationError,
  jobNumberError = false,
  jobNumberErrorMessage,
  scheduleErrors,
  onClientChange,
  onTitleChange,
  onJobNumberChange,
  onToggleInstructions,
  onInstructionsChange,
  onAddLineItem,
  onRemoveLineItem,
  onAssignChange,
  onScheduleChange,
  onScheduleReset,
  onOpenChooser,
}: QuickCreateFormBodyProps) {
  const { formatMessage } = useIntl();

  const missingClient = validationError && !state.clientId;
  const missingAddress = validationError && state.clientId && !state.propertyId;
  const hasFieldError = missingClient || missingAddress;

  const errorMessage = missingClient
    ? formatMessage({ id: "calendar.quickCreate.clientAddressRequired" })
    : missingAddress
    ? formatMessage({ id: "calendar.quickCreate.addressMissing" })
    : undefined;

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Client / Address */}
      <div>
        <ClientAddressSearch
          clientId={state.clientId}
          propertyId={state.propertyId}
          clientName={state.clientName}
          propertyText={state.propertyText}
          onChange={onClientChange}
          onOpenChooser={onOpenChooser}
          error={Boolean(hasFieldError)}
        />
        {errorMessage && (
          <p className="mt-1 text-xs text-red-600">{errorMessage}</p>
        )}
      </div>

      {/* Title */}
      <div>
        <input
          type="text"
          value={state.title}
          onChange={(e) => onTitleChange(e.target.value)}
          maxLength={100}
          placeholder={formatMessage({ id: "calendar.quickCreate.titlePlaceholder" })}
          className="h-[38px] w-full rounded border border-[#D1D5DB] bg-[#F3F4F6] px-3 text-sm text-foreground placeholder-[#9CA3AF] focus:border-[#4F46E5] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
        />
      </div>

      {state.mode === "job" ? (
        <JobNumberField
          value={state.jobNumber}
          onChange={onJobNumberChange}
          error={jobNumberError}
          errorMessage={jobNumberErrorMessage}
        />
      ) : null}

      {/* Instructions */}
      <InstructionsField
        visible={state.showInstructions}
        value={state.instructions}
        onToggle={onToggleInstructions}
        onChange={onInstructionsChange}
      />

      {/* Line items */}
      <LineItemsField
        lineItems={state.lineItems}
        onAdd={onAddLineItem}
        onRemove={onRemoveLineItem}
      />

      {/* Assign */}
      <AssignField
        assignedUserIds={state.assignedUserIds}
        onChange={onAssignChange}
      />

      {/* Scheduling */}
      <SchedulingField
        schedule={state.schedule}
        onChange={onScheduleChange}
        onReset={onScheduleReset}
        startDateError={scheduleErrors?.startDate}
        startTimeError={scheduleErrors?.startTime}
        endTimeError={scheduleErrors?.endTime}
      />
    </div>
  );
}
