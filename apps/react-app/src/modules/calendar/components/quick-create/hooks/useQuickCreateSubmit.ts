import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useIntl } from "react-intl";
import {
  useCreateServiceRequest,
  type CreateServiceRequestPayload,
} from "@/services/request-service";
import {
  buildCreateJobFormData,
  createJob,
} from "@/services/jobs-service";
import { ServiceRequestStatusEnum } from "@/modules/requests/service-request-status";
import type { AddJobFormData } from "@/modules/jobs/components/addJob/constants";
import {
  JOB_FORM_DEFAULT_VALUES,
} from "@/modules/jobs/components/addJob/constants";
import type { QuickCreateFormState, QuickCreateSchedule } from "../types";
import {
  hasScheduleErrors,
  validateQuickCreateSchedule,
  type QuickCreateScheduleErrors,
} from "../validateQuickCreateSchedule";

function buildRequestPayload(state: QuickCreateFormState): CreateServiceRequestPayload {
  const schedule = state.schedule;

  const startDate = schedule.isUnscheduled ? "" : (schedule.startDate ?? "");
  const endDate = schedule.isUnscheduled ? "" : (schedule.endDate ?? "");
  const startTime =
    schedule.isUnscheduled || schedule.isAnytime ? "" : (schedule.startTime ?? "");
  const endTime =
    schedule.isUnscheduled || schedule.isAnytime ? "" : (schedule.endTime ?? "");

  return {
    title: state.title || "",
    client_id: Number(state.clientId) || 0,
    property_id: Number(state.propertyId) || 0,
    address_id: Number(state.propertyId) || 0,
    overview_details: "",
    instructions: state.instructions || "",
    status: ServiceRequestStatusEnum.Pending,
    start_date: startDate,
    end_date: endDate,
    start_time: startTime,
    end_time: endTime,
    schedule_later: schedule.isUnscheduled,
    schedule_anytime: schedule.isAnytime,
    is_schedule_later: schedule.isUnscheduled ? 1 : 0,
    is_any_time: schedule.isAnytime ? 1 : 0,
    email_team_when_assigned: false,
    is_send_email_for_users: 0,
    assigned_team_member_ids: state.assignedUserIds.map(Number).filter(Boolean),
    user_ids: state.assignedUserIds.map(Number).filter(Boolean),
    team_reminder: "none",
    reminder: 0,
    has_assessment: 1,
    duration_in_hours: schedule.durationHours,
    notes: [],
    products: state.lineItems.map((li) => ({
      service_request_id: 0,
      product_id: Number(li.catalogId) || undefined,
      title: li.title,
      quantity: 1,
      unit_cost: 0,
      markup: 0,
      unit_price: li.unitPrice ?? 0,
      total: li.unitPrice ?? 0,
      description: li.description ?? "",
    })),
  };
}

function buildJobFormDataFromState(state: QuickCreateFormState): FormData {
  const schedule = state.schedule;

  const formData: Partial<AddJobFormData> = {
    ...JOB_FORM_DEFAULT_VALUES,
    name: state.title || "",
    number: state.jobNumber.replace(/\D/g, ""),
    client_id: state.clientId,
    address_id: state.propertyId,
    user_id: "",
    visit_instructions: state.instructions || "",
    visit_duration_in_hours: String(schedule.durationHours),
    visit_user_ids: state.assignedUserIds,
    visit_is_schedule_later: schedule.isUnscheduled,
    visit_is_any_time: schedule.isAnytime,
    visit_start_date: schedule.isUnscheduled ? "" : (schedule.startDate ?? ""),
    visit_end_date: schedule.isUnscheduled ? "" : (schedule.endDate ?? ""),
    visit_start_time:
      schedule.isUnscheduled || schedule.isAnytime ? "" : (schedule.startTime ?? ""),
    visit_end_time:
      schedule.isUnscheduled || schedule.isAnytime ? "" : (schedule.endTime ?? ""),
  };

    return buildCreateJobFormData({
    data: formData as AddJobFormData,
    notes: [],
    serviceItems: state.lineItems.map((li) => ({
      id: li.id,
      productId: Number(li.catalogId) || undefined,
      title: li.title,
      qty: 1,
      unitPrice: li.unitPrice ?? 0,
      unitCost: 0,
      markupPercent: 0,
      description: li.description ?? "",
      attachments: [],
    })),
  });
}

