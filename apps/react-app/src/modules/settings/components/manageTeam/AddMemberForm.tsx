import { useState, useEffect } from "react";
import { useIntl } from "react-intl";
import { useForm, Controller, FormProvider } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
    SyncfusionInput,
    FieldErrorMessage,
    PhoneInput,
} from "@jadwalh-field/ui";
import { useCountries } from "@/services/auth-service";
import {
    useAddTeamMember,
    useEditTeamMember,
    useGetTeamMember,
    useDeactivateUser,
    useResendInvitation,
    useGetUserSchedule,
    useUpdateUserSchedule,
} from "@/services/team-service";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
import { useMediaQuery } from "usehooks-ts";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { DEFAULT_MEMBER_SCHEDULE } from "../../constants";
import {
    apiScheduleToLocal,
    isValidApiSchedule,
    localScheduleToApi,
} from "./utils/schedule";
import {
    toPlusCode,
    buildAddDto,
    buildEditDto,
    syncfusionChangeHandler,
} from "./utils/form";
import { EditScheduleModal } from "./EditScheduleModal";
import { FormHeader } from "./sections/FormHeader";
import { PhotoUploader } from "./sections/PhotoUploader";
import { AddressSection } from "./sections/AddressSection";
import { WorkingHoursSection } from "./sections/WorkingHoursSection";
import { PermissionsSection } from "./sections/PermissionsSection";
import { CommunicationsSection } from "./sections/CommunicationsSection";
import { ConfirmationModals } from "./sections/ConfirmationModals";
import type {
    AddMemberFormData,
    MemberSchedule,
    PermissionLevel,
} from "../../types";
import { setFormErrorsFromBackend } from "@/utils/form-errors";
import "./addMemberForm.css";

interface AddMemberFormProps {
    onBack: () => void;
    mode?: "add" | "edit";
    memberId?: number | null;
}

