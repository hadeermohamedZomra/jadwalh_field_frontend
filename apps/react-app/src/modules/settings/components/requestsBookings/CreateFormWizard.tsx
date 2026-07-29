import { useState } from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import {
  SyncfusionButton,
  SyncfusionInput,
  SyncfusionSwitch,
  Modal,
} from "@jadwalh-field/ui";
import { useCreateForm, type FormType } from "@/services/forms-service";

interface CreateFormWizardProps {
  onBack: () => void;
}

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
  const [efficientSchedulingEnabled, setEfficientSchedulingEnabled] = useState(false);
  const [driveTimeLimitEnabled, setDriveTimeLimitEnabled] = useState(false);
  const [driveTimeMinutes, setDriveTimeMinutes] = useState(30);
  const [fixedBufferEnabled, setFixedBufferEnabled] = useState(false);
  const [fixedBufferMinutes, setFixedBufferMinutes] = useState(30);
  const [requireApproval, setRequireApproval] = useState(true);
  const [showServiceAreaPopup, setShowServiceAreaPopup] = useState(false);
  const [searchLocation, setSearchLocation] = useState("");
  const [zoneRadius, setZoneRadius] = useState(5);

  const createMutation = useCreateForm();

  const handleNext = () => {
    if (step === 1) {
      setStep(2);
    }
  };

  const handleCreate = () => {
    if (!title.trim()) return;
    const payload: Parameters<typeof createMutation.mutate>[0] = {
      title: title.trim(),
      type: formType,
      description: description.trim() || undefined,
      form_pages_enabled: formType === "request" ? formPagesEnabled : undefined,
      service_area_enabled: formType !== "request" ? serviceAreaEnabled : undefined,
      service_area_radius_km: formType !== "request" && serviceAreaEnabled ? serviceAreaRadiusKm : undefined,
      efficient_scheduling_enabled: formType !== "request" ? efficientSchedulingEnabled : undefined,
      drive_time_limit_enabled: formType !== "request" && efficientSchedulingEnabled ? driveTimeLimitEnabled : undefined,
      drive_time_limit_minutes: formType !== "request" && efficientSchedulingEnabled && driveTimeLimitEnabled ? driveTimeMinutes : undefined,
      fixed_buffer_time_enabled: formType !== "request" && efficientSchedulingEnabled ? fixedBufferEnabled : undefined,
      fixed_buffer_time_minutes: formType !== "request" && efficientSchedulingEnabled && fixedBufferEnabled ? fixedBufferMinutes : undefined,
      require_assessment_approval: formType === "assessment_booking" ? requireApproval : undefined,
    };
    createMutation.mutate(payload, {
      onSuccess: (result) => {
        navigate(`/settings/requests-bookings/forms/${result.id}/edit`, {
          state: { title: result.title },
        });
      },
    });
  };

  const isBooking = formType === "job_booking" || formType === "assessment_booking";
  const isAssessment = formType === "assessment_booking";

  const formTypeOptions = [
    { value: "request" as const, label: intl.formatMessage({ id: "settings.requestsBookings.formTypeRequest" }) },
    { value: "job_booking" as const, label: intl.formatMessage({ id: "settings.requestsBookings.formTypeJobBooking" }) },
    { value: "assessment_booking" as const, label: intl.formatMessage({ id: "settings.requestsBookings.formTypeAssessmentBooking" }) },
  ];

  if (step === 1) {
    return (
      <div className="w-full min-w-0 max-w-[630px]">
        <div className="min-h-[400px] bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden flex flex-col">
          <div className="flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[#3C3C434A] bg-[var(--color-bg-input)] px-4">
            <h2 className="text-lg font-medium text-foreground py-[12px]">
              {intl.formatMessage({ id: "settings.requestsBookings.step1Title" })}
            </h2>
          </div>

          <div className="flex flex-col gap-4 p-6">
            <p className="text-sm text-[#6B7280]">
              {intl.formatMessage({ id: "settings.requestsBookings.step1Description" })}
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
                    onChange={() => setFormType(opt.value)}
                    className="accent-[#4F46E5] w-4 h-4"
                  />
                  <span className="text-sm font-medium text-[#111827]">{opt.label}</span>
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
              {intl.formatMessage({ id: "settings.requestsBookings.step2Title" })}
            </h2>
          </div>

          <div className="flex flex-col gap-5 p-6 overflow-y-auto">
            {/* Title */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#374151]">
                {intl.formatMessage({ id: "settings.requestsBookings.formTitleLabel" })}
              </label>
              <SyncfusionInput
                width="100%"
                fullWidth
                placeholder={intl.formatMessage({ id: "settings.requestsBookings.formTitlePlaceholder" })}
                value={title}
                maxLength={100}
                input={(e: { value?: string }) => setTitle(e.value ?? "")}
              />
            </div>

            {/* Description */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-[#374151]">
                {intl.formatMessage({ id: "settings.requestsBookings.descriptionLabel" })}
              </label>
              <textarea
                className="min-h-[72px] w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm text-[#111827] outline-none focus:border-[#060606] resize-none"
                placeholder={intl.formatMessage({ id: "settings.requestsBookings.descriptionPlaceholder" })}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
                rows={3}
              />
            </div>

            {/* Request-specific: Form Pages toggle */}
            {formType === "request" && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#374151]">
                    {intl.formatMessage({ id: "settings.requestsBookings.formPagesToggle" })}
                  </span>
                  <SyncfusionSwitch
                    checked={formPagesEnabled}
                    change={() => setFormPagesEnabled(!formPagesEnabled)}
                  />
                </div>
                <p className="text-xs text-[#6B7280]">
                  {intl.formatMessage({ id: "settings.requestsBookings.formPagesHint" })}
                </p>
              </div>
            )}

            {/* Booking-specific fields */}
            {isBooking && (
              <>
                <hr className="border-[#E5E7EB]" />

                {/* Service Area */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#374151]">
                      {intl.formatMessage({ id: "settings.requestsBookings.serviceAreaToggle" })}
                    </span>
                    <SyncfusionSwitch
                      checked={serviceAreaEnabled}
                      change={() => setServiceAreaEnabled(!serviceAreaEnabled)}
                    />
                  </div>
                  <p className="text-xs text-[#6B7280]">
                    {intl.formatMessage({ id: "settings.requestsBookings.serviceAreaDescription" })}
                  </p>
                  {serviceAreaEnabled && (
                    <button
                      onClick={() => setShowServiceAreaPopup(true)}
                      className="text-sm text-[#4F46E5] hover:underline text-start cursor-pointer mt-1"
                    >
                      {intl.formatMessage({ id: "settings.requestsBookings.editServiceArea" })}
                    </button>
                  )}
                </div>

                {/* Efficient Scheduling */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#374151]">
                      {intl.formatMessage({ id: "settings.requestsBookings.efficientSchedulingToggle" })}
                    </span>
                    <SyncfusionSwitch
                      checked={efficientSchedulingEnabled}
                      change={() => {
                        setEfficientSchedulingEnabled(!efficientSchedulingEnabled);
                        if (efficientSchedulingEnabled) {
                          setDriveTimeLimitEnabled(false);
                          setFixedBufferEnabled(false);
                        }
                      }}
                    />
                  </div>
                  {efficientSchedulingEnabled && (
                    <p className="text-xs text-[#6B7280]">
                      {intl.formatMessage({ id: "settings.requestsBookings.efficientSchedulingHint" })}
                    </p>
                  )}
                </div>

                {efficientSchedulingEnabled && (
                  <div className="flex flex-col gap-4 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                    {/* Drive time limit */}
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="radio"
                        name="efficientMode"
                        checked={driveTimeLimitEnabled && !fixedBufferEnabled}
                        onChange={() => {
                          setDriveTimeLimitEnabled(true);
                          setFixedBufferEnabled(false);
                        }}
                        className="accent-[#4F46E5] w-4 h-4 mt-0.5"
                      />
                      <div className="flex flex-col gap-1 flex-1">
                        <span className="text-sm font-medium text-[#111827]">
                          {intl.formatMessage({ id: "settings.requestsBookings.driveTimeLimitLabel" })}
                        </span>
                        {(driveTimeLimitEnabled && !fixedBufferEnabled) && (
                          <div className="flex items-center gap-2 mt-2">
                            <SyncfusionInput
                              width={100}
                              type="number"
                              value={String(driveTimeMinutes)}
                              input={(e: { value?: string }) => {
                                const v = Number(e.value ?? 30);
                                setDriveTimeMinutes(Math.max(1, Math.min(240, v || 30)));
                              }}
                              htmlAttributes={{ min: "1", max: "240", step: "1" } as unknown as Record<string, string>}
                            />
                            <span className="text-sm text-[#6B7280]">
                              {intl.formatMessage({ id: "settings.requestsBookings.minutes" })}
                            </span>
                          </div>
                        )}
                      </div>
                    </label>

                    {/* Fixed buffer time */}
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="radio"
                        name="efficientMode"
                        checked={fixedBufferEnabled && !driveTimeLimitEnabled}
                        onChange={() => {
                          setFixedBufferEnabled(true);
                          setDriveTimeLimitEnabled(false);
                        }}
                        className="accent-[#4F46E5] w-4 h-4 mt-0.5"
                      />
                      <div className="flex flex-col gap-1 flex-1">
                        <span className="text-sm font-medium text-[#111827]">
                          {intl.formatMessage({ id: "settings.requestsBookings.fixedBufferLabel" })}
                        </span>
                        {fixedBufferEnabled && (
                          <div className="flex items-center gap-3 mt-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name="bufferDuration"
                                checked={fixedBufferMinutes === 30}
                                onChange={() => setFixedBufferMinutes(30)}
                                className="accent-[#4F46E5]"
                              />
                              <span className="text-sm text-[#374151]">
                                {intl.formatMessage({ id: "settings.requestsBookings.buffer30min" })}
                              </span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name="bufferDuration"
                                checked={fixedBufferMinutes === 60}
                                onChange={() => setFixedBufferMinutes(60)}
                                className="accent-[#4F46E5]"
                              />
                              <span className="text-sm text-[#374151]">
                                {intl.formatMessage({ id: "settings.requestsBookings.buffer1hour" })}
                              </span>
                            </label>
                          </div>
                        )}
                      </div>
                    </label>
                  </div>
                )}

                {/* Assessment-specific: Require approval */}
                {isAssessment && (
                  <>
                    <hr className="border-[#E5E7EB]" />
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[#374151]">
                          {intl.formatMessage({ id: "settings.requestsBookings.requireApprovalToggle" })}
                        </span>
                        <SyncfusionSwitch
                          checked={requireApproval}
                          change={() => setRequireApproval(!requireApproval)}
                        />
                      </div>
                      <p className="text-xs text-[#6B7280]">
                        {intl.formatMessage({ id: "settings.requestsBookings.requireApprovalHint" })}
                      </p>
                    </div>
                  </>
                )}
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
                : intl.formatMessage({ id: "settings.requestsBookings.createForm" })}
            </SyncfusionButton>
          </div>
        </div>
      </div>

      {/* Service Area Popup */}
      <Modal
        isOpen={showServiceAreaPopup}
        onClose={() => setShowServiceAreaPopup(false)}
        title={intl.formatMessage({ id: "settings.requestsBookings.serviceAreaPopupTitle" })}
        className="add-product-service-settings-modal"
        maxWidth="600px"
        closeButtonLabel={intl.formatMessage({ id: "settings.requestsBookings.close" })}
        buttons={[
          {
            click: () => {
              setServiceAreaRadiusKm(zoneRadius);
              setShowServiceAreaPopup(false);
            },
            buttonModel: {
              isPrimary: true,
              content: intl.formatMessage({ id: "settings.requestsBookings.save" }),
            },
          },
        ]}
      >
        <div className="flex flex-col gap-4">
          <SyncfusionInput
            width="100%"
            fullWidth
            placeholder={intl.formatMessage({ id: "settings.requestsBookings.searchLocationPlaceholder" })}
            value={searchLocation}
            input={(e: { value?: string }) => setSearchLocation(e.value ?? "")}
          />
          <div className="h-[300px] bg-[#F3F4F6] rounded-lg flex items-center justify-center text-sm text-[#9CA3AF]">
            {intl.formatMessage({ id: "settings.requestsBookings.mapPlaceholder" })}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-[#374151] whitespace-nowrap">
              {intl.formatMessage({ id: "settings.requestsBookings.zoneRadiusLabel" })}
            </label>
            <SyncfusionInput
              width={100}
              type="number"
              value={String(zoneRadius)}
              input={(e: { value?: string }) => {
                const v = Number(e.value ?? 5);
                setZoneRadius(Math.max(1, Math.min(500, v || 5)));
              }}
              htmlAttributes={{ min: "1", max: "500", step: "1" } as unknown as Record<string, string>}
            />
            <span className="text-sm text-[#6B7280]">
              {intl.formatMessage({ id: "settings.requestsBookings.km" })}
            </span>
            <SyncfusionButton
              variant="outline"
              onClick={() => setZoneRadius(5)}
              className="ml-auto"
            >
              {intl.formatMessage({ id: "settings.requestsBookings.resetArea" })}
            </SyncfusionButton>
          </div>
        </div>
      </Modal>
    </>
  );
}
