import { useState } from "react";
import { useIntl } from "react-intl";
import { Controller, useWatch, type Control, type FieldErrors } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  FieldErrorMessage,
  SearchableSelect,
  SyncfusionDatePicker,
  SyncfusionInput,
  type SearchableSelectOption,
} from "@jadwalh-field/ui";
import type { AddInvoiceFormData } from "./constants";
import { ClientPropertyCard } from "@/modules/requests/components/addRequest/ClientPropertyCard";
import { useGetPaymentTerms } from "@/services/work-settings-service";

export interface InvoiceFormDetailsCardProps {
  containerWidth: string;
  control: Control<AddInvoiceFormData>;
  errors: FieldErrors<AddInvoiceFormData>;
  clientId: string;
  addressId: string;
  clientOptions: { value: string; text: string }[];
  propertyOptions: SearchableSelectOption[];
  selectedClientName: string | null;
  selectedPropertyText: string | null;
  setSelectedClientName: (v: string | null) => void;
  setSelectedPropertyText: (v: string | null) => void;
  clientSettingsMenuOpen: boolean;
  setClientSettingsMenuOpen: (v: boolean) => void;
  forceShowClientPropertySelects: boolean;
  setForceShowClientPropertySelects: (v: boolean) => void;
  setValue: (name: keyof AddInvoiceFormData, value: string) => void;
  clearErrors: (name: keyof AddInvoiceFormData) => void;
  onOpenAddClientModal: () => void;
  onOpenAddPropertyModal: () => void;
  onViewClientInNewTab: (clientId: string) => void;
  selectedClientIdNum: number | null;
  propertySelectResetKey: number;
  showClientPropertyLineSkeleton?: boolean;
}