export function AddMemberForm({
    onBack,
    mode = "add",
    memberId = null,
}: AddMemberFormProps) {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";
    const isMobile = useMediaQuery("(max-width: 1000px)");

    const isEditMode = mode === "edit";

    const { data: memberData, isLoading: isMemberLoading } = useGetTeamMember(
        isEditMode ? memberId : null,
    );

    const addMemberMutation = useAddTeamMember();
    const editMemberMutation = useEditTeamMember();
    const deactivateMutation = useDeactivateUser(onBack);
    const resendMutation = useResendInvitation();
    const updateScheduleMutation = useUpdateUserSchedule();

    const { data: countriesList } = useCountries();
    const countryOptions =
        countriesList?.map((c) => ({
            value: toPlusCode(c.country_phone_code_label ?? c.phone_code),
            text: `${c.name} (${toPlusCode(c.country_phone_code_label ?? c.phone_code)})`,
        })) ?? [];

    const [defaultCountryCode] = useState(getBrowserDialCode);

    const isOwner = memberData?.role_key === 1;
    const isInactive = (memberData?.status_key ?? 1) === 0;

    const { data: apiSchedule } = useGetUserSchedule(
        isEditMode ? memberId : null,
    );

    const [schedule, setSchedule] = useState<MemberSchedule>(DEFAULT_MEMBER_SCHEDULE);
    const [isScheduleHydrated, setIsScheduleHydrated] = useState(!isEditMode);
    const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const [isPhotoRemoved, setIsPhotoRemoved] = useState(false);
    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
    const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
    const [isFormHydrated, setIsFormHydrated] = useState(!isEditMode);

    const methods = useForm<AddMemberFormData>({
        defaultValues: {
            photo: null,
            full_name: "",
            phone_code: defaultCountryCode,
            phone_number: "",
            email: "",
            street_1: "",
            city: "",
            province: "",
            short_address: "",
            schedule: DEFAULT_MEMBER_SCHEDULE,
            permission_level: "",
            reassign_invoice_reminders: false,
            surveys_opt_in: false,
            invitation_language: "2",
        },
    });

    const {
        control,
        handleSubmit,
        clearErrors,
        setError,
        setValue,
        reset,
        formState: { errors, isDirty },
    } = methods;

    // Hydrate form with fetched member data (including schedule)
    useEffect(() => {
        if (memberData && !isFormHydrated) {
            const hasSchedule = isValidApiSchedule(memberData.schedules);
            const memberSchedule = hasSchedule
                ? apiScheduleToLocal(memberData.schedules)
                : DEFAULT_MEMBER_SCHEDULE;

            reset({
                photo: null,
                full_name: memberData.full_name ?? "",
                phone_code: memberData.phone_country_code ?? defaultCountryCode,
                phone_number: memberData.phone_national_number ?? "",
                email: memberData.email ?? "",
                street_1: memberData.street_1 ?? "",
                city: memberData.city ?? "",
                province: memberData.province ?? "",
                short_address: memberData.short_address ?? "",
                schedule: memberSchedule,
                permission_level: String(memberData.role_key) as PermissionLevel,
                reassign_invoice_reminders: !!memberData.reassign_incomplete_invoice_reminders,
                surveys_opt_in: !!memberData.survey,
                invitation_language: String(memberData.invitation_language_key),
            });
            setSchedule(memberSchedule);
            setPhotoPreview(memberData.image_url ?? null);
            setIsFormHydrated(true);
            if (hasSchedule) setIsScheduleHydrated(true);
        }
    }, [memberData, isFormHydrated, reset, defaultCountryCode]);

    // Fallback: hydrate schedule from separate endpoint if not already done
    useEffect(() => {
        if (apiSchedule && !isScheduleHydrated && isValidApiSchedule(apiSchedule)) {
            const converted = apiScheduleToLocal(apiSchedule);
            setSchedule(converted);
            setValue("schedule", converted);
            setIsScheduleHydrated(true);
        }
    }, [apiSchedule, isScheduleHydrated, setValue]);

    const handleScheduleSave = (newSchedule: MemberSchedule) => {
        setSchedule(newSchedule);
        setValue("schedule", newSchedule, { shouldDirty: true });
        setIsScheduleModalOpen(false);
    };

    const handleBackClick = () => {
        if (isDirty) {
            setIsDiscardModalOpen(true);
        } else {
            onBack();
        }
    };

    const saveScheduleAndNavigate = (
        memberId: number,
        memberSchedule: MemberSchedule,
        afterSave?: () => void,
    ) => {
        updateScheduleMutation.mutate(
            { id: memberId, schedule: localScheduleToApi(memberSchedule) },
            { onSettled: () => afterSave?.() },
        );
    };

    const handleApiFieldErrors = (error: unknown) => {
        const applied = setFormErrorsFromBackend<AddMemberFormData>({
            error,
            setError,
            fieldMap: {
                email: "email",
                phone_national_number: "phone_number",
                phone_number: "phone_number",
                first_name: "full_name",
                last_name: "full_name",
            },
        });
        if (applied) scrollToFirstError();
    };

    const onSubmit = (data: AddMemberFormData) => {
        if (isEditMode && memberId) {
            editMemberMutation.mutate(
                { id: memberId, dto: buildEditDto(data, isPhotoRemoved) },
                {
                    onSuccess: () => {
                        saveScheduleAndNavigate(memberId, schedule, onBack);
                    },
                    onError: handleApiFieldErrors,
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
                onError: handleApiFieldErrors,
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
            },
            onError: handleApiFieldErrors,
        });
    };

    const handleDeactivate = () => {
        if (!memberId) return;
        deactivateMutation.mutate(memberId, {
            onSuccess: () => setIsDeactivateModalOpen(false),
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

    if (isEditMode && isMemberLoading) {
        return (
            <div className={`min-h-screen bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} flex items-center justify-center`}>
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#111827] border-t-transparent" />
            </div>
        );
    }

    return (
        <FormProvider {...methods}>
            <div
                className={`min-h-screen bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
            >
                <div className="w-full flex flex-col items-center">
                    <FormHeader
                        isEditMode={isEditMode}
                        isOwner={isOwner}
                        isInactive={isInactive}
                        isMobile={isMobile}
                        isSaving={isSaving}
                        isScheduleModalOpen={isScheduleModalOpen}
                        onBack={handleBackClick}
                        onSave={() =>
                            handleSubmit(onSubmit, scrollToFirstError)()
                        }
                        onSaveAndCreate={() =>
                            handleSubmit(
                                onSubmitAndCreateAnother,
                                scrollToFirstError,
                            )()
                        }
                        onDeactivate={() => setIsDeactivateModalOpen(true)}
                        onResendInvitation={() => {
                            if (memberId) {
                                resendMutation.mutate(memberId);
                            }
                        }}
                    />

                    <div className="flex flex-col gap-5 pb-10">
                        {/* Primary Contact + Address + Working Hours */}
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
                                <PhotoUploader
                                    photoPreview={photoPreview}
                                    photoError={photoError}
                                    onPhotoChange={(_file, previewUrl) => {
                                        setPhotoPreview(previewUrl);
                                        setPhotoError(null);
                                        setIsPhotoRemoved(false);
                                    }}
                                    onPhotoRemove={() => {
                                        setPhotoPreview(null);
                                        setPhotoError(null);
                                        setIsPhotoRemoved(true);
                                    }}
                                    onPhotoError={setPhotoError}
                                />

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
                                                change={syncfusionChangeHandler(
                                                    field.onChange,
                                                )}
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

                                {/* Email */}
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
                                                change={syncfusionChangeHandler(
                                                    field.onChange,
                                                )}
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

                            <AddressSection />

                            <WorkingHoursSection
                                schedule={schedule}
                                onEditSchedule={() =>
                                    setIsScheduleModalOpen(true)
                                }
                            />
                        </div>

                        {/* Permissions */}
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
                            <PermissionsSection />
                        </div>

                        {/* Communications */}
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
                            <CommunicationsSection />
                        </div>
                    </div>
                </div>
            </div>

            {isScheduleModalOpen && (
                <EditScheduleModal
                    isOpen={isScheduleModalOpen}
                    schedule={schedule}
                    onSave={handleScheduleSave}
                    onClose={() => setIsScheduleModalOpen(false)}
                />
            )}

            <ConfirmationModals
                isDiscardOpen={isDiscardModalOpen}
                isDeactivateOpen={isDeactivateModalOpen}
                isDeactivating={deactivateMutation.isPending}
                onDiscardClose={() => setIsDiscardModalOpen(false)}
                onDiscardConfirm={() => {
                    setIsDiscardModalOpen(false);
                    onBack();
                }}
                onDeactivateClose={() => setIsDeactivateModalOpen(false)}
                onDeactivateConfirm={handleDeactivate}
            />
        </FormProvider>
    );
}
