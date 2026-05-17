import { type Control } from "react-hook-form";
import { useIntl } from "react-intl";
import type { AddInvoiceFormData } from "./constants";
import { CustomFieldsRenderer } from "@/modules/customFields/form/CustomFieldsRenderer";
import type { CustomFieldRenderDefinition } from "@/modules/customFields/form/customFieldFormValues";

interface InvoiceExtraFieldsSectionProps {
  containerWidth: string;
  control: Control<AddInvoiceFormData>;
  fields: CustomFieldRenderDefinition[];
}

export function InvoiceExtraFieldsSection({
  containerWidth,
  control,
  fields,
}: InvoiceExtraFieldsSectionProps) {
  const { formatMessage } = useIntl();
  if (fields.length === 0) return null;

  return (
    <div
      className={`${containerWidth} rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "invoices.form.customFields.sectionTitle" })}
        </h2>
      </div>
      <div className="flex flex-col gap-5 p-6">
        <CustomFieldsRenderer control={control} fields={fields} />
      </div>
    </div>
  );
}
