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
import type { AddInvoiceFormData, InvoiceType } from "./constants";
import { InvoiceTypeEnum, SUBJECT_MAX_LENGTH } from "./constants";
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
import { resolveInvoiceLinkedAddressDisplayLines } from "@/modules/invoices/utils/invoiceJobSelection";
import type { InvoiceClientJob } from "@/modules/invoices/types/invoice-selectable-job";
import type { PropertyAddressApi } from "@/services/types";
import {
    hasValidInvoiceClientId,
    normalizeInvoiceAddressIds,
    resolveAddressNamesFromPropertyOptions,
    resolvePropertyAddressLineFromOptions,
    validateInvoiceAddressIdsRequired,
} from "@/modules/invoices/utils/invoiceAddressIds";

export interface InvoiceFormDetailsCardProps {
    containerWidth: string;
    control: Control<AddInvoiceFormData>;
    errors: FieldErrors<AddInvoiceFormData>;
    clientId: string;
    addressIds: string[];
    clientOptions: { value: string; text: string }[];
    propertyOptions: SearchableSelectOption[];
    propertyAddresses?: PropertyAddressApi[];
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
    /** User changed payment term manually (any selection). */
    onPaymentTermUserChange?: () => void;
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
    /** Address lines captured when jobs were selected (source of truth for card). */
    linkedJobAddressLines?: string[];
    clientJobsCatalog?: InvoiceClientJob[];
    /** Clears job-linked state and line items when the user picks a different client. */
    onClientChangeReset?: () => void;
    /** Card "Edit" — reset client/property, jobs, and products. */
    onEditClientProperty?: () => void;
    /** User attempts to switch invoice type (client presence is gated in this card). */
    onInvoiceTypeChange?: (type: InvoiceType) => void | Promise<void>;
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
    addressIds,
    clientOptions,
    propertyOptions,
    propertyAddresses = [],
    selectedClientName,
    selectedPropertyText,
    setSelectedClientName,
    setSelectedPropertyText,
    clientSettingsMenuOpen,
    setClientSettingsMenuOpen,
    forceShowClientPropertySelects,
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
    onPaymentTermUserChange,
    salespersonOptions,
    isEditMode = false,
    issuedDateAutoOpenKey,
    effectiveDefaultPaymentTermId = null,
    clientDefaultPaymentTermId = null,
    paymentTermCatalog = [],
    editPaymentTermId = null,
    linkedJobs = [],
    linkedJobAddressLines: linkedJobAddressLinesProp = [],
    clientJobsCatalog = [],
    onClientChangeReset,
    onEditClientProperty,
    onInvoiceTypeChange,
}: InvoiceFormDetailsCardProps) {
    const { formatMessage, locale } = useIntl();
    const isRtl = locale === "ar";
    const [issuedDateEditorOpen, setIssuedDateEditorOpen] = useState(false);
    const issuedDateAutoOpenedRef = useRef(false);
    const issuedDateValue = useWatch({ control, name: "issued_date" }) ?? "";
    const paymentTermsValue =
        useWatch({ control, name: "payment_terms" }) ?? "";
    const selectedInvoiceType = useWatch({ control, name: "type" });
    const [vatClientRequiredError, setVatClientRequiredError] = useState(false);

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

    useEffect(() => {
        setVatClientRequiredError(false);
        clearErrors("type");
    }, [clientId, selectedInvoiceType, clearErrors]);

    const hasLinkedJobs = linkedJobs.length > 0;
    const normalizedAddressIds = useMemo(
        () => normalizeInvoiceAddressIds(addressIds),
        [addressIds],
    );
    const linkedJobAddressLines = useMemo(() => {
        if (linkedJobAddressLinesProp.length > 0) {
            return linkedJobAddressLinesProp;
        }

        const fromJobs = resolveInvoiceLinkedAddressDisplayLines(
            normalizedAddressIds,
            linkedJobs,
            propertyOptions,
            clientJobsCatalog,
        );
        if (fromJobs.length > 0) return fromJobs;

        const fallbackText = selectedPropertyText?.trim();
        if (!fallbackText) return [];

        return fallbackText
            .split("·")
            .map((part) => part.trim())
            .filter(Boolean);
    }, [
        clientJobsCatalog,
        linkedJobAddressLinesProp,
        linkedJobs,
        normalizedAddressIds,
        propertyOptions,
        selectedPropertyText,
    ]);
    const linkedJobAddressesDisplay = linkedJobAddressLines.join(" · ");

    const propertyNamesFromOptions = useMemo(
        () =>
            resolveAddressNamesFromPropertyOptions(
                normalizedAddressIds,
                propertyOptions,
                propertyAddresses,
            ),
        [normalizedAddressIds, propertyOptions, propertyAddresses],
    );

    const cardPropertyLines = useMemo(() => {
        if (hasLinkedJobs && linkedJobAddressLines.length > 0) {
            return linkedJobAddressLines;
        }
        return propertyNamesFromOptions;
    }, [hasLinkedJobs, linkedJobAddressLines, propertyNamesFromOptions]);

    const cardPropertyDisplayText =
        cardPropertyLines.length > 1
            ? cardPropertyLines.join(" · ")
            : (cardPropertyLines[0] ?? "");

    const hasClientOnForm = Boolean(clientId?.trim());
    const primaryAddressId = normalizedAddressIds[0] ?? "";
    const hasPropertyOnForm =
        normalizedAddressIds.length > 0 ||
        Boolean(selectedPropertyText?.trim());
    const showClientPropertyCard =
        hasClientOnForm &&
        !forceShowClientPropertySelects &&
        (hasLinkedJobs || hasPropertyOnForm);
    const showClientSelect = !showClientPropertyCard;
    const showPropertySelect = !showClientPropertyCard;

    const clientDisplayText =
        selectedClientName ??
        clientOptions.find((o) => o.value === clientId)?.text ??
        clientId;
    const propertyDisplayText = hasLinkedJobs
        ? linkedJobAddressesDisplay ||
          cardPropertyDisplayText ||
          selectedPropertyText ||
          primaryAddressId
        : cardPropertyDisplayText ||
          selectedPropertyText ||
          resolvePropertyAddressLineFromOptions(
              Number(primaryAddressId),
              propertyOptions,
          ) ||
          primaryAddressId;
    const propertyLineSkeleton =
        showClientPropertyLineSkeleton &&
        !cardPropertyDisplayText &&
        !linkedJobAddressesDisplay;

    return (
        <div
            id="invoice-form-details"
            className={`${containerWidth} overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}>
            <div className="flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6">
                <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
                    {formatMessage({
                        id: "invoices.form.invoiceDetailsSection",
                    })}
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
                            label={formatMessage({
                                id: "invoices.form.subject",
                            })}
                            placeholder={formatMessage({
                                id: "invoices.form.subjectPlaceholder",
                            })}
                            maxLength={SUBJECT_MAX_LENGTH}
                            value={field.value}
                            change={(e: { value?: string }) => {
                                const raw =
                                    (e as { value?: string })?.value ?? "";
                                field.onChange(
                                    raw.slice(0, SUBJECT_MAX_LENGTH),
                                );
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

                <Controller
                    name="type"
                    control={control}
                    render={({ field }) => (
                        <div className="flex flex-col gap-1">
                            <span className="text-sm font-medium text-[#374151]">
                                {formatMessage({
                                    id: "invoices.form.invoiceType.label",
                                })}
                            </span>
                            <div
                                className="flex gap-6"
                                dir={isRtl ? "rtl" : "ltr"}>
                                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#374151]">
                                    <input
                                        type="radio"
                                        name={field.name}
                                        checked={
                                            field.value ===
                                            InvoiceTypeEnum.SimplifiedVatInvoice
                                        }
                                        onChange={() => {
                                            setVatClientRequiredError(false);
                                            field.onChange(
                                                InvoiceTypeEnum.SimplifiedVatInvoice,
                                            );
                                        }}
                                        className="size-4 accent-[#4F46E5]"
                                    />
                                    {formatMessage({
                                        id: "invoices.form.invoiceType.simplified",
                                    })}
                                </label>
                                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#374151]">
                                    <input
                                        type="radio"
                                        name={field.name}
                                        checked={
                                            field.value ===
                                            InvoiceTypeEnum.VatInvoice
                                        }
                                        onChange={() => {
                                            setVatClientRequiredError(false);
                                            const hasClient = Boolean(
                                                clientId?.trim(),
                                            );
                                            if (!hasClient) {
                                                setVatClientRequiredError(true);
                                                return;
                                            }
                                            onInvoiceTypeChange?.(
                                                InvoiceTypeEnum.VatInvoice,
                                            );
                                        }}
                                        className="size-4 accent-[#4F46E5]"
                                    />
                                    {formatMessage({
                                        id: "invoices.form.invoiceType.vat",
                                    })}
                                </label>
                            </div>
                            {vatClientRequiredError ? (
                                <FieldErrorMessage
                                    message={formatMessage({
                                        id: "invoices.form.invoiceType.selectClientFirst",
                                    })}
                                    className="mt-1"
                                    fieldName="type"
                                />
                            ) : null}
                            {errors.type ? (
                                <ErrorMessage
                                    errors={errors}
                                    name="type"
                                    render={({ message }) => (
                                        <FieldErrorMessage
                                            message={message}
                                            className="mt-1"
                                            fieldName="type"
                                        />
                                    )}
                                />
                            ) : null}
                        </div>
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
                                        cardPropertyLines.length > 0
                                            ? cardPropertyLines
                                            : undefined
                                    }
                                    propertyLineSkeleton={propertyLineSkeleton}
                                    propertyMultiline={
                                        cardPropertyLines.length > 1
                                    }
                                    hidePropertyEdit={hasLinkedJobs}
                                    clientOnlyEdit={hasLinkedJobs}
                                    menuOpen={clientSettingsMenuOpen}
                                    onMenuToggle={() =>
                                        setClientSettingsMenuOpen(
                                            !clientSettingsMenuOpen,
                                        )
                                    }
                                    onMenuClose={() =>
                                        setClientSettingsMenuOpen(false)
                                    }
                                    onViewProfile={() => {
                                        if (clientId)
                                            onViewClientInNewTab(clientId);
                                    }}
                                    onEdit={() => {
                                        onEditClientProperty?.();
                                    }}
                                />
                                <Controller
                                    name="client_id"
                                    control={control}
                                    rules={{
                                        validate: (value) =>
                                            hasValidInvoiceClientId(value)
                                                ? true
                                                : formatMessage({
                                                      id: "invoices.form.validation.customerRequired",
                                                  }),
                                    }}
                                    render={({
                                        field: { ref, onBlur, value, name },
                                    }) => (
                                        <input
                                            type="hidden"
                                            ref={ref}
                                            name={name}
                                            onBlur={onBlur}
                                            value={value ?? ""}
                                            readOnly
                                        />
                                    )}
                                />
                                <Controller
                                    name="address_ids"
                                    control={control}
                                    rules={{
                                        validate: (value) =>
                                            validateInvoiceAddressIdsRequired(
                                                value,
                                                formatMessage({
                                                    id: "invoices.form.validation.propertyRequired",
                                                }),
                                            ),
                                    }}
                                    render={({
                                        field: { ref, onBlur, value, name },
                                    }) => (
                                        <input
                                            type="hidden"
                                            ref={ref}
                                            name={name}
                                            onBlur={onBlur}
                                            value={
                                                Array.isArray(value)
                                                    ? value.join(",")
                                                    : ""
                                            }
                                            readOnly
                                        />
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
                                    name="address_ids"
                                    render={({ message }) => (
                                        <FieldErrorMessage
                                            message={message}
                                            className="mt-0"
                                            fieldName="address_ids"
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
                                                    label={formatMessage({
                                                        id: "addRequest.clientName",
                                                    })}
                                                    placeholder={formatMessage({
                                                        id: "invoices.form.selectClient",
                                                    })}
                                                    value={field.value}
                                                    onChange={(value) => {
                                                        if (
                                                            value !==
                                                            field.value
                                                        ) {
                                                            onClientChangeReset?.();
                                                        }
                                                        field.onChange(value);
                                                        if (value) {
                                                            clearErrors(
                                                                "client_id",
                                                            );
                                                        }
                                                        setSelectedClientName(
                                                            clientOptions.find(
                                                                (o) =>
                                                                    o.value ===
                                                                    value,
                                                            )?.text ?? null,
                                                        );
                                                    }}
                                                    options={clientOptions}
                                                    searchPlaceholder={formatMessage(
                                                        {
                                                            id: "addRequest.searchPlaceholder",
                                                        },
                                                    )}
                                                    addNewLabel={formatMessage({
                                                        id: "addRequest.addNewClient",
                                                    })}
                                                    onAddNew={() => {
                                                        onOpenAddClientModal();
                                                        clearErrors(
                                                            "client_id",
                                                        );
                                                        clearErrors(
                                                            "address_ids",
                                                        );
                                                    }}
                                                    error={!!errors.client_id}
                                                    variant="combobox"
                                                    getSelectedText={(value) =>
                                                        value === clientId &&
                                                        selectedClientName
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
                                            name="address_ids"
                                            control={control}
                                            rules={{
                                                validate: (value) =>
                                                    validateInvoiceAddressIdsRequired(
                                                        value,
                                                        formatMessage({
                                                            id: "invoices.form.validation.propertyRequired",
                                                        }),
                                                    ),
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
                                                    value={
                                                        normalizeInvoiceAddressIds(
                                                            field.value,
                                                        )[0] ?? ""
                                                    }
                                                    disabled={!clientId}
                                                    onChange={(value) => {
                                                        field.onChange(
                                                            value
                                                                ? [value]
                                                                : [],
                                                        );
                                                        if (value) {
                                                            clearErrors(
                                                                "address_ids",
                                                            );
                                                        }
                                                        const option =
                                                            propertyOptions.find(
                                                                (o) =>
                                                                    o.value ===
                                                                    value,
                                                            );
                                                        setSelectedPropertyText(
                                                            option?.description?.trim() ||
                                                                option?.text?.trim() ||
                                                                null,
                                                        );
                                                    }}
                                                    options={propertyOptions}
                                                    searchPlaceholder={formatMessage(
                                                        {
                                                            id: "addRequest.searchPlaceholder",
                                                        },
                                                    )}
                                                    addNewLabel={formatMessage({
                                                        id: "addRequest.addNewProperty",
                                                    })}
                                                    onAddNew={() => {
                                                        if (
                                                            selectedClientIdNum !=
                                                            null
                                                        ) {
                                                            onOpenAddPropertyModal();
                                                        }
                                                    }}
                                                    error={!!errors.address_ids}
                                                    getSelectedText={(value) =>
                                                        propertyOptions.find(
                                                            (o) =>
                                                                o.value ===
                                                                value,
                                                        )?.text ??
                                                        (value &&
                                                        selectedPropertyText
                                                            ? selectedPropertyText
                                                            : undefined)
                                                    }
                                                />
                                            )}
                                        />
                                        <ErrorMessage
                                            errors={errors}
                                            name="address_ids"
                                            render={({ message }) => (
                                                <FieldErrorMessage
                                                    message={message}
                                                    className="mt-1"
                                                    fieldName="address_ids"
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
                                    const v =
                                        typeof value === "string" ? value : "";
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
                                    typeof field.value === "string"
                                        ? field.value
                                        : "",
                                );
                                return (
                                    <div className="flex flex-col gap-1">
                                        <label
                                            htmlFor="invoice-number"
                                            className="text-sm font-medium text-[#374151]">
                                            {formatMessage({
                                                id: "invoices.form.invoiceNumber",
                                            })}
                                        </label>
                                        <div
                                            className={`relative flex h-[var(--input-height)] min-h-[var(--input-height)] w-full flex-row items-stretch rounded-sm border bg-[var(--color-bg-input)] ${
                                                errors.invoice_number
                                                    ? "border-red-500"
                                                    : "border-[var(--color-border-subtle)] focus-within:border-[var(--color-border-focus)]"
                                            }`}>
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
                                                        digitsOnlyInvoiceNumber(
                                                            e.target.value,
                                                        ),
                                                    )
                                                }
                                                placeholder={formatMessage({
                                                    id: "invoices.form.invoiceNumberDigitsPlaceholder",
                                                })}
                                                className={`min-w-0 flex-1 border-0 bg-transparent py-0 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[#9ca3af] focus:ring-0 ${
                                                    isRtl
                                                        ? "text-right pe-3 ps-2"
                                                        : "text-left ps-2 pe-3"
                                                }`}
                                                aria-invalid={
                                                    errors.invoice_number
                                                        ? true
                                                        : undefined
                                                }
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
                            <InvoiceLinkedJobsField
                                jobs={linkedJobs}
                                control={control}
                            />
                        ) : null}
                    </div>

                    <div className="w-full md:flex-1">
                        <Controller
                            name="user_id"
                            control={control}
                            render={({ field }) => (
                                <SearchableSelect
                                    id="invoice-salesperson"
                                    label={formatMessage({
                                        id: "jobs.form.salesperson",
                                    })}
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
                                        salespersonOptions.find(
                                            (o) => o.value === value,
                                        )?.text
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
                                        onPaymentTermUserChange?.();
                                        setValue(
                                            "set_payment_term_as_default",
                                            false,
                                        );
                                        if (
                                            paymentTermOptions.some(
                                                (o) => o.value === value,
                                            )
                                        ) {
                                            onPaymentTermSelectionFromList?.();
                                        }
                                        if (
                                            !isInvoiceCustomDatePaymentTermSelected(
                                                {
                                                    paymentTermsFormValue:
                                                        value,
                                                    catalog: paymentTermCatalog,
                                                },
                                            )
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
                                        const resolved =
                                            resolveInvoiceSelectDisplayLabel(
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
                                            change={(checked) =>
                                                field.onChange(checked === true)
                                            }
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
                                                    className="font-medium text-[#4F46E5] underline underline-offset-2 hover:opacity-90">
                                                    {chunks}
                                                </Link>
                                            ),
                                        }}
                                    />
                                </p>
                            </div>
                        ) : null}
                    </div>
                    <div
                        className={`flex flex-col md:flex-1 ${issuedDateEditorOpen ? "" : "pt-8"}`}>
                        <div className="flex flex-wrap gap-x-2 gap-y-1">
                            {!issuedDateEditorOpen ? (
                                <>
                                    <span className="text-sm font-medium text-[#374151]">
                                        {formatMessage({
                                            id: "invoices.form.issuedDate",
                                        })}
                                    </span>
                                    <span className="text-sm font-medium text-[#374151]">
                                        {formatMessage({
                                            id: "invoices.form.dateSent",
                                        })}
                                    </span>
                                    <button
                                        type="button"
                                        className="cursor-pointer border-none bg-transparent p-0 text-sm font-medium text-[#4F46E5] underline decoration-[#0F172A] underline-offset-2 hover:opacity-90"
                                        onClick={() =>
                                            openIssuedDateEditor(true)
                                        }>
                                        {formatMessage({ id: "edit" })}
                                    </button>
                                </>
                            ) : null}
                        </div>

                        {issuedDateEditorOpen ? (
                            <div
                                className={`flex flex-col ${!issuedDateEditorOpen ? "md:w-1/2" : "w-full"} gap-3 sm:flex-row sm:items-start sm:gap-4 ${issuedDateEditorOpen ? "" : " justify-center"}`}
                                dir={isRtl ? "rtl" : "ltr"}>
                                <div className="min-w-0 flex-1 gap-1 flex flex-col">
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
                                                change={(iso) =>
                                                    field.onChange(iso)
                                                }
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
                                    className="cursor-pointer h-[var(--input-height)] rounded-sm border border-[var(--color-primary)] bg-[#000000] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#000000] mt-6"
                                    onClick={() => {
                                        setValue("issued_date", "");
                                        clearErrors("issued_date");
                                        openIssuedDateEditor(false);
                                    }}>
                                    {formatMessage({
                                        id: "invoices.form.issuedDateClear",
                                    })}
                                </button>
                            </div>
                        ) : null}
                    </div>
                </div>

                {showCustomDueDate ? (
                    <div className="flex w-full flex-col gap-4 md:flex-row md:gap-5">
                        <div className="w-full md:w-1/2 md:pe-2 gap-1 flex flex-col">
                            <Controller
                                name="due_date"
                                control={control}
                                rules={{
                                    validate: (value) => {
                                        if (
                                            !isInvoiceCustomDatePaymentTermSelected(
                                                {
                                                    paymentTermsFormValue:
                                                        paymentTermsValue,
                                                    catalog: paymentTermCatalog,
                                                    stalePaymentTermLabel:
                                                        stalePaymentTermSnapshot?.label,
                                                    editPaymentTermId,
                                                },
                                            )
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
                                        label={formatMessage({
                                            id: "invoices.detail.dueDate",
                                        })}
                                        value={field.value}
                                        change={(iso) => {
                                            field.onChange(iso);
                                            if (iso.trim())
                                                clearErrors("due_date");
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