export function useQuickCreateSubmit(onSuccess: () => void) {
  const { formatMessage } = useIntl();
  const [isSaving, setIsSaving] = useState(false);
  const [validationError, setValidationError] = useState(false);
  const [jobNumberError, setJobNumberError] = useState(false);
  const [scheduleErrors, setScheduleErrors] = useState<QuickCreateScheduleErrors>({});
  const [scheduleFormSubmitted, setScheduleFormSubmitted] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const createRequestMutation = useCreateServiceRequest();

  const invalidateCalendar = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["calendar"] });
    queryClient.invalidateQueries({ queryKey: ["service-requests"] });
  }, [queryClient]);

  const revalidateSchedule = useCallback(
    (schedule: QuickCreateSchedule) => {
      if (!scheduleFormSubmitted) return;
      queueMicrotask(() => {
        setScheduleErrors(validateQuickCreateSchedule(schedule, formatMessage));
      });
    },
    [formatMessage, scheduleFormSubmitted],
  );

  const resetScheduleValidation = useCallback(() => {
    setScheduleErrors({});
    setScheduleFormSubmitted(false);
  }, []);

  const handleSave = useCallback(
    async (state: QuickCreateFormState) => {
      const missingClientOrAddress = !state.clientId || !state.propertyId;
      const jobDigits = state.jobNumber.replace(/\D/g, "");
      const missingJobNumber = state.mode === "job" && jobDigits === "";
      const nextScheduleErrors = validateQuickCreateSchedule(state.schedule, formatMessage);
      const hasScheduleValidationErrors = hasScheduleErrors(nextScheduleErrors);

      if (missingClientOrAddress || missingJobNumber || hasScheduleValidationErrors) {
        setValidationError(missingClientOrAddress);
        setJobNumberError(missingJobNumber);
        setScheduleErrors(nextScheduleErrors);
        if (hasScheduleValidationErrors) {
          setScheduleFormSubmitted(true);
        }
        return;
      }
      setValidationError(false);
      setJobNumberError(false);
      setScheduleErrors({});
      setScheduleFormSubmitted(false);
      setIsSaving(true);

      try {
        if (state.mode === "request") {
          const payload = buildRequestPayload(state);
          await new Promise<void>((resolve, reject) => {
            createRequestMutation.mutate(
              { payload, fromCalendar: true },
              {
                onSuccess: () => resolve(),
                onError: (err) => reject(err),
              },
            );
          });
          toast.success(formatMessage({ id: "calendar.quickCreate.requestSaved" }));
        } else {
          const formData = buildJobFormDataFromState(state);
          await createJob(formData, { fromCalendar: true });
          queryClient.invalidateQueries({ queryKey: ["jobs"] });
          toast.success(formatMessage({ id: "calendar.quickCreate.jobSaved" }));
        }

        invalidateCalendar();
        onSuccess();
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(msg || formatMessage({ id: "calendar.quickCreate.saveFailed" }));
      } finally {
        setIsSaving(false);
      }
    },
    [createRequestMutation, formatMessage, invalidateCalendar, onSuccess, queryClient],
  );

  const handleMoreOptions = useCallback(
    (state: QuickCreateFormState) => {
      const missingClientOrAddress = !state.clientId || !state.propertyId;
      const jobDigits = state.jobNumber.replace(/\D/g, "");
      const missingJobNumber = state.mode === "job" && jobDigits === "";
      const nextScheduleErrors = validateQuickCreateSchedule(state.schedule, formatMessage);
      const hasScheduleValidationErrors = hasScheduleErrors(nextScheduleErrors);

      if (missingClientOrAddress || missingJobNumber || hasScheduleValidationErrors) {
        setValidationError(missingClientOrAddress);
        setJobNumberError(missingJobNumber);
        setScheduleErrors(nextScheduleErrors);
        if (hasScheduleValidationErrors) {
          setScheduleFormSubmitted(true);
        }
        return;
      }
      setValidationError(false);
      setJobNumberError(false);
      setScheduleErrors({});
      setScheduleFormSubmitted(false);

      const prefillState: Record<string, unknown> = {
        clientId: state.clientId ? Number(state.clientId) : undefined,
        propertyId: state.propertyId ? Number(state.propertyId) : undefined,
        clientName: state.clientName || undefined,
        propertyDisplayText: state.propertyText || undefined,
        titlePrefill: state.title || undefined,
        jobNumberPrefill: state.mode === "job" ? jobDigits : undefined,
        instructionsPrefill: state.instructions || undefined,
        assignedUserIds: state.assignedUserIds,
        schedulePrefill: state.schedule,
        lineItemsPrefill: state.lineItems,
      };

      if (state.mode === "request") {
        const params = new URLSearchParams();
        if (state.clientId) params.set("client_id", state.clientId);
        if (state.propertyId) params.set("property_id", state.propertyId);
        navigate(`/requests/new?${params.toString()}`, { state: prefillState });
      } else {
        const params = new URLSearchParams();
        if (state.clientId) params.set("client_id", state.clientId);
        if (state.propertyId) params.set("property_id", state.propertyId);
        navigate(`/jobs/new?${params.toString()}`, { state: prefillState });
      }
    },
    [formatMessage, navigate],
  );

  const clearScheduleErrors = useCallback(() => {
    resetScheduleValidation();
  }, [resetScheduleValidation]);

  return {
    isSaving,
    validationError,
    jobNumberError,
    scheduleErrors,
    clearScheduleErrors,
    resetScheduleValidation,
    revalidateSchedule,
    jobNumberErrorMessage: jobNumberError
      ? formatMessage({ id: "jobs.form.validation.jobNumberRequired" })
      : undefined,
    handleSave,
    handleMoreOptions,
  };
}
