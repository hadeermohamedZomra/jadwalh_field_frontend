import { useRef, useState } from "react";
import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { toast } from "react-toastify";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { SearchableSelect, FieldErrorMessage, SyncfusionInput } from "@jadwalh-field/ui";
import type { Control, FieldErrors } from "react-hook-form";
import type { AddJobFormData } from "./constants";
import { ClientPropertyCard } from "@/modules/requests/components/addRequest/ClientPropertyCard";
import { fetchNextJobNumber } from "@/services/jobs-service";

export interface JobDetailsSectionProps {
  containerWidth: string;
  control: Control<AddJobFormData>;
  errors: FieldErrors<AddJobFormData>;
  clientId: string;
  addressId: string;
  clientOptions: { value: string; text: string }[];
  propertyOptions: { value: string; text: string }[];
  selectedClientName: string | null;
  selectedPropertyText: string | null;
  setSelectedClientName: (v: string | null) => void;
  setSelectedPropertyText: (v: string | null) => void;
  clientSettingsMenuOpen: boolean;
  setClientSettingsMenuOpen: (v: boolean) => void;
  forceShowClientPropertySelects: boolean;
  keepClientPropertySelectionsVisible: boolean;
  onReopenClientPropertySelectorsWithValues: () => void;
  onFinishClientPropertySelectionEditing: () => void;
  setValue: (name: keyof AddJobFormData, value: string) => void;
  clearErrors: (name: keyof AddJobFormData) => void;
  onOpenAddClientModal: () => void;
  onOpenAddPropertyModal: () => void;
  onViewClientInNewTab: (clientId: string) => void;
  selectedClientIdNum: number | null;
  propertySelectResetKey: number;
  salespersonOptions: { value: string; text: string }[];
}

