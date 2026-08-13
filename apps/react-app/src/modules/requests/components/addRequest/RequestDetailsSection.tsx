import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
    SearchableSelect,
    FieldErrorMessage,
    SyncfusionInput,
    type SearchableSelectOption,
} from "@jadwalh-field/ui";
import type { Control, FieldErrors } from "react-hook-form";
import type { AddRequestFormData } from "./constants";
import { ClientPropertyCard } from "./ClientPropertyCard";

export interface RequestDetailsSectionProps {
    containerWidth: string;
    control: Control<AddRequestFormData>;
    errors: FieldErrors<AddRequestFormData>;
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
    setValue: (name: keyof AddRequestFormData, value: string) => void;
    clearErrors: (name: keyof AddRequestFormData) => void;
    onOpenAddClientModal: () => void;
    onOpenAddPropertyModal: () => void;
    onViewClientProfile: (clientId: string) => void;
    selectedClientIdNum: number | null;
    registeredAt: string;
    /** Bump after adding a property so the property select remounts with the new value/label. */
    propertySelectResetKey: number;
    /** Property line on the client card: pulse until the address exists in `propertyOptions` for this client. */
    showClientPropertyLineSkeleton?: boolean;
    statusKey?: string;
}

export function RequestDetailsSection({
    containerWidth,
    control,
    errors,
    clientId,
    propertyId,
    clientOptions,
    statusKey,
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
    registeredAt,
    propertySelectResetKey,
    showClientPropertyLineSkeleton = false,
}: RequestDetailsSectionProps) {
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
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}>
            <div className="flex items-center px-4 md:px-6 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
                <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
                    {formatMessage({ id: "addRequest.requestDetails" })}
                </h2>
            </div>
            <div className="px-4 md:px-6 py-4 flex flex-col gap-5">
                <div className="flex flex-col md:flex-row gap-4 md:gap-4 w-full">
                    <div className="w-full md:flex-1">
                        <Controller
                            name="title"
                            control={control}
                            rules={{
                                required: false,
                                maxLength: {
                                    value: 100,
                                    message: formatMessage({
                                        id: "addRequest.validation.titleMaxLength",
                                    }),
                                },
                                pattern: {
                                    value: /^[\w\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF-]+$/,
                                    message: formatMessage({
                                        id: "addRequest.validation.titleNoSpecialChars",
                                    }),
                                },
                            }}
                            render={({ field }) => (
                                <SyncfusionInput
                                    id="request-title"
                                    label={formatMessage({
                                        id: "addRequest.titleLabel",
                                    })}
                                    placeholder={formatMessage({
                                        id: "addRequest.titlePlaceholder",
                                    })}
                                    value={field.value}
                                    maxLength={100}
                                    change={(e: { value?: string }) =>
                                        field.onChange(
                                            (e as { value?: string })?.value ??
                                                "",
                                        )
                                    }
                                    error={!!errors.title}
                                />
                            )}
                        />
                        <ErrorMessage
                            errors={errors}
                            name="title"
                            render={({ message }) => (
                                <FieldErrorMessage
                                    message={message}
                                    className="mt-1"
                                />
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
                                        if (clientId)
                                            onViewClientProfile(clientId);
                                    }}
                                    statusKey={Number(statusKey)}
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
                                                id="request-client"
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
                                                key={`request-property-${propertySelectResetKey}`}
                                                id="request-property"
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
                                                                o.value ===
                                                                value,
                                                        )?.text ?? null,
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
                                                error={!!errors.property_id}
                                                getSelectedText={(value) =>
                                                    propertyOptions.find(
                                                        (o) =>
                                                            o.value === value,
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
                                        name="property_id"
                                        render={({ message }) => (
                                            <FieldErrorMessage
                                                message={message}
                                                className="mt-1"
                                            />
                                        )}
                                    />
                                </div>
                            </>
                        )}
                    </div>
                </div>
                <div className="w-full md:max-w-[200px]">
                    <div
                        id="request-registered-at"
                        className="flex flex-col gap-1 pt-0 pb-2">
                        <span className="text-sm text-[var(--color-text-secondary)]">
                            {formatMessage({ id: "addRequest.registeredAt" })}
                        </span>
                        <span className="text-sm font-semibold text-[#000000]">
                            {registeredAt}
                        </span>
                        <ErrorMessage
                            errors={errors}
                            name="registered_at"
                            render={({ message }) => (
                                <FieldErrorMessage
                                    message={message}
                                    className="mt-1"
                                />
                            )}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
