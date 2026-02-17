import { useState, useRef, useEffect } from "react";
import { useIntl } from "react-intl";
import { useForm, Controller, FormProvider } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { HiMiniArrowRight, HiMiniArrowLeft } from "react-icons/hi2";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";
import {
    SyncfusionInput,
    SyncfusionButton,
    FieldErrorMessage,
    PhoneInput,
    FormLabel,
    SyncfusionCheckbox,
    Modal,
} from "@jadwalh-field/ui";
import { useCountries } from "@/services/auth-service";
import {
    useAddTeamMember,
    useEditTeamMember,
    useDeactivateUser,
    useGetUserSchedule,
    useUpdateUserSchedule,
} from "@/services/team-service";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
import { useMediaQuery } from "usehooks-ts";
import { EditScheduleModal } from "./EditScheduleModal";
import type {
    AddMemberFormData,
    MemberSchedule,
    DaySchedule,
    TeamMemberDetail,
} from "../../types";
import type { ApiScheduleResponse, ApiScheduleWrite } from "@/services/types";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import {
    DAY_KEYS,
    DAY_LABEL_IDS,
    DEFAULT_MEMBER_SCHEDULE,
    PERMISSION_OPTIONS,
} from "../../constants";

const DEFAULT_DAY_CLOSED: DaySchedule = { is_open: 0, start: null, end: null };

const stripSeconds = (t: string | null): string | null =>
    t ? t.slice(0, 5) : null;

function apiScheduleToLocal(api: ApiScheduleResponse): MemberSchedule {
    const base: MemberSchedule = {
        sunday: { ...DEFAULT_DAY_CLOSED },
        monday: { ...DEFAULT_DAY_CLOSED },
        tuesday: { ...DEFAULT_DAY_CLOSED },
        wednesday: { ...DEFAULT_DAY_CLOSED },
        thursday: { ...DEFAULT_DAY_CLOSED },
        friday: { ...DEFAULT_DAY_CLOSED },
        saturday: { ...DEFAULT_DAY_CLOSED },
    };
    for (const entry of api) {
        const key = entry.day as keyof MemberSchedule;
        if (key in base) {
            base[key] = {
                is_open: entry.is_open ? 1 : 0,
                start: stripSeconds(entry.start),
                end: stripSeconds(entry.end),
            };
        }
    }
    return base;
}

function isValidApiSchedule(data: unknown): data is ApiScheduleResponse {
    return Array.isArray(data) && data.length > 0 && "day" in data[0];
}

function localScheduleToApi(local: MemberSchedule): ApiScheduleWrite {
    const convert = (day: DaySchedule) => ({
        is_open: day.is_open === 1,
        start: day.start,
        end: day.end,
    });
    return {
        sunday: convert(local.sunday),
        monday: convert(local.monday),
        tuesday: convert(local.tuesday),
        wednesday: convert(local.wednesday),
        thursday: convert(local.thursday),
        friday: convert(local.friday),
        saturday: convert(local.saturday),
    };
}

function toPlusCode(raw: string): string {
    if (!raw) return "+1";
    return raw.startsWith("+") ? raw : `+${raw}`;
}

const MAX_PHOTO_SIZE = 2 * 1024 * 1024; // 2MB
const MAX_ADDRESS_LENGTH = 100;

interface AddMemberFormProps {
    onBack: () => void;
    /** "add" for creating a new member, "edit" for updating an existing one */
    mode?: "add" | "edit";
    /** Existing member data to pre-fill the form in edit mode */
    memberData?: TeamMemberDetail | null;
}

