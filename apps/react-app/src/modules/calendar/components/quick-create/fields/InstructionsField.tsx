import { useIntl } from "react-intl";

interface InstructionsFieldProps {
  visible: boolean;
  value: string;
  onToggle: () => void;
  onChange: (value: string) => void;
}

const MAX_LENGTH = 100;

export function InstructionsField({
  visible,
  value,
  onToggle,
  onChange,
}: InstructionsFieldProps) {
  const { formatMessage } = useIntl();

  if (!visible) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-1 rounded px-2 py-1 text-sm font-medium text-[#374151] hover:bg-gray-100 transition-colors"
      >
        <span className="text-base leading-none">+</span>
        {formatMessage({ id: "calendar.quickCreate.addInstructions" })}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-[#374151]">
          {formatMessage({ id: "calendar.quickCreate.instructions" })}
        </label>
        <span className="text-xs text-[#6B7280]">
          {value.length}/{MAX_LENGTH}
        </span>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={MAX_LENGTH}
        rows={3}
        placeholder={formatMessage({ id: "calendar.quickCreate.instructionsPlaceholder" })}
        className="w-full resize-none rounded border border-[#D1D5DB] bg-[#F3F4F6] px-3 py-2 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#4F46E5] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
      />
    </div>
  );
}
