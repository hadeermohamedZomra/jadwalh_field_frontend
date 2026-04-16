import { useCallback, useState } from "react";
import { useIntl } from "react-intl";
import { Controller, useFormContext } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  FieldErrorMessage,
  PhoneInput,
  SyncfusionInput,
  SyncfusionSelect,
  mapCountriesToPhoneOptions,
} from "@jadwalh-field/ui";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { useCountries } from "@/services/auth-service";
import type { LeadSourceApi } from "@/services/types";
import type { ClientFormData } from "../../../types";
import { hasAnyCustomLeadSource, syncfusionChangeHandler } from "../utils/form";

const CREATE_LEAD_SOURCE_VALUE = "__create_lead_source__";
const EDIT_CUSTOM_LEAD_SOURCES_VALUE = "__edit_custom_lead_sources__";

interface CommunicationSectionProps {
  leadSources: LeadSourceApi[];
  onOpenCommunicationSettings?: () => void;
  onOpenCreateLeadSource?: () => void;
  /** Opens the modal to edit or delete custom lead sources (only for non-built-in selections). */
  onOpenEditCustomLeadSources?: () => void;
  showLeadSource?: boolean;
  /** When true, hide the section header bar (e.g. in modal). */
  hideHeader?: boolean;
  /** When true, subsection inside Primary contact card: title only, no gray bar (full page form). */
  embedded?: boolean;
  /** When false, hide the "Communication settings" link (e.g. in modal). Default true. */
  showCommunicationSettingsLink?: boolean;
}