export function AddMemberForm({
    onBack,
    mode = "add",
    memberData = null,
}: AddMemberFormProps) {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";
    const isMobile = useMediaQuery("(max-width: 1000px)");

    const addMemberMutation = useAddTeamMember();
    const editMemberMutation = useEditTeamMember();
    const deactivateMutation = useDeactivateUser(onBack);
    const updateScheduleMutation = useUpdateUserSchedule();

    const { data: countriesList } = useCountries();
    const countryOptions =
        countriesList?.map((c) => ({
            value: toPlusCode(c.country_phone_code_label ?? c.phone_code),
            text: `${c.name} (${toPlusCode(c.country_phone_code_label ?? c.phone_code)})`,
        })) ?? [];

    const [defaultCountryCode] = useState(getBrowserDialCode);

    const isEditMode = mode === "edit";
    const isOwner = memberData?.isOwner ?? false;

    const { data: apiSchedule } = useGetUserSchedule(
        isEditMode ? memberData?.id ?? null : null,
    );

    const initialSchedule =
        isEditMode && memberData?.schedule
            ? memberData.schedule
            : DEFAULT_MEMBER_SCHEDULE;

    const [schedule, setSchedule] = useState<MemberSchedule>(initialSchedule);
    const [isScheduleHydrated, setIsScheduleHydrated] = useState(!isEditMode);
    const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
    const [photoPreview, setPhotoPreview] = useState<string | null>(
        memberData?.photo_url ?? null,
    );
    const [photoError, setPhotoError] = useState<string | null>(null);
    const [isPhotoRemoved, setIsPhotoRemoved] = useState(false);
    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
    const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const methods = useForm<AddMemberFormData>({
        defaultValues: {
            photo: null,
            full_name: memberData?.full_name ?? "",
            phone_code: memberData?.phone_code ?? defaultCountryCode,
            phone_number: memberData?.phone_number ?? "",
            email: memberData?.email ?? "",
            street_1: memberData?.street_1 ?? "",
            city: memberData?.city ?? "",
            province: memberData?.province ?? "",
            short_address: memberData?.short_address ?? "",
            schedule: initialSchedule,
            permission_level: memberData?.permission_level ?? "Limited Worker",
            reassign_invoice_reminders:
                memberData?.reassign_invoice_reminders ?? false,
            surveys_opt_in: memberData?.surveys_opt_in ?? false,
            invitation_language: memberData?.invitation_language ?? "en",
        },
    });

    const {
        control,
        handleSubmit,
        clearErrors,
        setValue,
        watch,
        reset,
        formState: { errors, isDirty },
    } = methods;

    const permissionLevel = watch("permission_level");
    const surveysOptIn = watch("surveys_opt_in");
    const reassignInvoice = watch("reassign_invoice_reminders");
    const invitationLanguage = watch("invitation_language");

    useEffect(() => {
        if (apiSchedule && !isScheduleHydrated && isValidApiSchedule(apiSchedule)) {
            const converted = apiScheduleToLocal(apiSchedule);
            setSchedule(converted);
            setValue("schedule", converted);
            setIsScheduleHydrated(true);
        }
    }, [apiSchedule, isScheduleHydrated, setValue]);

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        setPhotoError(null);
        if (!file) return;

        if (file.size > MAX_PHOTO_SIZE) {
            setPhotoError(formatMessage({ id: "addMember.photoExceeded" }));
            return;
        }

        setValue("photo", file, { shouldDirty: true });
        setIsPhotoRemoved(false);
        const reader = new FileReader();
        reader.onload = (ev) => setPhotoPreview(ev.target?.result as string);
        reader.readAsDataURL(file);
    };

    const handleRemovePhoto = () => {
        setValue("photo", null, { shouldDirty: true });
        setPhotoPreview(null);
        setPhotoError(null);
        setIsPhotoRemoved(true);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleScheduleSave = (newSchedule: MemberSchedule) => {
        setSchedule(newSchedule);
        setValue("schedule", newSchedule, { shouldDirty: true });
        setIsScheduleModalOpen(false);
    };

    const formatScheduleDisplay = (day: DaySchedule | undefined): string => {
        if (!day || !day.is_open) return formatMessage({ id: "addMember.unavailable" });
        if (day.start && day.end) return `${day.start} \u2013 ${day.end}`;
        return formatMessage({ id: "addMember.unavailable" });
    };

    const handleBackClick = () => {
        if (isDirty) {
            setIsDiscardModalOpen(true);
        } else {
            onBack();
        }
    };

    const splitName = (fullName: string) => {
        const parts = fullName.trim().split(/\s+/);
        return {
            first_name: parts[0] ?? "",
            last_name: parts.slice(1).join(" ") || (parts[0] ?? ""),
        };
    };

    const toApiRole = (level: string) =>
        level.toLowerCase().replace(/\s+/g, "_");

    const buildAddDto = (data: AddMemberFormData) => {
        const { first_name, last_name } = splitName(data.full_name);
        return {
            first_name,
            last_name,
            email: data.email,
            phone_country_code: data.phone_code,
            phone_national_number: data.phone_number,
            role: toApiRole(data.permission_level),
            street_1: data.street_1,
            city: data.city,
            province: data.province,
            short_address: data.short_address,
            image: data.photo ?? undefined,
        };
    };

    const buildEditDto = (data: AddMemberFormData) => {
        const { first_name, last_name } = splitName(data.full_name);
        return {
            first_name,
            last_name,
            email: data.email,
            phone_code: data.phone_code.replace("+", ""),
            phone_number: data.phone_number,
            role: toApiRole(data.permission_level),
            street_1: data.street_1,
            city: data.city,
            province: data.province,
            short_address: data.short_address,
            image: data.photo ?? undefined,
            remove_image: isPhotoRemoved,
        };
    };

    const saveScheduleAndNavigate = (memberId: number, memberSchedule: MemberSchedule, afterSave?: () => void) => {
        updateScheduleMutation.mutate(
            { id: memberId, schedule: localScheduleToApi(memberSchedule) },
            { onSettled: () => afterSave?.() },
        );
    };

    const onSubmit = (data: AddMemberFormData) => {
        if (isEditMode && memberData?.id) {
            editMemberMutation.mutate(
                { id: memberData.id, dto: buildEditDto(data) },
                {
                    onSuccess: () => {
                        saveScheduleAndNavigate(memberData.id, schedule, onBack);
                    },
                },
            );
        } else {
            addMemberMutation.mutate(buildAddDto(data), {
                onSuccess: (response: any) => {
                    const newId = response?.data?.id;
                    if (newId) {
                        saveScheduleAndNavigate(newId, schedule, onBack);
                    } else {
                        onBack();
                    }
                },
            });
        }
    };

    const onSubmitAndCreateAnother = (data: AddMemberFormData) => {
        addMemberMutation.mutate(buildAddDto(data), {
            onSuccess: (response: any) => {
                const newId = response?.data?.id;
                if (newId) {
                    saveScheduleAndNavigate(newId, schedule);
                }
                reset();
                setSchedule(DEFAULT_MEMBER_SCHEDULE);
                setPhotoPreview(null);
                setPhotoError(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
            },
        });
    };

    const handleDeactivate = () => {
        if (!memberData?.id) return;
        deactivateMutation.mutate(memberData.id, {
            onSuccess: () => {
                setIsDeactivateModalOpen(false);
            },
        });
    };

    const scrollToFirstError = () => {
        setTimeout(() => {
            document
                .querySelector(
                    ".syncfusion-input-has-error, .syncfusion-select-has-error",
                )
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 100);
    };

    const isSaving =
        addMemberMutation.isPending ||
        editMemberMutation.isPending ||
        updateScheduleMutation.isPending;

    const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

    return (
        <FormProvider {...methods}>
            <div
                className={`min-h-screen bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
            >
                <div className="w-full flex flex-col items-center">
                    {/* Header with back button and action buttons */}
                    <div className="w-full flex items-center justify-center py-[15px]">
                        <div
                            className={`flex items-center justify-between ${isMobile ? "w-full" : "w-[960px]"}`}
                        >
                            <div
                                className="flex gap-2 items-center cursor-pointer"
                                onClick={handleBackClick}
                            >
                                {isRTL ? (
                                    <HiMiniArrowRight className="w-4 h-4" />
                                ) : (
                                    <HiMiniArrowLeft className="w-4 h-4" />
                                )}
                                <p className="text-lg text-[#111827]">
                                    {formatMessage({
                                        id: isEditMode
                                            ? "editMember.title"
                                            : "addMember.title",
                                    })}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                {isEditMode ? (
                                    <>
                                        {!isOwner && (
                                            <SyncfusionButton
                                                variant="outline"
                                                onClick={() =>
                                                    setIsDeactivateModalOpen(
                                                        true,
                                                    )
                                                }
                                                style={{
                                                    color: "#EF4444",
                                                    borderColor: "#EF4444",
                                                }}
                                            >
                                                {formatMessage({
                                                    id: "editMember.deactivate",
                                                })}
                                            </SyncfusionButton>
                                        )}
                                        <SyncfusionButton
                                            variant="primary"
                                            onClick={() =>
                                                handleSubmit(
                                                    onSubmit,
                                                    scrollToFirstError,
                                                )()
                                            }
                                            disabled={isScheduleModalOpen || isSaving}
                                        >
                                            {formatMessage({
                                                id: "editMember.update",
                                            })}
                                        </SyncfusionButton>
                                    </>
                                ) : (
                                    <>
                                        <SyncfusionButton
                                            variant="outline"
                                            onClick={() =>
                                                handleSubmit(
                                                    onSubmitAndCreateAnother,
                                                    scrollToFirstError,
                                                )()
                                            }
                                            disabled={isScheduleModalOpen || isSaving}
                                        >
                                            {formatMessage({
                                                id: "addMember.saveAndCreateAnother",
                                            })}
                                        </SyncfusionButton>
                                        <SyncfusionButton
                                            variant="primary"
                                            onClick={() =>
                                                handleSubmit(
                                                    onSubmit,
                                                    scrollToFirstError,
                                                )()
                                            }
                                            disabled={isScheduleModalOpen || isSaving}
                                        >
                                            {formatMessage({
                                                id: "addMember.saveUser",
                                            })}
                                        </SyncfusionButton>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Form Content */}
                    <div className="flex flex-col gap-5 pb-10">
                        {/* ═══════════════════════════════════════════════ */}
                        {/* Section 1: Primary Contact Details              */}
                        {/* ═══════════════════════════════════════════════ */}
                        <div
                            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
                        >
                            <div className="flex flex-col px-6 py-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
                                <h2 className="text-lg text-[#111827]">
                                    {formatMessage({
                                        id: "addMember.primaryContact",
                                    })}
                                </h2>
                                <p className="text-sm text-[#6B7280]">
                                    {formatMessage({
                                        id: "addMember.primaryContactDesc",
                                    })}
                                </p>
                            </div>

                            <div className="p-4 flex flex-col gap-5">
                                {/* Photo Uploader */}
                                <div>
                                    <FormLabel>
                                        {formatMessage({
                                            id: "addMember.photo",
                                        })}
                                    </FormLabel>
                                    <div className="flex items-center gap-4 mt-1">
                                        <div className="w-16 h-16 rounded-full bg-[#E5E7EB] flex items-center justify-center overflow-hidden shrink-0">
                                            {photoPreview ? (
                                                <img
                                                    src={photoPreview}
                                                    alt="avatar"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <svg
                                                    width="32"
                                                    height="32"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="#9CA3AF"
                                                    strokeWidth="1.5"
                                                >
                                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                                    <circle
                                                        cx="12"
                                                        cy="7"
                                                        r="4"
                                                    />
                                                </svg>
                                            )}
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        fileInputRef.current?.click()
                                                    }
                                                    className="text-sm text-[#060606] underline cursor-pointer bg-transparent border-none p-0"
                                                >
                                                    {formatMessage({
                                                        id: "addMember.uploadPhoto",
                                                    })}
                                                </button>
                                                {photoPreview && (
                                                    <button
                                                        type="button"
                                                        onClick={
                                                            handleRemovePhoto
                                                        }
                                                        className="text-sm text-[#EF4444] underline cursor-pointer bg-transparent border-none p-0"
                                                    >
                                                        {formatMessage({
                                                            id: "addMember.removePhoto",
                                                        })}
                                                    </button>
                                                )}
                                            </div>
                                            <p className="text-xs text-[#6B7280]">
                                                {formatMessage({
                                                    id: "addMember.photoMaxSize",
                                                })}
                                            </p>
                                            {photoError && (
                                                <FieldErrorMessage
                                                    message={photoError}
                                                    className="mt-0"
                                                />
                                            )}
                                        </div>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handlePhotoChange}
                                        />
                                    </div>
                                </div>

                                {/* Full Name */}
                                <div>
                                    <Controller
                                        name="full_name"
                                        control={control}
                                        rules={{
                                            required: formatMessage({
                                                id: "addMember.validation.nameRequired",
                                            }),
                                        }}
                                        render={({ field }) => (
                                            <SyncfusionInput
                                                label={formatMessage({
                                                    id: "addMember.fullName",
                                                })}
                                                placeholder={formatMessage({
                                                    id: "addMember.fullNamePlaceholder",
                                                })}
                                                value={field.value}
                                                change={(e: {
                                                    value?: string;
                                                }) =>
                                                    field.onChange(
                                                        (
                                                            e as {
                                                                value?: string;
                                                            }
                                                        )?.value ?? "",
                                                    )
                                                }
                                                focus={() =>
                                                    clearErrors("full_name")
                                                }
                                                error={!!errors.full_name}
                                            />
                                        )}
                                    />
                                    <ErrorMessage
                                        errors={errors}
                                        name="full_name"
                                        render={({ message }) => (
                                            <FieldErrorMessage
                                                message={message}
                                                className="mt-1"
                                            />
                                        )}
                                    />
                                </div>

                                {/* Phone Number */}
                                <div>
                                    <Controller
                                        name="phone_code"
                                        control={control}
                                        render={({ field: codeField }) => (
                                            <Controller
                                                name="phone_number"
                                                control={control}
                                                rules={{
                                                    required: formatMessage({
                                                        id: "addMember.validation.phoneRequired",
                                                    }),
                                                    pattern: {
                                                        value: FORM_REGEX_VALIDATORS.phoneNumberRegex,
                                                        message: formatMessage({
                                                            id: "addMember.validation.phoneRequired",
                                                        }),
                                                    },
                                                }}
                                                render={({
                                                    field: numberField,
                                                }) => (
                                                    <PhoneInput
                                                        label={formatMessage({
                                                            id: "addMember.phoneNumber",
                                                        })}
                                                        countryCode={
                                                            codeField.value ??
                                                            defaultCountryCode
                                                        }
                                                        onCountryCodeChange={
                                                            codeField.onChange
                                                        }
                                                        phoneNumber={
                                                            numberField.value ??
                                                            ""
                                                        }
                                                        onPhoneNumberChange={
                                                            numberField.onChange
                                                        }
                                                        countryOptions={
                                                            countryOptions.length >
                                                            0
                                                                ? countryOptions
                                                                : undefined
                                                        }
                                                        numberPlaceholder={formatMessage(
                                                            {
                                                                id: "addMember.phoneNumberPlaceholder",
                                                            },
                                                        )}
                                                        onNumberFocus={() =>
                                                            clearErrors(
                                                                "phone_number",
                                                            )
                                                        }
                                                        error={
                                                            !!errors.phone_number
                                                        }
                                                    />
                                                )}
                                            />
                                        )}
                                    />
                                    <ErrorMessage
                                        errors={errors}
                                        name="phone_number"
                                        render={({ message }) => (
                                            <FieldErrorMessage
                                                message={message}
                                                className="mt-1"
                                            />
                                        )}
                                    />
                                </div>

                                {/* Email Address */}
                                <div>
                                    <Controller
                                        name="email"
                                        control={control}
                                        rules={{
                                            required: formatMessage({
                                                id: "addMember.validation.emailRequired",
                                            }),
                                            pattern: {
                                                value: FORM_REGEX_VALIDATORS.validEmail,
                                                message: formatMessage({
                                                    id: "addMember.validation.emailInvalid",
                                                }),
                                            },
                                        }}
                                        render={({ field }) => (
                                            <SyncfusionInput
                                                type="email"
                                                label={formatMessage({
                                                    id: "addMember.email",
                                                })}
                                                placeholder={formatMessage({
                                                    id: "addMember.emailPlaceholder",
                                                })}
                                                value={field.value}
                                                change={(e: {
                                                    value?: string;
                                                }) =>
                                                    field.onChange(
                                                        (
                                                            e as {
                                                                value?: string;
                                                            }
                                                        )?.value ?? "",
                                                    )
                                                }
                                                focus={() =>
                                                    clearErrors("email")
                                                }
                                                error={!!errors.email}
                                            />
                                        )}
                                    />
                                    <ErrorMessage
                                        errors={errors}
                                        name="email"
                                        render={({ message }) => (
                                            <FieldErrorMessage
                                                message={message}
                                                className="mt-1"
                                            />
                                        )}
                                    />
                                </div>
                            </div>

                            {/* ═══════════════════════════════════════════════ */}
                            {/* Section 2: Address (Optional)                   */}
                            {/* ═══════════════════════════════════════════════ */}
                            <div className="flex items-center px-4 gap-4">
                                <h2 className="text-lg text-[#111827]">
                                    {formatMessage({ id: "addMember.address" })}
                                </h2>
                            </div>

                            <div className="p-4 flex flex-col gap-5">
                                {/* Street 1 */}
                                <div>
                                    <Controller
                                        name="street_1"
                                        control={control}
                                        rules={{
                                            maxLength: MAX_ADDRESS_LENGTH,
                                        }}
                                        render={({ field }) => (
                                            <SyncfusionInput
                                                label={formatMessage({
                                                    id: "addMember.street1",
                                                })}
                                                placeholder={formatMessage({
                                                    id: "addMember.street1Placeholder",
                                                })}
                                                value={field.value}
                                                change={(e: {
                                                    value?: string;
                                                }) => {
                                                    const val =
                                                        (
                                                            e as {
                                                                value?: string;
                                                            }
                                                        )?.value ?? "";
                                                    if (
                                                        val.length <=
                                                        MAX_ADDRESS_LENGTH
                                                    )
                                                        field.onChange(val);
                                                }}
                                                error={!!errors.street_1}
                                            />
                                        )}
                                    />
                                </div>

                                <div className="flex gap-2 w-full">
                                    {/* City */}
                                    <div className="w-1/2">
                                        <Controller
                                            name="city"
                                            control={control}
                                            rules={{
                                                maxLength: MAX_ADDRESS_LENGTH,
                                            }}
                                            render={({ field }) => (
                                                <SyncfusionInput
                                                    label={formatMessage({
                                                        id: "addMember.city",
                                                    })}
                                                    placeholder={formatMessage({
                                                        id: "addMember.cityPlaceholder",
                                                    })}
                                                    value={field.value}
                                                    change={(e: {
                                                        value?: string;
                                                    }) => {
                                                        const val =
                                                            (
                                                                e as {
                                                                    value?: string;
                                                                }
                                                            )?.value ?? "";
                                                        if (
                                                            val.length <=
                                                            MAX_ADDRESS_LENGTH
                                                        )
                                                            field.onChange(val);
                                                    }}
                                                    error={!!errors.city}
                                                />
                                            )}
                                        />
                                    </div>

                                    {/* Province */}
                                    <div className="w-1/2">
                                        <Controller
                                            name="province"
                                            control={control}
                                            rules={{
                                                maxLength: MAX_ADDRESS_LENGTH,
                                            }}
                                            render={({ field }) => (
                                                <SyncfusionInput
                                                    label={formatMessage({
                                                        id: "addMember.province",
                                                    })}
                                                    placeholder={formatMessage({
                                                        id: "addMember.provincePlaceholder",
                                                    })}
                                                    value={field.value}
                                                    change={(e: {
                                                        value?: string;
                                                    }) => {
                                                        const val =
                                                            (
                                                                e as {
                                                                    value?: string;
                                                                }
                                                            )?.value ?? "";
                                                        if (
                                                            val.length <=
                                                            MAX_ADDRESS_LENGTH
                                                        )
                                                            field.onChange(val);
                                                    }}
                                                    error={!!errors.province}
                                                />
                                            )}
                                        />
                                    </div>
                                </div>

                                {/* Short Address */}
                                <div>
                                    <Controller
                                        name="short_address"
                                        control={control}
                                        rules={{
                                            maxLength: MAX_ADDRESS_LENGTH,
                                        }}
                                        render={({ field }) => (
                                            <SyncfusionInput
                                                label={formatMessage({
                                                    id: "addMember.shortAddress",
                                                })}
                                                placeholder={formatMessage({
                                                    id: "addMember.shortAddressPlaceholder",
                                                })}
                                                value={field.value}
                                                change={(e: {
                                                    value?: string;
                                                }) => {
                                                    const val =
                                                        (
                                                            e as {
                                                                value?: string;
                                                            }
                                                        )?.value ?? "";
                                                    if (
                                                        val.length <=
                                                        MAX_ADDRESS_LENGTH
                                                    )
                                                        field.onChange(val);
                                                }}
                                                error={!!errors.short_address}
                                            />
                                        )}
                                    />
                                </div>
                            </div>

                            {/* ═══════════════════════════════════════════════ */}
                            {/* Section 3: Working Hours                        */}
                            {/* ═══════════════════════════════════════════════ */}
                            <div className="flex items-start justify-between pt-6 px-5 border-t-[0.5px] border-[#3C3C434A]/29 gap-6">
                                <div className="flex flex-col gap-4">
                                    <h2 className="text-sm text-[#111827]">
                                        {formatMessage({
                                            id: "addMember.workingHours",
                                        })}
                                    </h2>
                                    <p className="text-xs text-[#374151]">
                                        {formatMessage({
                                            id: "addMember.workingHoursDesc",
                                        })}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsScheduleModalOpen(true)}
                                    className="text-sm text-[#111827] bg-white border border-[#E5E7EB] rounded-md px-4 py-1.5 cursor-pointer hover:bg-[#F9FAFB] transition-colors shrink-0"
                                >
                                    {formatMessage({
                                        id: "addMember.editSchedule",
                                    })}
                                </button>
                            </div>

                            <div className="px-5 py-2 flex flex-col gap-4">
                                {/* Hours List */}
                                <div>
                                    {DAY_KEYS.map((dayKey, index) => (
                                        <div
                                            key={dayKey}
                                            className={`flex items-center justify-between py-3 ${index < DAY_KEYS.length - 1 ? "border-b border-[#F3F4F6]" : ""}`}
                                        >
                                            <span className="text-sm text-[#111827]">
                                                {formatMessage({
                                                    id: DAY_LABEL_IDS[dayKey],
                                                })}
                                            </span>
                                            <span className="text-sm text-[#6B7280]">
                                                {formatScheduleDisplay(
                                                    schedule[dayKey],
                                                )}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* ═══════════════════════════════════════════════ */}
                        {/* Section 4: Permissions                          */}
                        {/* ═══════════════════════════════════════════════ */}
                        <div
                            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
                        >
                            <div className="flex items-center px-4 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
                                <h2 className="text-lg text-[#111827] py-3">
                                    {formatMessage({
                                        id: "addMember.permissions",
                                    })}
                                </h2>
                            </div>

                            <div className="p-4 flex flex-col gap-4">
                                {/* Reassign Invoice Reminders */}
                                <div>
                                    <SyncfusionCheckbox
                                        checked={reassignInvoice}
                                        change={(checked) =>
                                            setValue(
                                                "reassign_invoice_reminders",
                                                checked,
                                                {
                                                    shouldDirty: true,
                                                },
                                            )
                                        }
                                        label={formatMessage({
                                            id: "addMember.reassignInvoiceReminders",
                                        })}
                                        enableRtl={isRTL}
                                    />
                                    <p className="text-sm text-[#374151] mt-1 ms-6">
                                        {formatMessage({
                                            id: "addMember.permissionsDesc",
                                        })}
                                    </p>
                                </div>

                                {/* Preset Permission Levels */}
                                <div className="border-t border-[#E5E7EB] pt-4">
                                    <h3 className="text-sm text-[#111827] mb-1">
                                        {formatMessage({
                                            id: "addMember.presetPermissionLevels",
                                        })}
                                    </h3>
                                    <p className="text-xs text-[#6B7280] mb-4">
                                        {formatMessage({
                                            id: "addMember.presetPermissionHint",
                                        })}
                                    </p>

                                    <div className="flex flex-col gap-1">
                                        {PERMISSION_OPTIONS.map((option) => (
                                            <label
                                                key={option.value}
                                                className="flex items-start gap-3 py-2 cursor-pointer"
                                                onClick={() =>
                                                    setValue(
                                                        "permission_level",
                                                        option.value,
                                                        {
                                                            shouldDirty: true,
                                                        },
                                                    )
                                                }
                                            >
                                                <div className="add-member-radio mt-0.5">
                                                    <RadioButtonComponent
                                                        name="permission_level"
                                                        value={option.value}
                                                        checked={
                                                            permissionLevel ===
                                                            option.value
                                                        }
                                                        change={() =>
                                                            setValue(
                                                                "permission_level",
                                                                option.value,
                                                                {
                                                                    shouldDirty: true,
                                                                },
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-sm text-[#111827]">
                                                        {formatMessage({
                                                            id: option.labelId,
                                                        })}
                                                    </span>
                                                    {option.descId && (
                                                        <span className="text-xs text-[#6B7280] mt-0.5">
                                                            {formatMessage({
                                                                id: option.descId,
                                                            })}
                                                        </span>
                                                    )}
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ═══════════════════════════════════════════════ */}
                        {/* Section 5: Communications                       */}
                        {/* ═══════════════════════════════════════════════ */}
                        <div
                            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
                        >
                            <div className="flex items-center px-4 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
                                <h2 className="text-lg text-[#111827] py-3">
                                    {formatMessage({
                                        id: "addMember.communications",
                                    })}
                                </h2>
                            </div>

                            <div className="p-4 flex flex-col gap-5">
                                {/* Email Subscriptions */}
                                <div>
                                    <h3 className="text-sm text-[#111827] mb-3">
                                        {formatMessage({
                                            id: "addMember.emailSubscriptions",
                                        })}
                                    </h3>
                                    <div>
                                        <SyncfusionCheckbox
                                            checked={surveysOptIn}
                                            change={(checked) =>
                                                setValue(
                                                    "surveys_opt_in",
                                                    checked,
                                                    {
                                                        shouldDirty: true,
                                                    },
                                                )
                                            }
                                            label={formatMessage({
                                                id: "addMember.surveys",
                                            })}
                                            enableRtl={isRTL}
                                        />
                                        <p className="text-xs text-[#6B7280] mt-1 ms-6">
                                            {formatMessage({
                                                id: "addMember.surveysDesc",
                                            })}
                                        </p>
                                    </div>
                                </div>

                                {/* Invitation Language */}
                                <div className="border-t border-[#E5E7EB] pt-4">
                                    <h3 className="text-sm text-[#111827] mb-1">
                                        {formatMessage({
                                            id: "addMember.invitationLanguage",
                                        })}
                                    </h3>
                                    <p className="text-xs text-[#6B7280] mb-3">
                                        {formatMessage({
                                            id: "addMember.invitationLanguageDesc",
                                        })}
                                    </p>
                                    <div className="flex flex-col gap-2">
                                        <label
                                            className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                                                invitationLanguage === "en"
                                                    ? "border-[#060606] bg-[#F9FAFB]"
                                                    : "border-[#E5E7EB] hover:bg-[#F9FAFB]"
                                            }`}
                                            onClick={() =>
                                                setValue(
                                                    "invitation_language",
                                                    "en",
                                                    {
                                                        shouldDirty: true,
                                                    },
                                                )
                                            }
                                        >
                                            <div className="add-member-radio">
                                                <RadioButtonComponent
                                                    name="invitation_language"
                                                    value="en"
                                                    checked={
                                                        invitationLanguage ===
                                                        "en"
                                                    }
                                                    change={() =>
                                                        setValue(
                                                            "invitation_language",
                                                            "en",
                                                            {
                                                                shouldDirty: true,
                                                            },
                                                        )
                                                    }
                                                />
                                            </div>
                                            <span className="text-sm text-[#111827]">
                                                {formatMessage({
                                                    id: "addMember.english",
                                                })}
                                            </span>
                                        </label>
                                        <label
                                            className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                                                invitationLanguage === "ar"
                                                    ? "border-[#060606] bg-[#F9FAFB]"
                                                    : "border-[#E5E7EB] hover:bg-[#F9FAFB]"
                                            }`}
                                            onClick={() =>
                                                setValue(
                                                    "invitation_language",
                                                    "ar",
                                                    {
                                                        shouldDirty: true,
                                                    },
                                                )
                                            }
                                        >
                                            <div className="add-member-radio">
                                                <RadioButtonComponent
                                                    name="invitation_language"
                                                    value="ar"
                                                    checked={
                                                        invitationLanguage ===
                                                        "ar"
                                                    }
                                                    change={() =>
                                                        setValue(
                                                            "invitation_language",
                                                            "ar",
                                                            {
                                                                shouldDirty: true,
                                                            },
                                                        )
                                                    }
                                                />
                                            </div>
                                            <span className="text-sm text-[#111827]">
                                                {formatMessage({
                                                    id: "addMember.arabic",
                                                })}
                                            </span>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Schedule Modal */}
            {isScheduleModalOpen && (
                <EditScheduleModal
                    isOpen={isScheduleModalOpen}
                    schedule={schedule}
                    onSave={handleScheduleSave}
                    onClose={() => setIsScheduleModalOpen(false)}
                />
            )}

            {/* Discard Changes Confirmation Modal */}
            {isDiscardModalOpen && (
                <Modal
                    isOpen={isDiscardModalOpen}
                    onClose={() => setIsDiscardModalOpen(false)}
                    title={formatMessage({ id: "addMember.discardChanges" })}
                    maxWidth="400px"
                    buttons={[
                        {
                            click: () => setIsDiscardModalOpen(false),
                            buttonModel: {
                                content: formatMessage({
                                    id: "addMember.keepEditing",
                                }),
                            },
                        },
                        {
                            click: () => {
                                setIsDiscardModalOpen(false);
                                onBack();
                            },
                            buttonModel: {
                                isPrimary: true,
                                content: formatMessage({
                                    id: "addMember.discard",
                                }),
                                cssClass: "discard-button",
                            },
                        },
                    ]}
                >
                    <p className="text-sm text-[#374151]">
                        {formatMessage({ id: "addMember.discardChangesDesc" })}
                    </p>
                </Modal>
            )}

            {/* Deactivate User Confirmation Modal (edit mode only) */}
            {isDeactivateModalOpen && (
                <Modal
                    isOpen={isDeactivateModalOpen}
                    onClose={() => setIsDeactivateModalOpen(false)}
                    title={formatMessage({
                        id: "editMember.deactivateConfirm",
                    })}
                    maxWidth="400px"
                    buttons={[
                        {
                            click: () => setIsDeactivateModalOpen(false),
                            buttonModel: {
                                content: formatMessage({
                                    id: "settings.cancel",
                                }),
                            },
                        },
                        {
                            click: handleDeactivate,
                            buttonModel: {
                                isPrimary: true,
                                content: formatMessage({
                                    id: "editMember.deactivate",
                                }),
                                cssClass: "deactivate-button",
                            },
                        },
                    ]}
                >
                    <p className="text-sm text-[#374151]">
                        {formatMessage({
                            id: "editMember.deactivateConfirmDesc",
                        })}
                    </p>
                </Modal>
            )}

            <style>{`
        .deactivate-button {
          background-color: #EF4444 !important;
          color: #fff !important;
          border-radius: 6px !important;
          font-size: 14px !important;
          height: 30px !important;
          text-transform: capitalize !important;
        }
        .discard-button {
          background-color: #EF4444 !important;
          color: #fff !important;
          border-radius: 6px !important;
          font-size: 14px !important;
          height: 30px !important;
          text-transform: capitalize !important;
        }
        .add-member-radio .e-radio-wrapper {
          display: block !important;
          width: 16px !important;
          height: 16px !important;
          flex-shrink: 0 !important;
        }
        .add-member-radio .e-radio + label {
          width: 16px !important;
          height: 16px !important;
          min-height: 16px !important;
          padding: 0 !important;
          margin: 0 !important;
          display: block !important;
        }
        .add-member-radio .e-radio + label .e-label {
          display: none !important;
        }
        .add-member-radio .e-radio + label .e-ripple-container {
          display: none !important;
        }
      `}</style>
        </FormProvider>
    );
}
