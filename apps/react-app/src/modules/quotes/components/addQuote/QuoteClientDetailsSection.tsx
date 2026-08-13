import { useIntl } from "react-intl";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
    FieldErrorMessage,
    SearchableSelect,
    type SearchableSelectOption,
} from "@jadwalh-field/ui";
import type { UseFormClearErrors, UseFormSetValue } from "react-hook-form";
import { ClientPropertyCard } from "@/modules/requests/components/addRequest/ClientPropertyCard";
import type { AddQuoteFormData } from "./constants";
import { CLIENT_MESSAGE_MAX_LENGTH, CONTRACT_MAX_LENGTH } from "./constants";

const textareaClassName =
    "min-h-[120px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none placeholder:text-[#9CA3AF] focus:border-[#060606] focus:ring-0";

export interface QuoteClientDetailsSectionProps {
    containerWidth: string;
    control: Control<AddQuoteFormData>;
    errors: FieldErrors<AddQuoteFormData>;
    clientId: string;
    propertyId: string;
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
    setValue: UseFormSetValue<AddQuoteFormData>;
    clearErrors: UseFormClearErrors<AddQuoteFormData>;
    onOpenAddClientModal: () => void;
    onOpenAddPropertyModal: () => void;
    onViewClientProfile: (clientId: string) => void;
    selectedClientIdNum: number | null;
    propertySelectResetKey: number;
    showClientPropertyLineSkeleton?: boolean;
}

export function QuoteClientDetailsSection({
    containerWidth,
    control,
    errors,
    clientId,
    propertyId,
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
    onViewClientProfile,
    selectedClientIdNum,
    propertySelectResetKey,
    showClientPropertyLineSkeleton = false,
}: QuoteClientDetailsSectionProps) {
    const { formatMessage } = useIntl();
    const hasClientAndProperty = Boolean(clientId && propertyId);
    const showClientPropertyCard =
        hasClientAndProperty && !forceShowClientPropertySelects;

    const clientDisplayText =
        selectedClientName ??
        clientOptions.find((o) => o.value === clientId)?.text ??
        clientId;
    const propertyDisplayText =
        selectedPropertyText ??
        propertyOptions.find((o) => o.value === propertyId)?.text ??
        propertyId;

    return (
        <div
            className={`${containerWidth} rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}>
            <div className="flex items-center rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6">
                <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
                    {formatMessage({ id: "quotes.form.clientDetails" })}
                </h2>
            </div>
            <div className="flex flex-col gap-5 px-4 py-4 md:px-6">
                <div className="flex flex-col gap-4">
                    {showClientPropertyCard ? (
                        <div className="flex w-full flex-col gap-2">
                            <ClientPropertyCard
                                clientDisplayText={clientDisplayText}
                                propertyDisplayText={propertyDisplayText}
                                propertyLineSkeleton={
                                    showClientPropertyLineSkeleton
                                }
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
                                    if (clientId) onViewClientProfile(clientId);
                                }}
                                onEdit={() => {
                                    setValue("property_id", "");
                                    clearErrors("property_id");
                                    setSelectedPropertyText(null);
                                    setForceShowClientPropertySelects(true);
                                }}
                            />
                            <ErrorMessage
                                errors={errors}
                                name="client_id"
                                render={({ message }) => (
                                    <FieldErrorMessage
                                        message={message}
                                        className="mt-0"
                                    />
                                )}
                            />
                            <ErrorMessage
                                errors={errors}
                                name="property_id"
                                render={({ message }) => (
                                    <FieldErrorMessage
                                        message={message}
                                        className="mt-0"
                                    />
                                )}
                            />
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4 md:flex-row">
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
                                            id="quote-client"
                                            label={formatMessage({
                                                id: "addRequest.clientName",
                                            })}
                                            placeholder={formatMessage({
                                                id: "addRequest.selectClient",
                                            })}
                                            value={field.value}
                                            onChange={(value) => {
                                                field.onChange(value);
                                                setSelectedClientName(
                                                    clientOptions.find(
                                                        (o) =>
                                                            o.value === value,
                                                    )?.text ?? null,
                                                );
                                            }}
                                            options={clientOptions}
                                            searchPlaceholder={formatMessage({
                                                id: "addRequest.searchPlaceholder",
                                            })}
                                            addNewLabel={formatMessage({
                                                id: "addRequest.addNewClient",
                                            })}
                                            onAddNew={onOpenAddClientModal}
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
                                        />
                                    )}
                                />
                            </div>
                            <div className="w-full md:flex-1">
                                <Controller
                                    name="property_id"
                                    control={control}
                                    rules={{
                                        required: formatMessage({
                                            id: "addRequest.validation.addressRequired",
                                        }),
                                    }}
                                    render={({ field }) => (
                                        <SearchableSelect
                                            key={`quote-property-${propertySelectResetKey}`}
                                            id="quote-property"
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
                                                    propertyOptions.find(
                                                        (o) =>
                                                            o.value === value,
                                                    )?.text ?? null,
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
                                                if (
                                                    selectedClientIdNum != null
                                                ) {
                                                    onOpenAddPropertyModal();
                                                }
                                            }}
                                            error={!!errors.property_id}
                                            getSelectedText={(value) =>
                                                propertyOptions.find(
                                                    (o) => o.value === value,
                                                )?.text ??
                                                (value && selectedPropertyText
                                                    ? selectedPropertyText
                                                    : undefined)
                                            }
                                        />
                                    )}
                                />
                                <ErrorMessage
                                    errors={errors}
                                    name="property_id"
                                    render={({ message }) => (
                                        <FieldErrorMessage
                                            message={message}
                                            className="mt-1"
                                        />
                                    )}
                                />
                            </div>
                        </div>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="quote-client-message"
                        className="mb-1 block text-sm font-medium text-[#374151]">
                        {formatMessage({ id: "quotes.form.clientMessage" })}
                    </label>
                    <Controller
                        name="client_message"
                        control={control}
                        render={({ field }) => (
                            <textarea
                                id="quote-client-message"
                                {...field}
                                value={field.value ?? ""}
                                onChange={(e) =>
                                    field.onChange(
                                        e.target.value.slice(
                                            0,
                                            CLIENT_MESSAGE_MAX_LENGTH,
                                        ),
                                    )
                                }
                                maxLength={CLIENT_MESSAGE_MAX_LENGTH}
                                rows={5}
                                className={textareaClassName}
                            />
                        )}
                    />
                </div>

                <div>
                    <label
                        htmlFor="quote-contract-disclaimer"
                        className="mb-1 block text-sm font-medium text-[#374151]">
                        {formatMessage({
                            id: "quotes.form.contractDisclaimer",
                        })}
                    </label>
                    <Controller
                        name="contract_disclaimer"
                        control={control}
                        render={({ field }) => (
                            <textarea
                                id="quote-contract-disclaimer"
                                {...field}
                                value={field.value ?? ""}
                                onChange={(e) =>
                                    field.onChange(
                                        e.target.value.slice(
                                            0,
                                            CONTRACT_MAX_LENGTH,
                                        ),
                                    )
                                }
                                maxLength={CONTRACT_MAX_LENGTH}
                                rows={5}
                                className={textareaClassName}
                            />
                        )}
                    />
                </div>
            </div>
        </div>
    );
}
