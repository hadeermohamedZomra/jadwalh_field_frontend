import { useMemo } from "react";
import { useIntl } from "react-intl";
import { Controller, type Control, type FieldErrors, type FieldValues, type Path } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { FieldErrorMessage, SyncfusionSelect } from "@jadwalh-field/ui";
import { useGetEnums } from "@/services/global-service";
import {
  buildInvitationLanguageSelectOptions,
  getDefaultArabicLanguageKey,
} from "../../utils/clientLanguage";

type ClientLanguageSelectProps<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  errors: FieldErrors<T>;
  id?: string;
  repositionPopupOnOpen?: boolean;
  zIndex?: number;
};

export function ClientLanguageSelect<T extends FieldValues>({
  control,
  name,
  errors,
  id = "client-default-language",
  repositionPopupOnOpen = false,
  zIndex = 1000,
}: ClientLanguageSelectProps<T>) {
  const { formatMessage } = useIntl();
  const enums = useGetEnums() as Record<string, unknown> | null | undefined;

  const languageOptions = useMemo(
    () => buildInvitationLanguageSelectOptions(enums),
    [enums],
  );

  return (
    <Controller
      name={name}
      control={control}
      rules={{
        validate: (value) =>
          value != null && Number.isFinite(Number(value))
            ? true
            : formatMessage({ id: "validation.select" }),
      }}
      render={({ field }) => (
        <div className="flex flex-col gap-1">
          <SyncfusionSelect
            id={id}
            label={formatMessage({ id: "addClient.defaultLanguage" })}
            placeholder={formatMessage({
              id: "addClient.defaultLanguagePlaceholder",
            })}
            dataSource={languageOptions}
            fields={{ text: "text", value: "value" }}
            value={
              field.value != null && Number.isFinite(Number(field.value))
                ? Number(field.value)
                : getDefaultArabicLanguageKey(languageOptions)
            }
            repositionPopupOnOpen={repositionPopupOnOpen}
            expandPopupToContentWidth={false}
            zIndex={zIndex}
            change={(e: { value?: number | string }) => {
              const raw = (e as { value?: number | string })?.value;
              const n = Number(raw);
              field.onChange(Number.isFinite(n) ? n : getDefaultArabicLanguageKey(languageOptions));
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
      )}
    />
  );
}
