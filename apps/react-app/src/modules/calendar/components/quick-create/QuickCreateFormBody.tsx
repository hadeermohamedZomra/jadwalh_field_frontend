import { useIntl } from "react-intl";
import { ClientAddressSearch } from "./fields/ClientAddressSearch";
import { InstructionsField } from "./fields/InstructionsField";
import { LineItemsField } from "./fields/LineItemsField";
import { AssignField } from "./fields/AssignField";
import { SchedulingField } from "./fields/SchedulingField";
import type { QuickCreateFormState, QuickCreateLineItem, QuickCreateSchedule } from "./types";

interface QuickCreateFormBodyProps {
  state: QuickCreateFormState;
  validationError: boolean;
  onClientChange: (
    clientId: string,
    propertyId: string,
    clientName: string,
    propertyText: string,
  ) => void;
  onTitleChange: (value: string) => void;
  onToggleInstructions: () => void;
  onInstructionsChange: (value: string) => void;
  onAddLineItem: (item: QuickCreateLineItem) => void;
  onRemoveLineItem: (id: string) => void;
  onAssignChange: (ids: string[]) => void;
  onScheduleChange: (patch: Partial<QuickCreateSchedule>) => void;
  onScheduleReset: () => void;
  onOpenAddClient: () => void;
  onOpenAddProperty: () => void;
}

export function QuickCreateFormBody({
  state,
  validationError,
  onClientChange,
  onTitleChange,
  onToggleInstructions,
  onInstructionsChange,
  onAddLineItem,
  onRemoveLineItem,
  onAssignChange,
  onScheduleChange,
  onScheduleReset,
  onOpenAddClient,
  onOpenAddProperty,
}: QuickCreateFormBodyProps) {
  const { formatMessage } = useIntl();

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
          onOpenAddClient={onOpenAddClient}
          onOpenAddProperty={onOpenAddProperty}
          error={validationError && !state.clientId}
        />
        {validationError && !state.clientId && (
          <p className="mt-1 text-xs text-red-600">
            {formatMessage({ id: "calendar.quickCreate.clientRequired" })}
          </p>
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
          className="h-[38px] w-full rounded border border-[#D1D5DB] bg-[#F3F4F6] px-3 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#4F46E5] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
        />
      </div>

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
      />
    </div>
  );
}
