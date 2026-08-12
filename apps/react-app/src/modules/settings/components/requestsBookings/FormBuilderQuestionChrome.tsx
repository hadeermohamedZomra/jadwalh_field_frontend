import { useId, useLayoutEffect, useRef, type FocusEvent, type MouseEvent } from "react";
import { useIntl } from "react-intl";
import { FormLabel, SyncfusionInput } from "@jadwalh-field/ui";
import {
  AddressFieldKey,
  resolveAddressFieldEntries,
  type AddressFieldKeyValue,
} from "./form-builder-address-settings";

export function AreaDimensionFields({
  inputDisabled,
  unitPlaceholder,
}: {
  inputDisabled: boolean;
  unitPlaceholder?: string;
}) {
  const intl = useIntl();
  const ph = (id: string) => intl.formatMessage({ id });

  return (
    <>
      <SyncfusionInput
        fullWidth
        disabled={inputDisabled}
        type="number"
        label={intl.formatMessage({ id: "settings.requestsBookings.preview.areaLength" })}
        placeholder="0"
      />
      <SyncfusionInput
        fullWidth
        disabled={inputDisabled}
        type="number"
        label={intl.formatMessage({ id: "settings.requestsBookings.preview.areaWidth" })}
        placeholder="0"
      />
      <SyncfusionInput
        fullWidth
        disabled={inputDisabled}
        label={intl.formatMessage({ id: "settings.requestsBookings.preview.areaUnit" })}
        placeholder={
          unitPlaceholder ?? ph("settings.requestsBookings.preview.areaUnitPlaceholder")
        }
      />
    </>
  );
}

export function FormBuilderAddressPreviewFields({
  inputDisabled,
  settings,
}: {
  inputDisabled: boolean;
  settings?: unknown;
}) {
  const intl = useIntl();
  const placeholder = (id: string) => intl.formatMessage({ id });
  const fieldEntries = resolveAddressFieldEntries(settings);

  const placeholderKeyByField: Record<AddressFieldKeyValue, string> = {
    [AddressFieldKey.ShortAddress]:
      "settings.requestsBookings.preview.shortAddressPlaceholder",
    [AddressFieldKey.Street]:
      "settings.requestsBookings.preview.streetPlaceholder",
    [AddressFieldKey.Unit]:
      "settings.requestsBookings.preview.addressUnitPlaceholder",
    [AddressFieldKey.City]:
      "settings.requestsBookings.preview.cityPlaceholder",
    [AddressFieldKey.Province]:
      "settings.requestsBookings.preview.provincePlaceholder",
    [AddressFieldKey.PostalCode]:
      "settings.requestsBookings.preview.postalPlaceholder",
  };

  const fieldKeys = fieldEntries.map((entry) => entry.key);

  const renderField = (key: AddressFieldKeyValue) => {
    const entry = fieldEntries.find((item) => item.key === key);
    // Labels come from API field data / field slug — never frontend palette copy.
    const inputTitle = entry?.label?.trim() || key;
    return (
      <SyncfusionInput
        key={key}
        fullWidth
        disabled={inputDisabled}
        label={inputTitle}
        placeholder={placeholder(placeholderKeyByField[key])}
      />
    );
  };

  const blockKeys = fieldKeys.filter(
    (k) =>
      k !== AddressFieldKey.City &&
      k !== AddressFieldKey.Province &&
      k !== AddressFieldKey.PostalCode,
  );
  const cityKey = fieldKeys.includes(AddressFieldKey.City);
  const provinceKey = fieldKeys.includes(AddressFieldKey.Province);
  const postalKey = fieldKeys.includes(AddressFieldKey.PostalCode);

  return (
    <div className="flex flex-col gap-3">
      {blockKeys.map(renderField)}
      {cityKey || provinceKey ? (
        <div
          className={`grid grid-cols-1 gap-3 ${
            cityKey && provinceKey ? "@sm:grid-cols-2" : ""
          }`}
        >
          {cityKey ? renderField(AddressFieldKey.City) : null}
          {provinceKey ? renderField(AddressFieldKey.Province) : null}
        </div>
      ) : null}
      {postalKey ? renderField(AddressFieldKey.PostalCode) : null}
    </div>
  );
}

export function QuestionTitleHeading({ title }: { title: string }) {
  if (!title) return null;
  return <p className="text-sm font-medium text-[#374151] mb-3">{title}</p>;
}

export function QuestionTitleEditor({
  value,
  onChange,
  endAdornment,
  autoSelect = false,
  autoSelectToken = 0,
  onAutoSelectConsumed,
}: {
  value: string;
  onChange: (value: string) => void;
  endAdornment?: React.ReactNode;
  /** When true, focus the input and select its text (e.g. on drop). */
  autoSelect?: boolean;
  /** Bumps when a new select is requested for an already-focused question. */
  autoSelectToken?: number;
  onAutoSelectConsumed?: () => void;
}) {
  const intl = useIntl();
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const keepSelectionRef = useRef(false);
  const label = intl.formatMessage({
    id: "settings.requestsBookings.questionTitleLabel",
  });

  useLayoutEffect(() => {
    if (!autoSelect) return;
    let cancelled = false;
    keepSelectionRef.current = true;

    const selectInput = (): boolean => {
      const input = inputRef.current;
      if (!input) return false;
      input.focus({ preventScroll: true });
      input.select();
      try {
        input.setSelectionRange(0, input.value.length);
      } catch {
        // ignore
      }
      return true;
    };

    // Trailing mouseup after drag-drop clears native text selection; block it.
    const onMouseUpCapture = (event: MouseEvent) => {
      if (!keepSelectionRef.current) return;
      event.preventDefault();
      selectInput();
    };
    document.addEventListener("mouseup", onMouseUpCapture, true);
    document.addEventListener("pointerup", onMouseUpCapture, true);

    selectInput();
    const timeouts = [0, 30, 80, 160, 280, 450].map((ms) =>
      window.setTimeout(() => {
        if (!cancelled) selectInput();
      }, ms),
    );

    const done = window.setTimeout(() => {
      keepSelectionRef.current = false;
      document.removeEventListener("mouseup", onMouseUpCapture, true);
      document.removeEventListener("pointerup", onMouseUpCapture, true);
      if (!cancelled) onAutoSelectConsumed?.();
    }, 500);

    return () => {
      cancelled = true;
      keepSelectionRef.current = false;
      timeouts.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(done);
      document.removeEventListener("mouseup", onMouseUpCapture, true);
      document.removeEventListener("pointerup", onMouseUpCapture, true);
    };
  }, [autoSelect, autoSelectToken, onAutoSelectConsumed]);

  const handleMouseUp = (event: MouseEvent<HTMLInputElement>) => {
    if (!keepSelectionRef.current) return;
    event.preventDefault();
    event.currentTarget.select();
  };

  const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
    if (!keepSelectionRef.current && !autoSelect) return;
    event.currentTarget.select();
  };

  const input = (
    <input
      ref={inputRef}
      id={inputId}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onMouseUp={handleMouseUp}
      onFocus={handleFocus}
      data-question-title-input=""
      className="box-border h-[38px] w-full rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 text-sm text-[#374151] outline-none shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] focus:border-[#060606] focus:bg-white"
    />
  );

  if (endAdornment) {
    return (
      <div className="flex w-full flex-row items-center gap-2">
        <FormLabel htmlFor={inputId} className="shrink-0">
          {label}
        </FormLabel>
        <div className="min-w-0 flex-1">{input}</div>
        {endAdornment}
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col">
      <FormLabel htmlFor={inputId}>{label}</FormLabel>
      {input}
    </div>
  );
}
