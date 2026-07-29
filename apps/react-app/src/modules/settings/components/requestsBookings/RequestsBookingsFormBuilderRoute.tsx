import { useEffect } from "react";
import { useIntl } from "react-intl";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useGetForm } from "@/services/forms-service";
import { FormBuilderPage } from "./FormBuilderPage";

export function RequestsBookingsFormBuilderRoute() {
  const intl = useIntl();
  const navigate = useNavigate();
  const { formId: formIdParam } = useParams<{ formId: string }>();
  const location = useLocation();
  const formId = Number(formIdParam);
  const stateTitle = (location.state as { title?: string } | null)?.title;

  const { data: form, isLoading } = useGetForm(Number.isFinite(formId) ? formId : null);

  useEffect(() => {
    if (!Number.isFinite(formId)) {
      navigate("/settings/requests-bookings", { replace: true });
    }
  }, [formId, navigate]);

  if (!Number.isFinite(formId)) {
    return null;
  }

  const title = stateTitle ?? form?.title ?? "";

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