export function CommunicationSection({
  leadSources,
  onOpenCommunicationSettings,
  onOpenCreateLeadSource,
  onOpenEditCustomLeadSources,
  showLeadSource = true,
  hideHeader = false,
  embedded = false,
  showCommunicationSettingsLink = true,
}: CommunicationSectionProps) {
  const { formatMessage } = useIntl();
  const { data: countriesList } = useCountries();
  const phoneCountryOptions = mapCountriesToPhoneOptions(countriesList ?? []);
  const {
    control,
    clearErrors,
    formState: { errors },
  } = useFormContext<ClientFormData>();

  const [actionKeyCounter, setActionKeyCounter] = useState(0);
  const bumpActionKey = useCallback(
    () => setActionKeyCounter((c) => c + 1),
    [],
  );
  const openLeadSourceActionModal = useCallback(
    (openModal: () => void) => {
      bumpActionKey();
      window.setTimeout(() => {
        openModal();
      }, 0);
    },
    [bumpActionKey],
  );

  const hasCustomSources = hasAnyCustomLeadSource(leadSources);
  const showEditCustomLeadSourceOption =
    !!onOpenEditCustomLeadSources && hasCustomSources;

  const fields = (
    <>
      <div>
        <Controller
          name="phone_country_code"
          control={control}
          rules={{
            validate: (value) =>
              (value?.trim?.() ?? value ?? "") !== ""
                ? true
                : formatMessage({
                    id: "addClient.validation.countryCodeRequired",
                  }),
          }}
          render={({ field: codeField }) => (
            <Controller
              name="phone_national_number"
              control={control}
              rules={{
                required: false,
                pattern: {
                  value: FORM_REGEX_VALIDATORS.numbersOnly,
                  message: formatMessage({
                    id: "addClient.validation.phoneDigitsOnly",
                  }),
                },
                validate: (value) =>
                  !value ||
                  value === "" ||
                  (value.length > 0 && value.length >= 7 && value.length <= 15)
                    ? true
                    : formatMessage({ id: "addClient.validation.phoneLength" }),
              }}
              render={({ field: numberField }) => (
                <PhoneInput
                  label={formatMessage({ id: "addClient.phoneNumber" })}
                  countryCode={codeField.value ?? getBrowserDialCode()}
                  onCountryCodeChange={codeField.onChange}
                  phoneNumber={numberField.value ?? ""}
                  onPhoneNumberChange={numberField.onChange}
                  countryOptions={phoneCountryOptions}
                  numberPlaceholder={formatMessage({
                    id: "addClient.phoneNumberPlaceholder",
                  })}
                  onNumberFocus={() => clearErrors("phone_national_number")}
                  error={
                    !!errors.phone_national_number ||
                    !!errors.phone_country_code
                  }
                />
              )}
            />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="phone_country_code"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="phone_national_number"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />
      </div>

      <div>
        <Controller
          name="email"
          control={control}
          rules={{
            required: false,
            pattern: {
              value: FORM_REGEX_VALIDATORS.validEmail,
              message: formatMessage({
                id: "addClient.validation.emailInvalid",
              }),
            },
          }}
          render={({ field }) => (
            <SyncfusionInput
              type="text"
              id="client-email"
              label={formatMessage({ id: "addClient.email" })}
              placeholder={formatMessage({ id: "addClient.emailPlaceholder" })}
              value={field.value}
              change={syncfusionChangeHandler(field.onChange)}
              focus={() => clearErrors("email")}
              error={!!errors.email}
            />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="email"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />
      </div>

      {showLeadSource && (
        <div>
          <Controller
            name="lead_source_id"
            control={control}
            rules={{
              required: false,
            }}
            render={({ field }) => (
              <SyncfusionSelect
                key={`lead-source-${field.value || "empty"}-${leadSources.length}-${actionKeyCounter}`}
                id="client-lead-source"
                dataSource={[
                  ...leadSources.map((item) => ({
                    value: String(item.id),
                    text: item.name,
                  })),
                  ...(onOpenCreateLeadSource
                    ? [
                        {
                          value: CREATE_LEAD_SOURCE_VALUE,
                          text: formatMessage({
                            id: "addClient.createNewLeadSource",
                          }),
                        },
                      ]
                    : []),
                  ...(showEditCustomLeadSourceOption
                    ? [
                        {
                          value: EDIT_CUSTOM_LEAD_SOURCES_VALUE,
                          text: formatMessage({
                            id: "addClient.editCustomLeadSourceOption",
                          }),
                        },
                      ]
                    : []),
                ]}
                fields={{ text: "text", value: "value" }}
                label={formatMessage({ id: "addClient.leadSource" })}
                placeholder={formatMessage({
                  id: "addClient.leadSourcePlaceholder",
                })}
                value={field.value === "" ? undefined : field.value}
                change={(e: { value?: string }) => {
                  const selected = (e as { value?: string })?.value ?? "";
                  if (
                    selected === CREATE_LEAD_SOURCE_VALUE &&
                    onOpenCreateLeadSource
                  ) {
                    openLeadSourceActionModal(onOpenCreateLeadSource);
                    return;
                  }
                  if (
                    selected === EDIT_CUSTOM_LEAD_SOURCES_VALUE &&
                    onOpenEditCustomLeadSources
                  ) {
                    openLeadSourceActionModal(onOpenEditCustomLeadSources);
                    return;
                  }
                  field.onChange(selected);
                }}
                error={!!errors.lead_source_id}
                repositionPopupOnOpen={hideHeader}
                expandPopupToContentWidth={false}
                maxPopupHeight={hideHeader ? 320 : undefined}
                zIndex={hideHeader ? 1_000_000 : 1000}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="lead_source_id"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>
      )}

      {showCommunicationSettingsLink && onOpenCommunicationSettings && (
        <button
          type="button"
          onClick={onOpenCommunicationSettings}
          className="cursor-pointer text-start text-sm text-[#4F46E5] underline"
        >
          {formatMessage({ id: "addClient.communicationSettingsLink" })}
        </button>
      )}
    </>
  );

  if (hideHeader) {
    return <div className="flex flex-col gap-5">{fields}</div>;
  }

  if (embedded) {
    return (
      <div className="flex flex-col gap-5">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
          {formatMessage({ id: "addClient.communicationSection" })}
        </h2>
        {fields}
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4">
        <h2 className="py-3 text-lg font-semibold text-[var(--color-text-primary)]">
          {formatMessage({ id: "addClient.communicationSection" })}
        </h2>
      </div>

      <div className="flex flex-col gap-5 p-4">{fields}</div>
    </>
  );
}
