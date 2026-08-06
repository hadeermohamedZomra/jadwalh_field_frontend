import { useEffect } from "react";
import { useIntl } from "react-intl";
import { useNavigate, useParams } from "react-router-dom";
import { useGetForm } from "@/services/forms-service";
import { FormBuilderPage } from "./FormBuilderPage";

function getErrorStatus(error: unknown): number | undefined {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return typeof status === "number" ? status : undefined;
}

export function RequestsBookingsFormBuilderRoute() {
  const intl = useIntl();
  const navigate = useNavigate();
  const { formId: formIdParam } = useParams<{ formId: string }>();
  const formId = Number(formIdParam);
  const hasValidFormId = Number.isFinite(formId) && formId > 0;

  const { data: form, isLoading, isError, error } = useGetForm(
    hasValidFormId ? formId : null,
  );

  useEffect(() => {
    if (!hasValidFormId) {
      navigate("/settings/requests-bookings", { replace: true });
    }
  }, [hasValidFormId, navigate]);

  useEffect(() => {
    if (isError && getErrorStatus(error) === 404) {
      navigate("/404", { replace: true });
    }
  }, [isError, error, navigate]);

  if (!hasValidFormId) {
    return null;
  }

  if (isError) {
    return null;
  }

  const title = form?.title ?? "";

  if (isLoading && !title) {
    return (
      <div
        className="flex w-full items-center justify-center bg-[#F9FAFB] text-sm text-[#6B7280]"
        style={{ height: "var(--app-viewport-height)" }}
      >
        {intl.formatMessage({ id: "loading" })}
      </div>
    );
  }

  return (
    <div
      className="flex w-full min-w-0 flex-col overflow-hidden bg-[#F9FAFB]"
      style={{ height: "var(--app-viewport-height)", maxHeight: "var(--app-viewport-height)" }}
    >
      <FormBuilderPage
        formId={formId}
        formTitle={title}
        onCancel={() => navigate("/settings/requests-bookings")}
      />
    </div>
  );
}
