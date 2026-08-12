import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import { useIntl } from "react-intl";
import { useNavigate, useParams, useBlocker } from "react-router-dom";
import { useForm, Controller, FormProvider } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  SyncfusionInput,
  FieldErrorMessage,
  PhoneInput,
  Modal,
  mapCountriesToPhoneOptions,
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
import { CustomFieldsRenderer } from "@/modules/customFields/form/CustomFieldsRenderer";
import {
  applyCustomFieldFormValues,
  buildCustomFieldRenderDefinitions,
  buildInitialCustomFieldFormValues,
} from "@/modules/customFields/form/customFieldFormValues";
import { useGetCustomFieldsByModule } from "@/services/custom-fields-services";
import type {
  AddMemberFormData,
  MemberSchedule,
  PermissionLevel,
} from "../../types";
import { setFormErrorsFromBackend } from "@/utils/form-errors";
import { useAppSelector } from "@/store/hooks";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useMobileKeyboardFocusGuard } from "@/hooks/useMobileKeyboardFocusGuard";
import "./addMemberForm.css";

export function AddMemberForm() {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const navigate = useNavigate();
  const { memberId: memberIdParam } = useParams<{ memberId?: string }>();
  const [defaultCountryCode] = useState(getBrowserDialCode);
  const methods = useForm<AddMemberFormData>({
    defaultValues: {
      image: null,
      first_name: "",
      last_name: "",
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
      custom_fields: {},
    },
  });

  const [formReady, setFormReady] = useState(false);
  const navigatingAfterSave = useRef(false);
  const hasUnsavedChanges = useCallback(() => {
    if (navigatingAfterSave.current) return false;
    return formReady && methods.formState.isDirty;
  }, [formReady, methods.formState.isDirty]);

  const blocker = useBlocker(hasUnsavedChanges);
  const memberId = memberIdParam ? parseInt(memberIdParam, 10) : null;
  const isEditMode = !!memberId;
  const firstOrLastRequiredMsg = formatMessage({
    id: "addClient.validation.firstOrLastNameRequired",
  });

  const goBack = (skipBlocker = false) => {
    if (skipBlocker) navigatingAfterSave.current = true;
    if (blocker.state === "blocked") {
      blocker.proceed();
    } else {
      navigate("/settings/manage-team");
    }
  };

  const { data: memberData, isLoading: isMemberLoading } = useGetTeamMember(
    isEditMode ? memberId : null,
  );

  const addMemberMutation = useAddTeamMember();
  const editMemberMutation = useEditTeamMember();
  const deactivateMutation = useDeactivateUser(() => goBack(true));
  const resendMutation = useResendInvitation();
  const updateScheduleMutation = useUpdateUserSchedule();

  const enums = useAppSelector((state) => state.enumsData.enums);
  const roleOptionsLength = (enums?.user_role_enums ?? []).filter(
    (opt: { value: string }) => opt.value !== "1",
  ).length;
  const { data: countriesList } = useCountries();
  const phoneCountryOptions = mapCountriesToPhoneOptions(countriesList ?? []);

  const isOwner = memberData?.role_key === 1;

  // user_status_enums: Pending=1, Active=2, Deactivated=3, Banned=4
  const isPending = (memberData?.status_key ?? 1) === 1;
  const isInactive = (memberData?.status_key ?? 1) === 3;

  const { data: apiSchedule } = useGetUserSchedule(
    isEditMode ? memberId : null,
  );

  const { data: teamCustomFieldsData, isPending: isTeamCustomFieldsPending } =
    useGetCustomFieldsByModule("users");

  const teamCustomFieldDefinitions = useMemo(
    () => buildCustomFieldRenderDefinitions(teamCustomFieldsData),
    [teamCustomFieldsData],
  );
  const initialTeamCustomFields = useMemo(
    () =>
      buildInitialCustomFieldFormValues(
        teamCustomFieldDefinitions,
        isEditMode ? memberData?.custom_fields : undefined,
      ),
    [teamCustomFieldDefinitions, isEditMode, memberData?.custom_fields],
  );

  const [schedule, setSchedule] = useState<MemberSchedule>(
    DEFAULT_MEMBER_SCHEDULE,
  );
  const [isScheduleHydrated, setIsScheduleHydrated] = useState(!isEditMode);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isPhotoRemoved, setIsPhotoRemoved] = useState(false);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [isFormHydrated, setIsFormHydrated] = useState(!isEditMode);

  const {
    control,
    handleSubmit,
    clearErrors,
    setError,
    setValue,
    reset,
    getValues,
    formState: { errors },
  } = methods;

  const baselineEstablished = useRef(false);

  // Hydrate form with fetched member data (including schedule)
  useEffect(() => {
    if (memberData && !isFormHydrated) {
      if (isTeamCustomFieldsPending) return;
      const hasSchedule = isValidApiSchedule(memberData.schedules);
      const memberSchedule = hasSchedule
        ? apiScheduleToLocal(memberData.schedules)
        : DEFAULT_MEMBER_SCHEDULE;

      const hasSavedPhoneCode =
        memberData.phone_country_code != null &&
        String(memberData.phone_country_code).trim() !== "";
      reset({
        image: null,
        first_name: memberData.first_name ?? "",
        last_name: memberData.last_name ?? "",
        phone_code: hasSavedPhoneCode
          ? memberData.phone_country_code
          : defaultCountryCode,
        phone_number: memberData.phone_national_number ?? "",
        email: memberData.email ?? "",
        street_1: memberData.street_1 ?? "",
        city: memberData.city ?? "",
        province: memberData.province ?? "",
        short_address: memberData.short_address ?? "",
        schedule: memberSchedule,
        permission_level: String(memberData.role_key) as PermissionLevel,
        reassign_invoice_reminders:
          !!memberData.reassign_incomplete_invoice_reminders,
        surveys_opt_in: !!memberData.survey,
        invitation_language: String(memberData.invitation_language_key),
        custom_fields: initialTeamCustomFields,
      });
      setSchedule(memberSchedule);
      setPhotoPreview(memberData.image_url ?? null);
      setIsFormHydrated(true);
      if (hasSchedule) setIsScheduleHydrated(true);
    }
  }, [
    memberData,
    isFormHydrated,
    reset,
    defaultCountryCode,
    isTeamCustomFieldsPending,
    initialTeamCustomFields,
  ]);

  // Fallback: hydrate schedule from separate endpoint if not already done
  useEffect(() => {
    if (apiSchedule && !isScheduleHydrated && isValidApiSchedule(apiSchedule)) {
      const converted = apiScheduleToLocal(apiSchedule);
      setSchedule(converted);
      setValue("schedule", converted, { shouldDirty: false });
      setIsScheduleHydrated(true);
    }
  }, [apiSchedule, isScheduleHydrated, setValue]);

  // Apply team custom field defaults once the module definitions load
  useEffect(() => {
    if (isEditMode) return;
    applyCustomFieldFormValues(
      setValue,
      "custom_fields",
      teamCustomFieldDefinitions,
      initialTeamCustomFields,
    );
  }, [
    isEditMode,
    setValue,
    teamCustomFieldDefinitions,
    initialTeamCustomFields,
  ]);

  // Enable blocker once form is hydrated (so hasUnsavedChanges can be true)
  useEffect(() => {
    setFormReady(isFormHydrated);
  }, [isFormHydrated]);

  // Establish pristine baseline after PermissionsSection etc. run their init.
  // This clears spurious isDirty from programmatic setValues (e.g. permission_level).
  useEffect(() => {
    if (!isFormHydrated || baselineEstablished.current) return;
    const canRun = isEditMode || roleOptionsLength > 0;
    if (!canRun) return;
    const id = setTimeout(() => {
      reset(getValues());
      baselineEstablished.current = true;
    }, 80);
    return () => clearTimeout(id);
  }, [isFormHydrated, roleOptionsLength, isEditMode, reset, getValues]);

  const handleScheduleSave = (newSchedule: MemberSchedule) => {
    setSchedule(newSchedule);
    setValue("schedule", newSchedule, { shouldDirty: true });
    setIsScheduleModalOpen(false);
  };

  const handleBackClick = () => {
    goBack();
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
        image: "image",
        email: "email",
        phone_national_number: "phone_number",
        phone_number: "phone_number",
        first_name: "first_name",
        last_name: "last_name",
      },
    });
    if (applied) scrollToFirstError();
  };

  const onSubmit = (data: AddMemberFormData) => {
    const customFieldDtoOptions = {
      customFieldDefinitions: teamCustomFieldDefinitions,
      customFieldValues: data.custom_fields,
    };
    if (isEditMode && memberId) {
      editMemberMutation.mutate(
        {
          id: memberId,
          dto: buildEditDto(data, isPhotoRemoved, customFieldDtoOptions),
        },
        {
          onSuccess: () => {
            saveScheduleAndNavigate(memberId, schedule, () => goBack(true));
          },
          onError: handleApiFieldErrors,
        },
      );
    } else {
      addMemberMutation.mutate(buildAddDto(data, customFieldDtoOptions), {
        onSuccess: (response: any) => {
          const newId = response?.data?.id;
          if (newId) {
            saveScheduleAndNavigate(newId, schedule, () => goBack(true));
          } else {
            goBack(true);
          }
        },
        onError: handleApiFieldErrors,
      });
    }
  };

  const onSubmitAndCreateAnother = (data: AddMemberFormData) => {
    addMemberMutation.mutate(
      buildAddDto(data, {
        customFieldDefinitions: teamCustomFieldDefinitions,
        customFieldValues: data.custom_fields,
      }),
      {
      onSuccess: (response: any) => {
        const newId = response?.data?.id;
        if (newId) {
          saveScheduleAndNavigate(newId, schedule);
        }
        reset({
          image: null,
          first_name: "",
          last_name: "",
          phone_code: defaultCountryCode,
          phone_number: "",
          email: "",
          street_1: "",
          city: "",
          province: "",
          short_address: "",
          schedule: DEFAULT_MEMBER_SCHEDULE,
          permission_level: "2" as PermissionLevel,
          reassign_invoice_reminders: false,
          surveys_opt_in: false,
          invitation_language: "2" as string,
          custom_fields: initialTeamCustomFields,
        });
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

  const containerWidth = isMobile
    ? "w-full"
    : "w-[960px] max-w-[960px] min-w-[960px] shrink-0 grow-0";

  const addMemberFormMainVisible = !isEditMode || !isMemberLoading;
  const addMemberScrollRef = useBoundedScrollRootRef(addMemberFormMainVisible);
  useMobileKeyboardFocusGuard({
    enabled: isMobile,
    rootRef: addMemberScrollRef,
  });

  if (isEditMode && isMemberLoading) {
    return (
      <div
        className={`flex h-full min-h-0 w-full flex-1 items-center justify-center bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"}`}
      >
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#111827] border-t-transparent" />
      </div>
    );
  }
  const handleDiscard = () => {
    if (blocker.state === "blocked") {
      blocker.proceed();
    }
  };

  const handleStay = () => {
    if (blocker.state === "blocked") {
      blocker.reset();
    }
  };

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={blocker.state === "blocked"}
        onClose={handleStay}
        title={formatMessage({ id: "settings.unsavedChangesTitle" })}
        closeOnBackdropClick={false}
        buttons={[
          {
            click: handleStay,
            buttonModel: {
              content: formatMessage({ id: "settings.stay" }),
            },
          },
          {
            click: handleDiscard,
            buttonModel: {
              isPrimary: true,
              cssClass:
                "bg-black! text-white! hover:bg-black! hover:text-white!",
              content: formatMessage({ id: "settings.discardChanges" }),
            },
          },
        ]}
      >
        <p className="text-[#374151]">
          {formatMessage({ id: "settings.unsavedChangesMessage" })}
        </p>
      </Modal>
      <div
        className={`add-member-form flex h-full min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
      >
        <div
          ref={addMemberScrollRef}
          tabIndex={-1}
          className={boundedScrollRootClassName}
        >
          <FormHeader
            isEditMode={isEditMode}
            isOwner={isOwner}
            isInactive={isInactive}
            isPending={isPending}
            isMobile={isMobile}
            isSaving={isSaving}
            isScheduleModalOpen={isScheduleModalOpen}
            onBack={handleBackClick}
            onSave={() => handleSubmit(onSubmit, scrollToFirstError)()}
            onSaveAndCreate={() =>
              handleSubmit(onSubmitAndCreateAnother, scrollToFirstError)()
            }
            onDeactivate={() => setIsDeactivateModalOpen(true)}
            onResendInvitation={() => {
              if (memberId) {
                resendMutation.mutate(memberId);
              }
            }}
          />
          <div className="flex w-full max-w-full flex-col items-center gap-5 pb-10">
              {/* Primary Contact + Address + Working Hours */}
              <div
                className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}
              >
              <div className="flex flex-col gap-2 px-6 py-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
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

              <div className="px-6 py-4 flex flex-col gap-5">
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
                <div className="flex w-full  gap-1">
                  <div className="flex flex-col gap-1 w-full">
                    <Controller
                      name="first_name"
                      control={control}
                      rules={{
                        validate: (value, all) => {
                          const f = (value ?? "").trim();
                          const l = (all.last_name ?? "").trim();
                          if (!f && !l) return firstOrLastRequiredMsg;
                          if (f && !FORM_REGEX_VALIDATORS.textOnly.test(f)) {
                            return formatMessage({
                              id: "addClient.validation.firstNameAlphaOnly",
                            });
                          }
                          return true;
                        },
                      }}
                      render={({ field }) => (
                        <SyncfusionInput
                          label={formatMessage({
                            id: "addClient.firstName",
                          })}
                          placeholder={formatMessage({
                            id: "addClient.firstNamePlaceholder",
                          })}
                          value={field.value}
                          change={syncfusionChangeHandler(field.onChange)}
                          focus={() => clearErrors("first_name")}
                          error={!!errors.first_name}
                        />
                      )}
                    />
                    <ErrorMessage
                      errors={errors}
                      name="first_name"
                      render={({ message }) => (
                        <FieldErrorMessage message={message} className="mt-1" />
                      )}
                    />
                  </div>
                  <div className="flex flex-col gap-1 w-full">
                    <Controller
                      name="last_name"
                      control={control}
                      rules={{
                        validate: (value) => {
                          // const f = (all.first_name ?? '').trim()
                          const l = (value ?? "").trim();
                          // if (!f && !l) return firstOrLastRequiredMsg
                          if (l && !FORM_REGEX_VALIDATORS.textOnly.test(l)) {
                            return formatMessage({
                              id: "addClient.validation.lastNameAlphaOnly",
                            });
                          }
                          return true;
                        },
                      }}
                      render={({ field }) => (
                        <SyncfusionInput
                          label={formatMessage({
                            id: "addClient.lastName",
                          })}
                          placeholder={formatMessage({
                            id: "addClient.lastNamePlaceholder",
                          })}
                          value={field.value}
                          change={syncfusionChangeHandler(field.onChange)}
                          focus={() => clearErrors("last_name")}
                          error={!!errors.last_name}
                        />
                      )}
                    />
                    <ErrorMessage
                      errors={errors}
                      name="last_name"
                      render={({ message }) => (
                        <FieldErrorMessage message={message} className="mt-1" />
                      )}
                    />
                  </div>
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
                          required: false,
                          pattern: {
                            value: FORM_REGEX_VALIDATORS.phoneNumberRegex,
                            message: formatMessage({
                              id: "addMember.validation.phoneRequired",
                            }),
                          },
                        }}
                        render={({ field: numberField }) => (
                          <PhoneInput
                            label={formatMessage({
                              id: "addMember.phoneNumber",
                            })}
                            countryCode={codeField.value ?? defaultCountryCode}
                            onCountryCodeChange={codeField.onChange}
                            phoneNumber={numberField.value ?? ""}
                            onPhoneNumberChange={numberField.onChange}
                            countryOptions={phoneCountryOptions}
                            numberPlaceholder={formatMessage({
                              id: "addMember.phoneNumberPlaceholder",
                            })}
                            onNumberFocus={() => clearErrors("phone_number")}
                            error={!!errors.phone_number}
                          />
                        )}
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="phone_number"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>

                {/* Email */}
                <div>
                  <Controller
                    name="email"
                    control={control}
                    rules={{
                      required: false,
                      pattern: {
                        value: FORM_REGEX_VALIDATORS.validEmail,
                        message: formatMessage({
                          id: "addMember.validation.emailInvalid",
                        }),
                      },
                    }}
                    render={({ field }) => (
                      <SyncfusionInput
                        type="text"
                        label={formatMessage({
                          id: "addMember.email",
                        })}
                        placeholder={formatMessage({
                          id: "addMember.emailPlaceholder",
                        })}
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
              </div>

              <AddressSection />

              <WorkingHoursSection
                schedule={schedule}
                onEditSchedule={() => setIsScheduleModalOpen(true)}
              />
            </div>

            {/* Permissions */}
            <div
              className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}
            >
              <div className="flex items-center px-6 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A] h-[60px]">
                <h2 className="text-lg text-foreground">
                  {formatMessage({
                    id: "addMember.permissions",
                  })}
                </h2>
              </div>
              {isOwner ? (
                <div className="px-6 py-4 flex flex-col gap-4">
                  <p className="text-sm text-[#6B7280]">
                    {formatMessage({
                      id: "addMember.permissionsDescOwner",
                    })}
                  </p>
                </div>
              ) : (
                <PermissionsSection />
              )}
            </div>

            {/* Communications */}
            <div
              className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}
            >
              <div className="flex items-center px-6 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A] h-[60px]">
                <h2 className="text-lg text-foreground">
                  {formatMessage({
                    id: "addMember.communications",
                  })}
                </h2>
              </div>
              <CommunicationsSection isOwner={isOwner} />
            </div>

            {/* Custom fields */}
            {teamCustomFieldDefinitions.length > 0 && (
              <div
                className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}
              >
                <div className="flex items-center px-6 gap-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A] h-[60px]">
                  <h2 className="text-lg text-foreground">
                    {formatMessage({
                      id: "addMember.customFields.sectionTitle",
                    })}
                  </h2>
                </div>
                <div className="px-6 py-4 flex flex-col gap-5">
                  <CustomFieldsRenderer
                    control={control}
                    fields={teamCustomFieldDefinitions}
                  />
                </div>
              </div>
            )}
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
        isDeactivateOpen={isDeactivateModalOpen}
        isDeactivating={deactivateMutation.isPending}
        onDeactivateClose={() => setIsDeactivateModalOpen(false)}
        onDeactivateConfirm={handleDeactivate}
      />
    </FormProvider>
  );
}
