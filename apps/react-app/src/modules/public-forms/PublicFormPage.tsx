import { useIntl } from "react-intl";
import { useParams } from "react-router-dom";
import { useGetPublicForm } from "@/services/forms-service";
import { hydrateFormFromDetail } from "../settings/components/requestsBookings/form-builder-hydrate";
import { isBookingQuestionType } from "./public-form-values";
import { PublicFormRenderer } from "./PublicFormRenderer";

function getErrorStatus(error: unknown): number | undefined {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return typeof status === "number" ? status : undefined;
}

export function PublicFormPage() {
  const intl = useIntl();
  const { uuid } = useParams<{ uuid: string }>();
  const hasValidUuid = !!uuid && uuid.trim() !== "";

  const { data: form, isLoading, isError, error } = useGetPublicForm(
    hasValidUuid ? uuid : undefined,
  );

  if (!hasValidUuid || isError) {
    const notFound = isError && getErrorStatus(error) === 404;
    return (
      <div
        className="flex w-full items-center justify-center bg-[#F9FAFB] px-6 text-sm text-[#6B7280]"
        style={{ height: "var(--app-viewport-height)" }}
      >
        <p className="max-w-md text-center">
          {intl.formatMessage({
            id: notFound ? "publicForm.notFound" : "auth.errorGeneric",
          })}
        </p>
      </div>
    );
  }

  if (isLoading || !form) {
    return (
      <div
        className="flex w-full items-center justify-center bg-[#F9FAFB] text-sm text-[#6B7280]"
        style={{ height: "var(--app-viewport-height)" }}
      >
        {intl.formatMessage({ id: "loading" })}
      </div>
    );
  }

  const hydrated = hydrateFormFromDetail(form, intl);
  const showPostalCodeIntro = isBookingQuestionType(form.type);

  return (
    <div
      className="flex w-full min-w-0 flex-col items-center overflow-y-auto bg-[#F9FAFB] py-8"
      style={{ height: "var(--app-viewport-height)", maxHeight: "var(--app-viewport-height)" }}
    >
      <PublicFormRenderer
        formUuid={form.uuid ?? uuid!}
        formTitle={form.title}
        hydrated={hydrated}
        formPagesEnabled={form.form_pages_enabled === true}
        showPostalCodeIntro={showPostalCodeIntro}
      />
    </div>
  );
}