/** Form value: digits only (no `#`; prefix is visual). */
function digitsOnlyInvoiceNumber(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function InvoiceFormDetailsCard({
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
  setForceShowClientPropertySelects,
  setValue,
  clearErrors,
  onOpenAddClientModal,
  onOpenAddPropertyModal,
  onViewClientInNewTab,
  selectedClientIdNum,
  propertySelectResetKey,
  showClientPropertyLineSkeleton = false,
}: InvoiceFormDetailsCardProps) {
  const { formatMessage, locale } = useIntl();
  const isRtl = locale === "ar";
  const [issuedDateEditorOpen, setIssuedDateEditorOpen] = useState(false);
  const issuedDateValue = useWatch({ control, name: "issued_date" }) ?? "";
  const dueDateValue = useWatch({ control, name: "due_date" }) ?? "";

 const { data: paymentTerms } = useGetPaymentTerms();

  const hasClientAndProperty = Boolean(clientId && addressId);
  const showClientPropertyCard =
    hasClientAndProperty && !forceShowClientPropertySelects;

  const clientDisplayText =
    selectedClientName ??
    clientOptions.find((o) => o.value === clientId)?.text ??
    clientId;
  const propertyDisplayText =
    selectedPropertyText ??
    propertyOptions.find((o) => o.value === addressId)?.text ??
    addressId;

  return (
    <div
      className={`${containerWidth} overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "invoices.form.invoiceDetailsSection" })}
        </h2>
      </div>
      <div className="flex flex-col gap-5 p-6">
        <Controller
          name="subject"
          control={control}
          rules={{
            required: formatMessage({
              id: "invoices.form.validation.subjectRequired",
            }),
          }}
          render={({ field }) => (
            <SyncfusionInput
              id="invoice-subject"
              label={formatMessage({ id: "invoices.form.subject" })}
              placeholder={formatMessage({
                id: "invoices.form.subjectPlaceholder",
              })}
              value={field.value}
              change={(e: { value?: string }) =>
                field.onChange((e as { value?: string })?.value ?? "")
              }
              error={!!errors.subject}
            />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="subject"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />

        <div className="flex w-full flex-col gap-4">
          <div className="flex w-full flex-col gap-4 md:flex-row md:gap-5">
            {showClientPropertyCard ? (
              <div className="flex w-full flex-col gap-2">
                <ClientPropertyCard
                  clientDisplayText={clientDisplayText}
                  propertyDisplayText={propertyDisplayText}
                  propertyLineSkeleton={showClientPropertyLineSkeleton}
                  menuOpen={clientSettingsMenuOpen}
                  onMenuToggle={() =>
                    setClientSettingsMenuOpen(!clientSettingsMenuOpen)
                  }
                  onMenuClose={() => setClientSettingsMenuOpen(false)}
                  onViewProfile={() => {
                    if (clientId) onViewClientInNewTab(clientId);
                  }}
                  onEdit={() => {
                    setValue("address_id", "");
                    clearErrors("address_id");
                    setSelectedPropertyText(null);
                    setForceShowClientPropertySelects(true);
                  }}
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
                        id="invoice-client"
                        label={formatMessage({ id: "addRequest.clientName" })}
                        placeholder={formatMessage({
                          id: "invoices.form.selectClient",
                        })}
                        value={field.value}
                        onChange={(value) => {
                          field.onChange(value);
                          setSelectedClientName(
                            clientOptions.find((o) => o.value === value)
                              ?.text ?? null,
                          );
                        }}
                        options={clientOptions}
                        searchPlaceholder={formatMessage({
                          id: "addRequest.searchPlaceholder",
                        })}
                        addNewLabel={formatMessage({
                          id: "addRequest.addNewClient",
                        })}
                        onAddNew={() => {
                          onOpenAddClientModal();
                          clearErrors("client_id");
                          clearErrors("address_id");
                        }}
                        error={!!errors.client_id}
                        getSelectedText={(value) =>
                          value === clientId && selectedClientName
                            ? selectedClientName
                            : undefined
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
                        key={`invoice-property-${propertySelectResetKey}`}
                        id="invoice-property"
                        label={formatMessage({
                          id: "addRequest.selectProperty",
                        })}
                        placeholder={formatMessage({
                          id: "addRequest.propertyList",
                        })}
                        value={field.value}
                        disabled={!clientId}
                        onChange={(value) => {
                          field.onChange(value);
                          setSelectedPropertyText(
                            propertyOptions.find((o) => o.value === value)
                              ?.text ?? null,
                          );
                        }}
                        options={propertyOptions}
                        searchPlaceholder={formatMessage({
                          id: "addRequest.searchPlaceholder",
                        })}
                        addNewLabel={formatMessage({
                          id: "addRequest.addNewProperty",
                        })}
                        onAddNew={() => {
                          if (selectedClientIdNum != null) {
                            onOpenAddPropertyModal();
                          }
                        }}
                        error={!!errors.address_id}
                        getSelectedText={(value) =>
                          propertyOptions.find((o) => o.value === value)
                            ?.text ??
                          (value && selectedPropertyText
                            ? selectedPropertyText
                            : undefined)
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
              </>
            )}
          </div>
        </div>

        <div className="flex w-full flex-col gap-4 md:flex-row md:gap-5">
          <div className="w-full md:flex-1">
            <Controller
              name="invoice_number"
              control={control}
              rules={{
                validate: (value) => {
                  const v = typeof value === "string" ? value : "";
                  if (v === "") {
                    return formatMessage({
                      id: "invoices.form.validation.invoiceNumberRequired",
                    });
                  }
                  if (/^\d+$/.test(v)) return true;
                  return formatMessage({
                    id: "invoices.form.validation.invoiceNumberDigitsOnly",
                  });
                },
              }}
              render={({ field }) => {
                const digits = digitsOnlyInvoiceNumber(
                  typeof field.value === "string" ? field.value : "",
                );
                return (
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="invoice-number"
                      className="text-sm font-medium text-[#374151]"
                    >
                      {formatMessage({ id: "invoices.form.invoiceNumber" })}
                    </label>
                    <div
                      className={`relative flex h-[var(--input-height)] min-h-[var(--input-height)] w-full flex-row items-stretch rounded-sm border bg-[var(--color-bg-input)] ${
                        errors.invoice_number
                          ? "border-red-500"
                          : "border-[var(--color-border-subtle)] focus-within:border-[var(--color-border-focus)]"
                      }`}
                    >
                      <span className="flex shrink-0 select-none items-center ps-3 text-sm font-medium text-[var(--color-text-primary)]">
                        #
                      </span>
                      <input
                        {...field}
                        id="invoice-number"
                        ref={field.ref}
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={digits}
                        onChange={(e) =>
                          field.onChange(
                            digitsOnlyInvoiceNumber(e.target.value),
                          )
                        }
                        placeholder={formatMessage({
                          id: "invoices.form.invoiceNumberDigitsPlaceholder",
                        })}
                        className={`min-w-0 flex-1 border-0 bg-transparent py-0 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[#9ca3af] focus:ring-0 ${
                          isRtl ? "text-right pe-3 ps-2" : "text-left ps-2 pe-3"
                        }`}
                        aria-invalid={errors.invoice_number ? true : undefined}
                      />
                    </div>
                    <ErrorMessage
                      errors={errors}
                      name="invoice_number"
                      render={({ message }) => (
                        <FieldErrorMessage message={message} className="mt-0" />
                      )}
                    />
                  </div>
                );
              }}
            />
          </div>

          <div className="flex w-full flex-col gap-4 md:flex-1">
            <Controller
              name="payment_terms"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  id="invoice-payment-terms"
                  label={formatMessage({ id: "invoices.detail.paymentTerms" })}
                  placeholder={formatMessage({
                    id: "invoices.form.selectPaymentTerms",
                  })}
                  value={field.value}
                  onChange={field.onChange}
                  options={paymentTerms?.map((term) => ({
                    value: term.id.toString(),
                    text: term.name,
                  }))}
                  searchPlaceholder={formatMessage({
                    id: "addRequest.searchPlaceholder",
                  })}
                  error={!!errors.payment_terms}
                  getSelectedText={(value) =>
                    paymentTerms?.find((o) => o.id.toString() === value)?.name
                  }
                />
              )}
            />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-sm font-medium text-[#374151]">
              {formatMessage({ id: "invoices.form.issuedDate" })}
            </span>
            {!issuedDateEditorOpen ? (
              <button
                type="button"
                className="border-none bg-transparent p-0 text-sm font-medium text-[#111827] underline decoration-[#111827] underline-offset-2 hover:opacity-90"
                onClick={() => setIssuedDateEditorOpen(true)}
              >
                {formatMessage({ id: "invoices.form.dateSent" })}
              </button>
            ) : null}
          </div>

          {issuedDateEditorOpen ? (
            <div
              className="flex flex-col md:w-1/2 gap-3 sm:flex-row sm:items-end sm:gap-4 pl-2"
              dir={isRtl ? "rtl" : "ltr"}
            >
              <div className="min-w-0 flex-1">
                <SyncfusionDatePicker
                  id="invoice-issued-date"
                  value={issuedDateValue}
                  change={(iso) => {
                    setValue("issued_date", iso);
                  }}
                  placeholder={formatMessage({
                    id: "invoices.form.issuedDatePlaceholder",
                  })}
                />
              </div>
              <button
                type="button"
                className="h-[var(--input-height)] shrink-0 self-start rounded-sm border border-[var(--color-border-subtle)] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB] sm:self-end"
                onClick={() => {
                  setValue("issued_date", "");
                  clearErrors("issued_date");
                  setIssuedDateEditorOpen(false);
                }}
              >
                {formatMessage({ id: "invoices.form.issuedDateClear" })}
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-3">
          <Controller
            name="due_date"
            control={control}
            rules={{
              required: formatMessage({
                id: "invoices.form.validation.dueDateRequired",
              }),
            }}
            render={({ field }) => (
              <div className="flex flex-col gap-1 md:w-1/2">
                <SyncfusionDatePicker
                  id="invoice-due-date"
                  label={formatMessage({ id: "invoices.detail.dueDate" })}
                  value={dueDateValue}
                  change={(iso) => {
                    field.onChange(iso);
                  }}
                  placeholder={formatMessage({
                    id: "invoices.form.dueDatePlaceholder",
                  })}
                  error={!!errors.due_date}
                />
                <ErrorMessage
                  errors={errors}
                  name="due_date"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-0" />
                  )}
                />
              </div>
            )}
          />
        </div>
      </div>
    </div>
  );
}