/** Form value: digits only (no `#`; prefix is visual). */
function digitsOnlyJobNumber(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function JobDetailsSection({
  containerWidth,
  control,
  errors,
  clientId,
  addressId,
  clientOptions,
  propertyOptions,
  selectedClientName,
  selectedPropertyText,
  setSelectedClientName,
  setSelectedPropertyText,
  clientSettingsMenuOpen,
  setClientSettingsMenuOpen,
  forceShowClientPropertySelects,
  keepClientPropertySelectionsVisible,
  onReopenClientPropertySelectorsWithValues,
  onFinishClientPropertySelectionEditing,
  setValue,
  clearErrors,
  onOpenAddClientModal,
  onOpenAddPropertyModal,
  onViewClientInNewTab,
  selectedClientIdNum,
  propertySelectResetKey,
  salespersonOptions,
}: JobDetailsSectionProps) {
  const { formatMessage } = useIntl();
  const [nextJobNumberLoading, setNextJobNumberLoading] = useState(false);
  const nextJobNumberInFlightRef = useRef(false);

  const hasClientAndProperty = Boolean(clientId && addressId);
  const showClientPropertyCard = hasClientAndProperty && !forceShowClientPropertySelects;

  const clientDisplayText =
    selectedClientName ?? clientOptions.find((o) => o.value === clientId)?.text ?? clientId;
  const propertyDisplayText =
    selectedPropertyText ?? propertyOptions.find((o) => o.value === addressId)?.text ?? addressId;

  return (
    <div
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
    >
      <div className="flex items-center px-4 md:px-6 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "jobs.form.jobDetails" })}
        </h2>
      </div>
      <div className="px-4 md:px-6 py-4 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row gap-4 md:gap-4 w-full">
          <div className="w-full md:flex-1">
            <Controller
              name="name"
              control={control}
              rules={{
                required: formatMessage({ id: "jobs.form.validation.nameRequired" }),
                maxLength: {
                  value: 100,
                  message: formatMessage({ id: "addRequest.validation.titleMaxLength" }),
                },
                pattern: {
                  value:
                    /^[\w\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF-]+$/,
                  message: formatMessage({ id: "addRequest.validation.titleNoSpecialChars" }),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="job-name"
                  label={formatMessage({ id: "jobs.form.name" })}
                  placeholder={formatMessage({ id: "jobs.form.namePlaceholder" })}
                  value={field.value}
                  maxLength={100}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  error={!!errors.name}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="name"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4 w-full">
          <div className="flex flex-col md:flex-row gap-4 md:gap-4 w-full">
            {showClientPropertyCard ? (
              <div className="flex w-full flex-col gap-2">
                <ClientPropertyCard
                  clientDisplayText={clientDisplayText}
                  propertyDisplayText={propertyDisplayText}
                  menuOpen={clientSettingsMenuOpen}
                  onMenuToggle={() => setClientSettingsMenuOpen(!clientSettingsMenuOpen)}
                  onMenuClose={() => setClientSettingsMenuOpen(false)}
                  onViewProfile={() => {
                    if (clientId) onViewClientInNewTab(clientId);
                  }}
                  onEditClient={() => {}}
                  onChangeClient={onReopenClientPropertySelectorsWithValues}
                  onChangeProperty={() => {}}
                  menuVariant="minimal"
                />
                <ErrorMessage
                  errors={errors}
                  name="client_id"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-0" />
                  )}
                />
                <ErrorMessage
                  errors={errors}
                  name="address_id"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-0" />
                  )}
                />
              </div>
            ) : (
              <>
                <div className="w-full md:flex-1">
                  <Controller
                    name="client_id"
                    control={control}
                    rules={{
                      required: formatMessage({
                        id: "addRequest.validation.clientRequired",
                      }),
                    }}
                    render={({ field }) => (
                      <SearchableSelect
                        id="job-client"
                        label={formatMessage({ id: "addRequest.clientName" })}
                        placeholder={formatMessage({ id: "addRequest.selectClient" })}
                        value={field.value}
                        onChange={(value) => {
                          field.onChange(value);
                          setSelectedClientName(
                            clientOptions.find((o) => o.value === value)?.text ?? null,
                          );
                        }}
                        options={clientOptions}
                        searchPlaceholder={formatMessage({
                          id: "addRequest.searchPlaceholder",
                        })}
                        addNewLabel={formatMessage({ id: "addRequest.addNewClient" })}
                        onAddNew={onOpenAddClientModal}
                        error={!!errors.client_id}
                        getSelectedText={(value) =>
                          value === clientId && selectedClientName ? selectedClientName : undefined
                        }
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="client_id"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
                <div className="w-full md:flex-1">
                  <Controller
                    name="address_id"
                    control={control}
                    rules={{
                      required: formatMessage({
                        id: "addRequest.validation.addressRequired",
                      }),
                    }}
                    render={({ field }) => (
                      <SearchableSelect
                        key={`job-property-${propertySelectResetKey}`}
                        id="job-property"
                        label={formatMessage({ id: "addRequest.selectProperty" })}
                        placeholder={formatMessage({ id: "addRequest.propertyList" })}
                        value={field.value}
                        disabled={!clientId}
                        onChange={(value) => {
                          field.onChange(value);
                          setSelectedPropertyText(
                            propertyOptions.find((o) => o.value === value)?.text ?? null,
                          );
                          if (keepClientPropertySelectionsVisible) {
                            onFinishClientPropertySelectionEditing();
                          }
                        }}
                        options={propertyOptions}
                        searchPlaceholder={formatMessage({
                          id: "addRequest.searchPlaceholder",
                        })}
                        addNewLabel={formatMessage({ id: "addRequest.addNewProperty" })}
                        onAddNew={() => {
                          if (selectedClientIdNum != null) {
                            onOpenAddPropertyModal();
                          }
                        }}
                        error={!!errors.address_id}
                        getSelectedText={(value) =>
                          propertyOptions.find((o) => o.value === value)?.text ??
                          (value && selectedPropertyText ? selectedPropertyText : undefined)
                        }
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="address_id"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
                {keepClientPropertySelectionsVisible &&
                  Boolean(clientId && addressId) && (
                    <div className="w-full pt-1">
                      <button
                        type="button"
                        onClick={onFinishClientPropertySelectionEditing}
                        className="text-sm font-medium text-[#2563EB] hover:underline"
                      >
                        {formatMessage({ id: "jobs.form.doneClientProperty" })}
                      </button>
                    </div>
                  )}
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4 md:gap-4 w-full">
          <div className="w-full md:flex-1">
            <Controller
              name="number"
              control={control}
              rules={{
                validate: (value) => {
                  const v = typeof value === "string" ? value : "";
                  if (v === "" || /^\d+$/.test(v)) return true;
                  return formatMessage({ id: "jobs.form.validation.jobNumberDigitsOnly" });
                },
              }}
              render={({ field }) => {
                const digits = digitsOnlyJobNumber(
                  typeof field.value === "string" ? field.value : "",
                );
                return (
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="job-number"
                      className="text-sm text-[var(--color-text-secondary)]"
                    >
                      {formatMessage({ id: "jobs.form.jobNumber" })}
                    </label>
                    <div
                      dir="ltr"
                      className={`relative flex h-[var(--input-height)] min-h-[var(--input-height)] w-full items-stretch rounded-sm border bg-[var(--color-bg-input)] ${
                        errors.number
                          ? "border-red-500"
                          : "border-[var(--color-border-subtle)] focus-within:border-[var(--color-border-focus)]"
                      }`}
                    >
                      <span className="flex shrink-0 items-center ps-3 text-sm font-medium text-[var(--color-text-primary)] select-none">
                        #
                      </span>
                      <input
                        {...field}
                        id="job-number"
                        ref={field.ref}
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={digits}
                        onChange={(e) => field.onChange(digitsOnlyJobNumber(e.target.value))}
                        placeholder={formatMessage({
                          id: "jobs.form.jobNumberDigitsPlaceholder",
                        })}
                        className="min-w-0 flex-1 border-0 bg-transparent py-0 pe-10 text-sm text-[var(--color-text-primary)] outline-none focus:ring-0"
                        aria-invalid={errors.number ? true : undefined}
                      />
                      <button
                        type="button"
                        disabled={nextJobNumberLoading}
                        className="absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-[var(--color-text-primary)] hover:bg-black/5 disabled:pointer-events-none disabled:opacity-50"
                        aria-label={formatMessage({ id: "jobs.form.loadNextJobNumber" })}
                        aria-busy={nextJobNumberLoading}
                        onClick={async () => {
                          if (nextJobNumberLoading || nextJobNumberInFlightRef.current) return;
                          nextJobNumberInFlightRef.current = true;
                          setNextJobNumberLoading(true);
                          try {
                            const next = await fetchNextJobNumber();
                            setValue("number", next);
                            clearErrors("number");
                          } catch {
                            toast.error(
                              formatMessage({ id: "jobs.form.fetchNextNumberFailed" }),
                            );
                          } finally {
                            nextJobNumberInFlightRef.current = false;
                            setNextJobNumberLoading(false);
                          }
                        }}
                      >
                        <HiOutlinePencilSquare className="h-[18px] w-[18px] shrink-0" aria-hidden />
                      </button>
                    </div>
                    <ErrorMessage
                      errors={errors}
                      name="number"
                      render={({ message }) => (
                        <FieldErrorMessage message={message} className="mt-0" />
                      )}
                    />
                  </div>
                );
              }}
            />
          </div>
          <div className="w-full md:flex-1">
            <Controller
              name="user_id"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  id="job-salesperson"
                  label={formatMessage({ id: "jobs.form.salesperson" })}
                  placeholder={formatMessage({ id: "jobs.form.selectSalesperson" })}
                  value={field.value}
                  onChange={field.onChange}
                  options={salespersonOptions}
                  searchPlaceholder={formatMessage({
                    id: "addRequest.searchPlaceholder",
                  })}
                  error={!!errors.user_id}
                  getSelectedText={(value) =>
                    salespersonOptions.find((o) => o.value === value)?.text
                  }
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="user_id"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
