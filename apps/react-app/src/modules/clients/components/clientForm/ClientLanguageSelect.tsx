import { useLayoutEffect, useMemo } from "react";
import { useIntl } from "react-intl";
import {
  Controller,
  type Control,
  type ControllerRenderProps,
  type FieldErrors,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { FieldErrorMessage, SyncfusionSelect } from "@jadwalh-field/ui";
import { useGetEnums } from "@/services/global-service";
import {
  buildInvitationLanguageSelectOptions,
  getDefaultArabicLanguageKey,
  type InvitationLanguageOption,
} from "../../utils/clientLanguage";

type ClientLanguageSelectProps<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  errors: FieldErrors<T>;
  id?: string;
  repositionPopupOnOpen?: boolean;
  zIndex?: number;
  /** Must match the form default; synced into RHF when the field is empty. */
  defaultLanguageKey?: number;
};

function resolveLanguageFieldValue(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function ClientLanguageSelectField<T extends FieldValues>({
  field,
  errors,
  name,
  id,
  languageOptions,
  defaultLanguageKey,
  repositionPopupOnOpen,
  zIndex,
  formatMessage,
}: {
  field: ControllerRenderProps<T, Path<T>>;
  errors: FieldErrors<T>;
  name: Path<T>;
  id: string;
  languageOptions: InvitationLanguageOption[];
  defaultLanguageKey: number;
  repositionPopupOnOpen: boolean;
  zIndex: number;
  formatMessage: ReturnType<typeof useIntl>["formatMessage"];
}) {
  const resolvedValue =
    resolveLanguageFieldValue(field.value) ?? defaultLanguageKey;

  useLayoutEffect(() => {
    if (resolveLanguageFieldValue(field.value) != null) return;
    field.onChange(defaultLanguageKey);
  }, [defaultLanguageKey, field.value, field.onChange]);

  return (
    <div className="flex flex-col gap-1">
      <SyncfusionSelect
        id={id}
        label={formatMessage({ id: "addClient.defaultLanguage" })}
        placeholder={formatMessage({
          id: "addClient.defaultLanguagePlaceholder",
        })}
        dataSource={languageOptions}
        fields={{ text: "text", value: "value" }}
        value={resolvedValue}
        repositionPopupOnOpen={repositionPopupOnOpen}
        expandPopupToContentWidth={false}
        zIndex={zIndex}
        change={(e: { value?: number | string }) => {
          const raw = (e as { value?: number | string })?.value;
          const n = Number(raw);
          field.onChange(
            Number.isFinite(n) ? n : defaultLanguageKey,
          );
        }}
        error={Boolean(errors[name])}
      />
      <ErrorMessage
        errors={errors}
        name={name as string}
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
    </div>
  );
}

export function ClientLanguageSelect<T extends FieldValues>({
  control,
  name,
  errors,
  id = "client-default-language",
  repositionPopupOnOpen = false,
  zIndex = 1000,
  defaultLanguageKey,
}: ClientLanguageSelectProps<T>) {
  const { formatMessage } = useIntl();
  const enums = useGetEnums() as Record<string, unknown> | null | undefined;

  const languageOptions = useMemo(
    () => buildInvitationLanguageSelectOptions(enums),
    [enums],
  );

  const resolvedDefaultLanguageKey = useMemo(
    () =>
      defaultLanguageKey ??
      getDefaultArabicLanguageKey(languageOptions),
    [defaultLanguageKey, languageOptions],
  );

  return (
    <Controller
      name={name}
      control={control}
      rules={{
        validate: (value) =>
          resolveLanguageFieldValue(value) != null
            ? true
            : formatMessage({ id: "validation.select" }),
      }}
      render={({ field }) => (
        <ClientLanguageSelectField
          field={field}
          errors={errors}
          name={name}
          id={id}
          languageOptions={languageOptions}
          defaultLanguageKey={resolvedDefaultLanguageKey}
          repositionPopupOnOpen={repositionPopupOnOpen}
          zIndex={zIndex}
          formatMessage={formatMessage}
        />
      )}
    />
  );
}
