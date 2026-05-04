import { type Control } from "react-hook-form";
import { useIntl } from "react-intl";
import type { AddJobFormData } from "./constants";
import { CustomFieldsRenderer } from "@/modules/customFields/form/CustomFieldsRenderer";
import type { CustomFieldRenderDefinition } from "@/modules/customFields/form/customFieldFormValues";

interface ExtraFieldsSectionProps {
  containerWidth: string;
  control: Control<AddJobFormData>;
  fields: CustomFieldRenderDefinition[];
}

export function ExtraFieldsSection({
  containerWidth,
  control,
  fields,
}: ExtraFieldsSectionProps) {
  const { formatMessage } = useIntl();
  if (fields.length === 0) return null;

  return (
    <div
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}
    >
      <div className="flex items-center px-4 md:px-6 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "jobs.form.customFields.sectionTitle" })}
        </h2>
      </div>
      <div className="p-6 flex flex-col gap-5">
        <CustomFieldsRenderer control={control} fields={fields} />
      </div>
    </div>
  );
}
