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
import type { AddJobFormData } from "./constants";
import { ClientPropertyCard } from "@/modules/requests/components/addRequest/ClientPropertyCard";
import { useSearchParams } from "react-router-dom";

export interface JobDetailsSectionProps {
    containerWidth: string;
    control: Control<AddJobFormData>;
    errors: FieldErrors<AddJobFormData>;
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
    setValue: (name: keyof AddJobFormData, value: string) => void;
    clearErrors: (name: keyof AddJobFormData) => void;
    onOpenAddClientModal: () => void;
    onOpenAddPropertyModal: () => void;
    onViewClientInNewTab: (clientId: string) => void;
    selectedClientIdNum: number | null;
    propertySelectResetKey: number;
    salespersonOptions: { value: string; text: string }[];
    /** Property line on the client card: pulse until the address exists in `propertyOptions` for this client. */
    showClientPropertyLineSkeleton?: boolean;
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
    setForceShowClientPropertySelects,
    setValue,
    clearErrors,
    onOpenAddClientModal,
    onOpenAddPropertyModal,
    onViewClientInNewTab,
    selectedClientIdNum,
    propertySelectResetKey,
    salespersonOptions,
    showClientPropertyLineSkeleton = false,
}: JobDetailsSectionProps) {
    const { formatMessage, locale } = useIntl();
    const isRtl = locale === "ar";
    const [searchParams] = useSearchParams();

    const requestIdFromQuery = searchParams.get("request_id")?.trim() ?? "";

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
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}>
            <div className="flex items-center px-4 md:px-6 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
                <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
                    {formatMessage({ id: "jobs.form.jobDetails" })}
                </h2>
            </div>
            <div className="p-6 flex flex-col gap-5">
                <div className="flex flex-col md:flex-row gap-4 md:gap-5 w-full">
                    <div className="w-full md:flex-1">
                        <Controller
                            name="name"
                            control={control}
                            rules={{
                                maxLength: {
                                    value: 100,
                                    message: formatMessage({
                                        id: "addRequest.validation.titleMaxLength",
                                    }),
                                },
                                validate: (value) => {
                                    const trimmed =
                                        typeof value === "string"
                                            ? value.trim()
                                            : "";
                                    if (trimmed === "") return true;
                                    return /^[\w\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF-]+$/.test(
                                        trimmed,
                                    )
                                        ? true
                                        : formatMessage({
                                              id: "addRequest.validation.titleNoSpecialChars",
                                          });
                                },
                            }}
                            render={({ field }) => (
                                <SyncfusionInput
                                    id="job-name"
                                    label={formatMessage({
                                        id: "jobs.form.name",
                                    })}
                                    placeholder={formatMessage({
                                        id: "jobs.form.namePlaceholder",
                                    })}
                                    value={field.value}
                                    maxLength={100}
                                    change={(e: { value?: string }) =>
                                        field.onChange(
                                            (e as { value?: string })?.value ??
                                                "",
                                        )
                                    }
                                    error={!!errors.name}
                                />
                            )}
                        />
                        <ErrorMessage
                            errors={errors}
                            name="name"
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
                    <div className="flex flex-col md:flex-row gap-4 md:gap-5 w-full">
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
                                            onViewClientInNewTab(clientId);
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
                                        <FieldErrorMessage
                                            message={message}
                                            className="mt-0"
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
                                                id="job-client"
                                                label={formatMessage({
                                                    id: "addRequest.clientName",
                                                })}
                                                placeholder={formatMessage({
                                                    id: "addRequest.selectClient",
                                                })}
                                                value={field.value}
                                                disabled={!!requestIdFromQuery}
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
                                                error={!!errors.address_id}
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
                                        name="address_id"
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

                <div className="flex flex-col md:flex-row gap-4 md:gap-5 w-full">
                    <div className="w-full md:flex-1">
                        <Controller
                            name="number"
                            control={control}
                            rules={{
                                validate: (value) => {
                                    const v =
                                        typeof value === "string" ? value : "";
                                    if (v === "") {
                                        return formatMessage({
                                            id: "jobs.form.validation.jobNumberRequired",
                                        });
                                    }
                                    if (/^\d+$/.test(v)) return true;
                                    return formatMessage({
                                        id: "jobs.form.validation.jobNumberDigitsOnly",
                                    });
                                },
                            }}
                            render={({ field }) => {
                                const digits = digitsOnlyJobNumber(
                                    typeof field.value === "string"
                                        ? field.value
                                        : "",
                                );
                                return (
                                    <div className="flex flex-col gap-1">
                                        <label
                                            htmlFor="job-number"
                                            className="text-sm font-medium text-[#374151]">
                                            {formatMessage({
                                                id: "jobs.form.jobNumber",
                                            })}
                                        </label>
                                        <div
                                            className={`relative flex flex-row h-[var(--input-height)] min-h-[var(--input-height)] w-full items-stretch rounded-sm border bg-[var(--color-bg-input)] ${
                                                errors.number
                                                    ? "border-red-500"
                                                    : "border-[var(--color-border-subtle)] focus-within:border-[var(--color-border-focus)]"
                                            }`}>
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
                                                onChange={(e) =>
                                                    field.onChange(
                                                        digitsOnlyJobNumber(
                                                            e.target.value,
                                                        ),
                                                    )
                                                }
                                                placeholder={formatMessage({
                                                    id: "jobs.form.jobNumberDigitsPlaceholder",
                                                })}
                                                className={`min-w-0 flex-1 border-0 bg-transparent py-0 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[#9ca3af] focus:ring-0 ${
                                                    isRtl
                                                        ? "text-right pe-3 ps-2"
                                                        : "text-left ps-2 pe-3"
                                                }`}
                                                aria-invalid={
                                                    errors.number
                                                        ? true
                                                        : undefined
                                                }
                                            />
                                        </div>
                                        <ErrorMessage
                                            errors={errors}
                                            name="number"
                                            render={({ message }) => (
                                                <FieldErrorMessage
                                                    message={message}
                                                    className="mt-0"
                                                />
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
                                />
                            )}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
