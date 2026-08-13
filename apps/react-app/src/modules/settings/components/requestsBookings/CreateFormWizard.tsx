import { useState } from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { HiOutlineCheckCircle } from "react-icons/hi2";
import {
  SyncfusionButton,
  SyncfusionInput,
  SyncfusionSwitch,
  Modal,
} from "@jadwalh-field/ui";
import {
  useCreateForm,
  type FormCreatePayload,
  type FormType,
} from "@/services/forms-service";
import {
  ServiceAreaMapEditor,
  SERVICE_AREA_DEFAULT_CENTER,
  type ServiceAreaCenter,
} from "./ServiceAreaMapEditor";

interface CreateFormWizardProps {
  onBack: () => void;
}

const DEFAULT_FORM_ID_BY_TYPE: Record<FormType, number> = {
  request: 1,
  job_booking: 2,
  assessment_booking: 3,
};

export function CreateFormWizard({ onBack }: CreateFormWizardProps) {
  const intl = useIntl();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formType, setFormType] = useState<FormType>("request");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [formPagesEnabled, setFormPagesEnabled] = useState(true);
  const [serviceAreaEnabled, setServiceAreaEnabled] = useState(false);
  const [serviceAreaRadiusKm, setServiceAreaRadiusKm] = useState(5);
  const [efficientSchedulingEnabled, setEfficientSchedulingEnabled] =
    useState(true);
  const [driveTimeLimitEnabled, setDriveTimeLimitEnabled] = useState(false);
  const [driveTimeMinutes, setDriveTimeMinutes] = useState(30);
  const [fixedBufferEnabled, setFixedBufferEnabled] = useState(true);
  const [fixedBufferMinutes, setFixedBufferMinutes] = useState(30);
  const [requireApproval, setRequireApproval] = useState(true);
  const [showServiceAreaPopup, setShowServiceAreaPopup] = useState(false);
  const [searchLocation, setSearchLocation] = useState("");
  const [zoneRadius, setZoneRadius] = useState(5);
  const [serviceAreaCenter, setServiceAreaCenter] = useState<ServiceAreaCenter>(
    SERVICE_AREA_DEFAULT_CENTER,
  );

  const openServiceAreaPopup = () => {
    setZoneRadius(serviceAreaRadiusKm);
    setSearchLocation("");
    setShowServiceAreaPopup(true);
  };

  const handleServiceAreaToggle = () => {
    if (serviceAreaEnabled) {
      setServiceAreaEnabled(false);
    } else {
      openServiceAreaPopup();
    }
  };

  const resetServiceAreaDraft = () => {
    setServiceAreaCenter(SERVICE_AREA_DEFAULT_CENTER);
    setZoneRadius(5);
    setSearchLocation("");
  };

  const createMutation = useCreateForm();

  const handleNext = () => {
    if (step === 1) {
      setStep(2);
    }
  };

  const handleCreate = () => {
    if (!title.trim()) return;
    const payload: FormCreatePayload = {
      title: title.trim(),
      type: formType,
      description: description.trim() || null,
      form_pages_enabled: formPagesEnabled,
    };
    if (formType === "assessment_booking") {
      payload.require_assessment_approval = requireApproval;
    }
    if (formType !== "request") {
      payload.service_area = {
        is_enabled: serviceAreaEnabled,
        latitude: serviceAreaEnabled ? serviceAreaCenter.lat : null,
        longitude: serviceAreaEnabled ? serviceAreaCenter.lng : null,
        diameter_km: serviceAreaEnabled ? serviceAreaRadiusKm : null,
      };
      payload.efficient_scheduling = {
        is_enabled: efficientSchedulingEnabled,
        mode: efficientSchedulingEnabled
          ? driveTimeLimitEnabled
            ? "drive_time_limit"
            : fixedBufferEnabled
              ? "fixed_buffer"
              : null
          : null,
        drive_time_minutes:
          efficientSchedulingEnabled && driveTimeLimitEnabled
            ? Math.max(1, Math.min(240, driveTimeMinutes || 30))
            : null,
        buffer_minutes:
          efficientSchedulingEnabled && fixedBufferEnabled
            ? fixedBufferMinutes
            : null,
      };
    }
    createMutation.mutate(payload, {
      onSuccess: (result) => {
        const editFormId =
          Number.isFinite(result.id) && result.id > 0
            ? result.id
            : DEFAULT_FORM_ID_BY_TYPE[formType];
        navigate(`/settings/requests-bookings/forms/${editFormId}/edit`);
      },
    });
  };

  const isBooking =
    formType === "job_booking" || formType === "assessment_booking";
  const isAssessment = formType === "assessment_booking";

  const formTypeOptions = [
    {
      value: "request" as const,
      label: intl.formatMessage({
        id: "settings.requestsBookings.formTypeRequest",
      }),
    },
    {
      value: "job_booking" as const,
      label: intl.formatMessage({
        id: "settings.requestsBookings.formTypeJobBooking",
      }),
    },
    {
      value: "assessment_booking" as const,
      label: intl.formatMessage({
        id: "settings.requestsBookings.formTypeAssessmentBooking",
      }),
    },
  ];

  if (step === 1) {
    return (
      <div className="w-full min-w-0 max-w-[630px]">
        <div className="min-h-[400px] bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden flex flex-col">
          <div className="flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[#3C3C434A] bg-[var(--color-bg-input)] px-4">
            <h2 className="text-lg font-medium text-foreground py-[12px]">
              {intl.formatMessage({
                id: "settings.requestsBookings.step1Title",
              })}
            </h2>
          </div>

          <div className="flex flex-col gap-4 p-6">
            <p className="text-sm text-[#6B7280]">
              {intl.formatMessage({
                id: "settings.requestsBookings.step1Description",
              })}
            </p>

            <div className="flex flex-col gap-3">
              {formTypeOptions.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-3 p-4 rounded-lg border border-[#E5E7EB] cursor-pointer hover:bg-[#F9FAFB] transition-colors has-checked:border-[#4F46E5] has-checked:bg-[#EEF2FF]"
                >
                  <input
                    type="radio"
                    name="formType"
                    value={opt.value}
                    checked={formType === opt.value}
                    onChange={() => {
                      setFormType(opt.value);
                      if (opt.value === "assessment_booking") {
                        setRequireApproval(true);
                      }
                      if (opt.value === "request") {
                        setFormPagesEnabled(true);
                      }
                    }}
                    className="accent-[#4F46E5] w-4 h-4"
                  />
                  <span className="text-sm font-medium text-[#111827]">
                    {opt.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between px-6 py-4 border-t border-[#E5E7EB] mt-auto">
            <SyncfusionButton variant="outline" onClick={onBack}>
              {intl.formatMessage({ id: "settings.requestsBookings.back" })}
            </SyncfusionButton>
            <SyncfusionButton variant="primary" onClick={handleNext}>
              {intl.formatMessage({ id: "settings.requestsBookings.next" })}
            </SyncfusionButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="w-full min-w-0 max-w-[630px]">
        <div className="min-h-[400px] bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden flex flex-col">
          <div className="flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[#3C3C434A] bg-[var(--color-bg-input)] px-4">
            <h2 className="text-lg font-medium text-foreground py-[12px]">
              {intl.formatMessage({
                id: "settings.requestsBookings.step2Title",
              })}
            </h2>
          </div>

          <div className="flex flex-col gap-5 p-6 overflow-y-auto">
            <SyncfusionInput
              width="100%"
              fullWidth
              label={intl.formatMessage({
                id:
                  formType === "request"
                    ? "settings.requestsBookings.createFormTitleLabel"
                    : "settings.requestsBookings.formTitleLabel",
              })}
              placeholder={intl.formatMessage({
                id: "settings.requestsBookings.formTitlePlaceholder",
              })}
              value={title}
              maxLength={100}
              change={(e: { value?: string }) =>
                setTitle(String(e.value ?? "").slice(0, 100))
              }
            />

            <div>
              <label className="text-sm font-medium text-[#111827]">
                {intl.formatMessage({
                  id:
                    formType === "request"
                      ? "settings.requestsBookings.descriptionLabel"
                      : "settings.requestsBookings.formDescriptionLabel",
                })}
              </label>
              <textarea
                className="min-h-[120px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm text-[#111827] outline-none focus:border-[#060606]"
                placeholder={intl.formatMessage({
                  id: "settings.requestsBookings.descriptionPlaceholder",
                })}
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 500))}
                maxLength={500}
                rows={4}
              />
            </div>

            {/* Request-specific: Form Pages toggle (default ON) */}
            {formType === "request" ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-[#111827]">
                    {intl.formatMessage({
                      id: "settings.requestsBookings.formPagesToggle",
                    })}
                  </span>
                  <div className="shrink-0 pt-0.5">
                    <SyncfusionSwitch
                      checked={formPagesEnabled}
                      change={() => setFormPagesEnabled(!formPagesEnabled)}
                    />
                  </div>
                </div>
                <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                  {intl.formatMessage({
                    id: "settings.requestsBookings.formPagesHint",
                  })}
                </p>
              </div>
            ) : null}

            {/* Booking-specific fields */}
            {isBooking && (
              <>
                <hr className="border-[#E5E7EB]" />

                {/* Service Area */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#374151]">
                      {intl.formatMessage({
                        id: "settings.requestsBookings.serviceAreaToggle",
                      })}
                    </span>
                    <SyncfusionSwitch
                      checked={serviceAreaEnabled}
                      change={() => setServiceAreaEnabled(!serviceAreaEnabled)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-[#6B7280]">
                      {intl.formatMessage({
                        id: "settings.requestsBookings.serviceAreaDescription",
                      })}
                    </p>
                    {serviceAreaEnabled && (
                      <button
                        type="button"
                        onClick={openServiceAreaPopup}
                        className="text-sm text-[#4F46E5] hover:underline text-start cursor-pointer mt-1"
                      >
                        {intl.formatMessage({
                          id: "settings.requestsBookings.editServiceArea",
                        })}
                      </button>
                    )}
                  </div>
                </div>

                {/* Efficient Scheduling */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#374151]">
                      {intl.formatMessage({
                        id: "settings.requestsBookings.efficientSchedulingToggle",
                      })}
                    </span>
                    <SyncfusionSwitch
                      checked={efficientSchedulingEnabled}
                      change={() => {
                        const next = !efficientSchedulingEnabled;
                        setEfficientSchedulingEnabled(next);
                        if (next) {
                          setDriveTimeLimitEnabled(false);
                          setFixedBufferEnabled(true);
                          setDriveTimeMinutes(30);
                          setFixedBufferMinutes(30);
                        } else {
                          setDriveTimeLimitEnabled(false);
                          setFixedBufferEnabled(false);
                        }
                      }}
                    />
                  </div>
                  <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                    {intl.formatMessage({
                      id: "settings.requestsBookings.efficientSchedulingHint",
                    })}
                  </p>
                </div>

                {efficientSchedulingEnabled ? (
                  <div
                    role="radiogroup"
                    aria-label={intl.formatMessage({
                      id: "settings.requestsBookings.efficientSchedulingToggle",
                    })}
                    className="flex flex-col gap-4"
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="radio"
                        name="efficientMode"
                        value="DRIVE_TIME"
                        checked={driveTimeLimitEnabled}
                        onChange={() => {
                          setDriveTimeLimitEnabled(true);
                          setFixedBufferEnabled(false);
                          if (
                            !Number.isFinite(driveTimeMinutes) ||
                            driveTimeMinutes < 1
                          ) {
                            setDriveTimeMinutes(30);
                          }
                        }}
                        className="mt-0.5 h-4 w-4 accent-[#15803D]"
                      />
                      <div className="flex flex-1 flex-col gap-1">
                        <span className="text-sm font-semibold text-[#111827]">
                          {intl.formatMessage({
                            id: "settings.requestsBookings.driveTimeLimitTitle",
                          })}
                        </span>
                        <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                          {intl.formatMessage({
                            id: "settings.requestsBookings.driveTimeLimitLabel",
                          })}
                        </p>
                        {driveTimeLimitEnabled ? (
                          <div className="mt-2 flex items-center gap-2">
                            <SyncfusionInput
                              width={100}
                              fullWidth={false}
                              type="text"
                              maxLength={3}
                              value={String(driveTimeMinutes)}
                              change={(e: { value?: string }) => {
                                const raw = String(e.value ?? "")
                                  .replace(/\D/g, "")
                                  .slice(0, 3);
                                if (raw === "") {
                                  setDriveTimeMinutes(30);
                                  return;
                                }
                                const v = Number(raw);
                                if (!Number.isFinite(v)) return;
                                setDriveTimeMinutes(
                                  Math.max(1, Math.min(240, v)),
                                );
                              }}
                              htmlAttributes={
                                {
                                  inputMode: "numeric",
                                  pattern: "[0-9]*",
                                  min: "1",
                                  max: "240",
                                  required: "true",
                                } as unknown as Record<string, string>
                              }
                            />
                            <span className="text-sm text-[#6B7280]">
                              {intl.formatMessage({
                                id: "settings.requestsBookings.minutes",
                              })}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </label>

                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="radio"
                        name="efficientMode"
                        value="BUFFER_TIME"
                        checked={fixedBufferEnabled}
                        onChange={() => {
                          setFixedBufferEnabled(true);
                          setDriveTimeLimitEnabled(false);
                        }}
                        className="mt-0.5 h-4 w-4 accent-[#4F46E5]"
                      />
                      <div className="flex flex-1 flex-col gap-1">
                        <span className="text-sm font-semibold text-[#111827]">
                          {intl.formatMessage({
                            id: "settings.requestsBookings.fixedBufferTitle",
                          })}
                        </span>
                        <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                          {intl.formatMessage({
                            id: "settings.requestsBookings.fixedBufferLabel",
                          })}
                        </p>
                        {fixedBufferEnabled ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {(
                              [
                                {
                                  minutes: 30 as const,
                                  labelId:
                                    "settings.requestsBookings.buffer30min",
                                },
                                {
                                  minutes: 60 as const,
                                  labelId:
                                    "settings.requestsBookings.buffer1hour",
                                },
                              ] as const
                            ).map(({ minutes, labelId }) => {
                              const selected = fixedBufferMinutes === minutes;
                              return (
                                <button
                                  key={minutes}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setFixedBufferMinutes(minutes);
                                  }}
                                  className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border-2 bg-white px-3 py-1.5 text-sm font-medium text-[#374151] ${
                                    selected
                                      ? "border-[#4F46E5] shadow-sm"
                                      : "border-[#D1D5DB] hover:bg-[#FAFAFA]"
                                  }`}
                                >
                                  <span>
                                    {intl.formatMessage({ id: labelId })}
                                  </span>
                                  {selected ? (
                                    <HiOutlineCheckCircle
                                      className="h-4 w-4 shrink-0 text-[#0D2B46]"
                                      aria-hidden
                                    />
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    </label>
                  </div>
                ) : null}

                {/* Assessment-only: same booking fields as job + approval toggle */}
                {isAssessment ? (
                  <>
                    <hr className="border-[#E5E7EB]" />
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-sm font-semibold text-[#111827]">
                          {intl.formatMessage({
                            id: "settings.requestsBookings.requireApprovalToggle",
                          })}
                        </span>
                        <div className="shrink-0 pt-0.5">
                          <SyncfusionSwitch
                            checked={requireApproval}
                            change={() => setRequireApproval(!requireApproval)}
                          />
                        </div>
                      </div>
                      <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                        {intl.formatMessage({
                          id: "settings.requestsBookings.requireApprovalHint",
                        })}
                      </p>
                    </div>
                  </>
                ) : null}
              </>
            )}
          </div>

          <div className="flex items-center justify-between px-6 py-4 border-t border-[#E5E7EB] mt-auto">
            <SyncfusionButton variant="outline" onClick={() => setStep(1)}>
              {intl.formatMessage({ id: "settings.requestsBookings.back" })}
            </SyncfusionButton>
            <SyncfusionButton
              variant="primary"
              onClick={handleCreate}
              disabled={!title.trim() || createMutation.isPending}
            >
              {createMutation.isPending
                ? intl.formatMessage({ id: "loading" })
                : intl.formatMessage({
                    id: "settings.requestsBookings.createForm",
                  })}
            </SyncfusionButton>
          </div>
        </div>
      </div>

      {/* Service Area Popup */}
      <Modal
        isOpen={showServiceAreaPopup}
        onClose={() => setShowServiceAreaPopup(false)}
        title={intl.formatMessage({
          id: "settings.requestsBookings.serviceAreaPopupTitle",
        })}
        className="add-product-service-settings-modal"
        maxWidth="600px"
        closeButtonLabel={intl.formatMessage({
          id: "settings.requestsBookings.close",
        })}
        buttons={[
          {
            click: () => {
              setServiceAreaRadiusKm(zoneRadius);
              setServiceAreaEnabled(true);
              setShowServiceAreaPopup(false);
            },
            buttonModel: {
              isPrimary: true,
              content: intl.formatMessage({
                id: "settings.requestsBookings.save",
              }),
            },
          },
        ]}
      >
        <ServiceAreaMapEditor
          active={showServiceAreaPopup}
          searchText={searchLocation}
          onSearchTextChange={setSearchLocation}
          center={serviceAreaCenter}
          onCenterChange={setServiceAreaCenter}
          radiusKm={zoneRadius}
          onRadiusKmChange={setZoneRadius}
          onReset={resetServiceAreaDraft}
        />
      </Modal>
    </>
  );
}
