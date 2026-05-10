import { ErrorMessage } from "@hookform/error-message";
import { FieldErrorMessage } from "@jadwalh-field/ui";
import type { FieldErrors } from "react-hook-form";
import type { AddJobFormData } from "../constants";

export function ScheduleFieldErrorSlot({
  errors,
  name,
}: {
  errors: FieldErrors<AddJobFormData>;
  name: keyof FieldErrors<AddJobFormData>;
}) {
  return (
    <div className="mt-1">
      <ErrorMessage
        errors={errors}
        name={name}
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-0" />
        )}
      />
    </div>
  );
}
