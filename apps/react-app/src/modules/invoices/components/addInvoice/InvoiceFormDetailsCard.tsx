import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { Link } from "react-router-dom";
import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
} from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  FieldErrorMessage,
  SearchableSelect,
  SyncfusionCheckbox,
  SyncfusionDatePicker,
  SyncfusionInput,
  type SearchableSelectOption,
} from "@jadwalh-field/ui";
import type { AddInvoiceFormData } from "./constants";
import { SUBJECT_MAX_LENGTH } from "./constants";
import { ClientPropertyCard } from "@/modules/requests/components/addRequest/ClientPropertyCard";
import type { WorkApiPaymentTerm } from "@/modules/settings/components/workSettings/paymentTermModel";
import {
  type InvoiceSelectSnapshot,
  resolveInvoiceSelectDisplayLabel,
} from "@/modules/invoices/invoice-show-snapshots";
import {
  isInvoiceCustomDatePaymentTermSelected,
  shouldShowSavePaymentTermForClientOption,
} from "@/modules/invoices/invoice-payment-terms";
import { InvoiceLinkedJobsField } from "./InvoiceLinkedJobsField";
import { collectLinkedJobAddressLines } from "@/modules/invoices/utils/invoiceJobSelection";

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
  setValue: UseFormSetValue<AddInvoiceFormData>;
  clearErrors: (name: keyof AddInvoiceFormData) => void;
  onOpenAddClientModal: () => void;
  onOpenAddPropertyModal: () => void;
  onViewClientInNewTab: (clientId: string) => void;
  selectedClientIdNum: number | null;
  propertySelectResetKey: number;
  showClientPropertyLineSkeleton?: boolean;
  /** Notifies parent when issued-date picker visibility changes (for validation). */
  onIssuedDatePickerOpenChange?: (open: boolean) => void;
  /** Payment term from invoice show when it is no longer in the settings list. */
  stalePaymentTermSnapshot?: InvoiceSelectSnapshot | null;
  onPaymentTermSelectionFromList?: () => void;
  salespersonOptions: { value: string; text: string }[];
  /** When true, open issued-date picker if `issued_date` is already set (edit hydrate). */
  isEditMode?: boolean;
  /** Resets one-time auto-open when switching invoices. */
  issuedDateAutoOpenKey?: string | number;
  /** Work Settings default payment term id (residential / commercial). */
  effectiveDefaultPaymentTermId?: number | null;
  /** Client-level payment term override from GET client. */
  clientDefaultPaymentTermId?: number | null;
  paymentTermCatalog?: WorkApiPaymentTerm[];
  /** Payment term id from show API (edit hydrate). */
  editPaymentTermId?: number | null;
  linkedJobs?: {
    id: number;
    jobNumber: string;
    visitId?: number;
    addressId?: number;
    addressLine?: string;
  }[];
  /** Clears job-linked state and line items when the user picks a different client. */
  onClientChangeReset?: () => void;
  /** Clears linked jobs when the user edits client/property from the card. */
  onClearLinkedJobs?: () => void;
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
  onIssuedDatePickerOpenChange,
  stalePaymentTermSnapshot = null,
  onPaymentTermSelectionFromList,
  salespersonOptions,
  isEditMode = false,
  issuedDateAutoOpenKey,
  effectiveDefaultPaymentTermId = null,
  clientDefaultPaymentTermId = null,
  paymentTermCatalog = [],
  editPaymentTermId = null,
  linkedJobs = [],
  onClientChangeReset,
  onClearLinkedJobs,
}: InvoiceFormDetailsCardProps) {
  const { formatMessage, locale } = useIntl();
  const isRtl = locale === "ar";
  const [issuedDateEditorOpen, setIssuedDateEditorOpen] = useState(false);
  const issuedDateAutoOpenedRef = useRef(false);
  const issuedDateValue = useWatch({ control, name: "issued_date" }) ?? "";
  const paymentTermsValue = useWatch({ control, name: "payment_terms" }) ?? "";

  const showCustomDueDate = useMemo(
    () =>
      isInvoiceCustomDatePaymentTermSelected({
        paymentTermsFormValue: paymentTermsValue,
        catalog: paymentTermCatalog,
        stalePaymentTermLabel: stalePaymentTermSnapshot?.label,
        editPaymentTermId,
      }),
    [
      paymentTermsValue,
      paymentTermCatalog,
      editPaymentTermId,
      stalePaymentTermSnapshot?.label,
    ],
  );

  const showSavePaymentTermForClient = useMemo(
    () =>
      shouldShowSavePaymentTermForClientOption({
        paymentTermsFormValue: paymentTermsValue,
        settingsDefaultPaymentTermId: effectiveDefaultPaymentTermId,
        clientDefaultPaymentTermId,
        catalog: paymentTermCatalog,
      }),
    [
      paymentTermsValue,
      effectiveDefaultPaymentTermId,
      clientDefaultPaymentTermId,
      paymentTermCatalog,
    ],
  );

  const paymentTermOptions = useMemo(
    () =>
      paymentTermCatalog.map((term) => ({
        value: term.name.trim(),
        text: term.name.trim(),
      })),
    [paymentTermCatalog],
  );

  const openIssuedDateEditor = useCallback(
    (open: boolean) => {
      setIssuedDateEditorOpen(open);
      onIssuedDatePickerOpenChange?.(open);
    },
    [onIssuedDatePickerOpenChange],
  );

  useEffect(() => {
    issuedDateAutoOpenedRef.current = false;
  }, [issuedDateAutoOpenKey, isEditMode]);

  useEffect(() => {
    if (!isEditMode || issuedDateAutoOpenedRef.current) return;
    if (!issuedDateValue.trim()) return;
    issuedDateAutoOpenedRef.current = true;
    openIssuedDateEditor(true);
  }, [isEditMode, issuedDateValue, openIssuedDateEditor]);

  useEffect(() => {
    if (!showSavePaymentTermForClient) {
      setValue("set_payment_term_as_default", false);
    }
  }, [showSavePaymentTermForClient, setValue]);

  useEffect(() => {
    if (!showCustomDueDate) {
      setValue("due_date", "");
      clearErrors("due_date");
    }
  }, [showCustomDueDate, setValue, clearErrors]);

  const hasLinkedJobs = linkedJobs.length > 0;
  const linkedJobAddressLines = useMemo(
    () => collectLinkedJobAddressLines(linkedJobs, propertyOptions),
    [linkedJobs, propertyOptions],
  );
  const linkedJobAddressesDisplay = linkedJobAddressLines.join(" · ");

  const hasClientAndProperty = Boolean(
    clientId &&
      (addressId ||
        selectedPropertyText?.trim() ||
        linkedJobAddressesDisplay),
  );
  const showClientPropertyCard =
    hasClientAndProperty && !forceShowClientPropertySelects;
  const showClientSelect = !showClientPropertyCard;
  const showPropertySelect = !showClientPropertyCard;

  const clientDisplayText =
    selectedClientName ??
    clientOptions.find((o) => o.value === clientId)?.text ??
    clientId;
  const propertyDisplayText = hasLinkedJobs
    ? linkedJobAddressesDisplay || selectedPropertyText || addressId
    : selectedPropertyText ??
      propertyOptions.find((o) => o.value === addressId)?.text ??
      addressId;
  const propertyLineSkeleton =
    showClientPropertyLineSkeleton && !linkedJobAddressesDisplay;

  return (
    <div
      id="invoice-form-details"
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
            maxLength: {
              value: SUBJECT_MAX_LENGTH,
              message: formatMessage({
                id: "invoices.form.validation.subjectMaxLength",
              }),
            },
          }}
          render={({ field }) => (
            <SyncfusionInput
              id="invoice-subject"
              label={formatMessage({ id: "invoices.form.subject" })}
              placeholder={formatMessage({
                id: "invoices.form.subjectPlaceholder",
              })}
              value={field.value}
              change={(e: { value?: string }) => {
                const raw = (e as { value?: string })?.value ?? "";
                field.onChange(raw.slice(0, SUBJECT_MAX_LENGTH));
              }}
              error={!!errors.subject}
            />
          )}
        />
        <ErrorMessage
          errors={errors}
          name="subject"
          render={({ message }) => (
            <FieldErrorMessage
              message={message}
              className="mt-1"
              fieldName="subject"
            />
          )}
        />

        <div className="flex w-full flex-col gap-4">
          <div className="flex w-full flex-col gap-4 md:flex-row md:gap-5">
            {showClientPropertyCard ? (
              <div className="flex w-full flex-col gap-2">
                <ClientPropertyCard
                  clientDisplayText={clientDisplayText}
                  propertyDisplayText={propertyDisplayText}
                  propertyDisplayLines={
                    hasLinkedJobs && linkedJobAddressLines.length > 0
                      ? linkedJobAddressLines
                      : undefined
                  }
                  propertyLineSkeleton={propertyLineSkeleton}
                  propertyMultiline={
                    hasLinkedJobs && linkedJobAddressLines.length > 0
                  }
                  hidePropertyEdit={hasLinkedJobs}
                  menuOpen={clientSettingsMenuOpen}
                  onMenuToggle={() =>
                    setClientSettingsMenuOpen(!clientSettingsMenuOpen)
                  }
                  onMenuClose={() => setClientSettingsMenuOpen(false)}
                  onViewProfile={() => {
                    if (clientId) onViewClientInNewTab(clientId);
                  }}
                  onEdit={() => {
                    if (hasLinkedJobs) {
                      onClearLinkedJobs?.();
                    }
                    setValue("address_id", "");
                    clearErrors("address_id");
                    setSelectedPropertyText(null);
                    setForceShowClientPropertySelects(true);
                  }}
                />
                <Controller
                  name="address_id"
                  control={control}
                  rules={{
                    validate: (value) => {
                      if (typeof value === "string" && value.trim()) {
                        return true;
                      }
                      if (linkedJobAddressesDisplay) return true;
                      return formatMessage({
                        id: "invoices.form.validation.propertyRequired",
                      });
                    },
                  }}
                  render={({ field }) => (
                    <input type="hidden" {...field} value={field.value ?? ""} />
                  )}
                />
                <ErrorMessage
                  errors={errors}
                  name="client_id"
                  render={({ message }) => (
                    <FieldErrorMessage
                      message={message}
                      className="mt-0"
                      fieldName="client_id"
                    />
                  )}
                />
                <ErrorMessage
                  errors={errors}
                  name="address_id"
                  render={({ message }) => (
                    <FieldErrorMessage
                      message={message}
                      className="mt-0"
                      fieldName="address_id"
                    />
                  )}
                />
              </div>
            ) : (
              <>
                {showClientSelect ? (
                  <div className="w-full md:flex-1">
                    <Controller
                      name="client_id"
                      control={control}
                      rules={{
                        required: formatMessage({
                          id: "invoices.form.validation.customerRequired",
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
                            if (value !== field.value) {
                              onClientChangeReset?.();
                            }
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
                        <FieldErrorMessage
                          message={message}
                          className="mt-1"
                          fieldName="client_id"
                        />
                      )}
                    />
                  </div>
                ) : null}
                {showPropertySelect ? (
                  <div className="w-full md:flex-1">
                    <Controller
                      name="address_id"
                      control={control}
                      rules={{
                        required: formatMessage({
                          id: "invoices.form.validation.propertyRequired",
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
                        <FieldErrorMessage
                          message={message}
                          className="mt-1"
                          fieldName="address_id"
                        />
                      )}
                    />
                  </div>
                ) : null}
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
                        <FieldErrorMessage
                          message={message}
                          className="mt-0"
                          fieldName="invoice_number"
                        />
                      )}
                    />
                  </div>
                );
              }}
            />
            {!isEditMode && linkedJobs.length > 0 ? (
              <InvoiceLinkedJobsField jobs={linkedJobs} control={control} />
            ) : null}
          </div>

          <div className="w-full md:flex-1">
            <Controller
              name="user_id"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  id="invoice-salesperson"
                  label={formatMessage({ id: "jobs.form.salesperson" })}
                  placeholder={formatMessage({
                    id: "jobs.form.selectSalesperson",
                  })}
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
                <FieldErrorMessage
                  message={message}
                  className="mt-1"
                  fieldName="user_id"
                />
              )}
            />
          </div>
        </div>

        <div className="flex w-full align-center flex-col gap-4 md:flex-row md:gap-5">
          <div className="w-full md:flex-1">
            <Controller
              name="payment_terms"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  id="invoice-payment-terms"
                  label={formatMessage({
                    id: "invoices.detail.paymentTerms",
                  })}
                  placeholder={formatMessage({
                    id: "invoices.form.selectPaymentTerms",
                  })}
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                    setValue("set_payment_term_as_default", false);
                    if (paymentTermOptions.some((o) => o.value === value)) {
                      onPaymentTermSelectionFromList?.();
                    }
                    if (
                      !isInvoiceCustomDatePaymentTermSelected({
                        paymentTermsFormValue: value,
                        catalog: paymentTermCatalog,
                      })
                    ) {
                      setValue("due_date", "");
                      clearErrors("due_date");
                    }
                  }}
                  options={paymentTermOptions}
                  searchPlaceholder={formatMessage({
                    id: "addRequest.searchPlaceholder",
                  })}
                  error={!!errors.payment_terms}
                  getSelectedText={(value) => {
                    const resolved = resolveInvoiceSelectDisplayLabel(
                      value,
                      paymentTermOptions,
                      stalePaymentTermSnapshot,
                    );
                    if (resolved) return resolved;
                    const trimmed = value.trim();
                    return trimmed || undefined;
                  }}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="payment_terms"
              render={({ message }) => (
                <FieldErrorMessage
                  message={message}
                  className="mt-1"
                  fieldName="payment_terms"
                />
              )}
            />
            {showSavePaymentTermForClient ? (
              <div className="mt-3 flex flex-col gap-2">
                <Controller
                  name="set_payment_term_as_default"
                  control={control}
                  shouldUnregister
                  render={({ field }) => (
                    <SyncfusionCheckbox
                      id="invoice-save-payment-term-for-client"
                      checked={field.value === true}
                      enableRtl={isRtl}
                      label={formatMessage({
                        id: "invoices.form.paymentTerms.setAsClientDefault",
                      })}
                      change={(checked) => field.onChange(checked === true)}
                    />
                  )}
                />
                <p className="text-xs leading-relaxed text-[#6B7280]">
                  <FormattedMessage
                    id="invoices.form.paymentTerms.manageHint"
                    values={{
                      link: (chunks) => (
                        <Link
                          to="/settings/work-settings"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-[#4F46E5] underline underline-offset-2 hover:opacity-90"
                        >
                          {chunks}
                        </Link>
                      ),
                    }}
                  />
                </p>
              </div>
            ) : null}
          </div>
          <div className={`flex flex-col md:flex-1 ${issuedDateEditorOpen ? "" : "pt-8"}`}>
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              {!issuedDateEditorOpen ? (
                <>
                  <span className="text-sm font-medium text-[#374151]">
                    {formatMessage({ id: "invoices.form.issuedDate" })}
                  </span>
                  <span className="text-sm font-medium text-[#374151]">
                    {formatMessage({ id: "invoices.form.dateSent" })}
                  </span>
                  <button
                    type="button"
                    className="cursor-pointer border-none bg-transparent p-0 text-sm font-medium text-[#4F46E5] underline decoration-[#0F172A] underline-offset-2 hover:opacity-90"
                    onClick={() => openIssuedDateEditor(true)}
                  >
                    {formatMessage({ id: "edit" })}
                  </button>
                </>
              ) : null}
            </div>

            {issuedDateEditorOpen ? (
              <div
                className={`flex flex-col ${!issuedDateEditorOpen ? "md:w-1/2" : "w-full"} gap-3 sm:flex-row sm:items-end sm:gap-4 ${issuedDateEditorOpen ? "" : " justify-center"}`}
                dir={isRtl ? "rtl" : "ltr"}
              >
                <div className="min-w-0 flex-1">
                  <Controller
                    name="issued_date"
                    control={control}
                    rules={{
                      required: formatMessage({
                        id: "invoices.form.validation.issuedDateRequired",
                      }),
                    }}
                    render={({ field }) => (
                      <SyncfusionDatePicker
                        id="invoice-issued-date"
                        label={formatMessage({
                          id: "invoices.form.issuedDatePicker",
                        })}
                        value={field.value}
                        change={(iso) => field.onChange(iso)}
                        placeholder={formatMessage({
                          id: "invoices.form.issuedDatePlaceholder",
                        })}
                        error={!!errors.issued_date}
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="issued_date"
                    render={({ message }) => (
                      <FieldErrorMessage
                        message={message}
                        className="mt-0"
                        fieldName="issued_date"
                      />
                    )}
                  />
                </div>
                <button
                  type="button"
                  className="cursor-pointer h-[var(--input-height)] shrink-0 self-start rounded-sm border border-[var(--color-primary)] bg-[#000000] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#000000] sm:self-end"
                  onClick={() => {
                    setValue("issued_date", "");
                    clearErrors("issued_date");
                    openIssuedDateEditor(false);
                  }}
                >
                  {formatMessage({ id: "invoices.form.issuedDateClear" })}
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {showCustomDueDate ? (
          <div className="flex w-full flex-col gap-4 md:flex-row md:gap-5">
            <div className="w-full md:w-1/2 md:pe-2">
              <Controller
                name="due_date"
                control={control}
                rules={{
                  validate: (value) => {
                    if (
                      !isInvoiceCustomDatePaymentTermSelected({
                        paymentTermsFormValue: paymentTermsValue,
                        catalog: paymentTermCatalog,
                        stalePaymentTermLabel: stalePaymentTermSnapshot?.label,
                        editPaymentTermId,
                      })
                    ) {
                      return true;
                    }
                    if ((value ?? "").trim()) return true;
                    return formatMessage({
                      id: "invoices.form.validation.dueDateRequired",
                    });
                  },
                }}
                render={({ field }) => (
                  <SyncfusionDatePicker
                    key={`invoice-due-date-${field.value || "empty"}`}
                    id="invoice-due-date"
                    label={formatMessage({ id: "invoices.detail.dueDate" })}
                    value={field.value}
                    change={(iso) => {
                      field.onChange(iso);
                      if (iso.trim()) clearErrors("due_date");
                    }}
                    placeholder={formatMessage({
                      id: "invoices.form.dueDatePlaceholder",
                    })}
                    error={!!errors.due_date}
                  />
                )}
              />
              <ErrorMessage
                errors={errors}
                name="due_date"
                render={({ message }) => (
                  <FieldErrorMessage
                    message={message}
                    className="mt-0"
                    fieldName="due_date"
                  />
                )}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
