import { useIntl } from "react-intl";

function digitsOnlyJobNumber(raw: string): string {
  return raw.replace(/\D/g, "");
}

interface JobNumberFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  errorMessage?: string;
}

export function JobNumberField({
  value,
  onChange,
  error = false,
  errorMessage,
}: JobNumberFieldProps) {
  const { formatMessage, locale } = useIntl();
  const isRtl = locale === "ar";
  const digits = digitsOnlyJobNumber(value);

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor="qc-job-number"
        className="text-sm font-medium text-[#374151]"
      >
        {formatMessage({ id: "jobs.form.jobNumber" })}
      </label>
      <div
        className={`relative flex h-[38px] w-full items-stretch rounded border bg-[#F3F4F6] ${
          error
            ? "border-red-500"
            : "border-[#D1D5DB] focus-within:border-[#4F46E5] focus-within:ring-1 focus-within:ring-[#4F46E5]"
        }`}
      >
        <span className="flex shrink-0 items-center ps-3 text-sm font-medium text-foreground select-none">
          #
        </span>
        <input
          id="qc-job-number"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={digits}
          onChange={(e) => onChange(digitsOnlyJobNumber(e.target.value))}
          placeholder={formatMessage({
            id: "jobs.form.jobNumberDigitsPlaceholder",
          })}
          className={`min-w-0 flex-1 border-0 bg-transparent py-0 text-sm text-foreground outline-none placeholder:text-[#9CA3AF] focus:ring-0 ${
            isRtl ? "text-right pe-3 ps-2" : "text-left ps-2 pe-3"
          }`}
          aria-invalid={error || undefined}
        />
      </div>
      {errorMessage ? (
        <p className="mt-1 text-xs text-red-600">{errorMessage}</p>
      ) : null}
    </div>
  );
}
