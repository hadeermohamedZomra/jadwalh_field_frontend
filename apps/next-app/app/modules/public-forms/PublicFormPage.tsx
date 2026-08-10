'use client'

import { useIntl } from "react-intl";
import { useParams } from "next/navigation";
import { useGetPublicForm } from "@/app/services/public-form-service";
import { hydrateFormFromDetail } from "@/app/modules/form-builder-shared/form-builder-hydrate";
import { isBookingQuestionType } from "./public-form-values";
import { PublicFormRenderer } from "./PublicFormRenderer";

function getErrorStatus(error: unknown): number | undefined {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return typeof status === "number" ? status : undefined;
}

export function PublicFormPage() {
  const intl = useIntl();
  const params = useParams<{ uuid: string }>();
  const uuid = params?.uuid ?? "";
  const hasValidUuid = !!uuid && uuid.trim() !== "";

  const { data: form, isLoading, isError, error } = useGetPublicForm(
    hasValidUuid ? uuid : undefined,
  );

  if (!hasValidUuid || isError) {
    const notFound = isError && getErrorStatus(error) === 404;
    return (
      <div
        className="flex w-full items-center justify-center bg-[#F9FAFB] px-6 text-sm text-[#6B7280]"
        style={{ height: "100dvh" }}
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
        style={{ height: "100dvh" }}
      >
        {intl.formatMessage({ id: "loading" })}
      </div>
    );
  }

  const hydrated = hydrateFormFromDetail(form, intl);
  const showPostalCodeIntro = isBookingQuestionType(form.type);

  return (
    <div
      className="flex min-h-0 min-w-0 w-full flex-1 items-start justify-center overflow-y-auto bg-[#F9FAFB] p-4 sm:p-6 md:p-10"
      style={{ minHeight: "100dvh", maxHeight: "100dvh" }}
    >
      <PublicFormRenderer
        formUuid={form.uuid ?? uuid}
        formTitle={form.title}
        hydrated={hydrated}
        formPagesEnabled={form.form_pages_enabled === true}
        showPostalCodeIntro={showPostalCodeIntro}
      />
    </div>
  );
}
