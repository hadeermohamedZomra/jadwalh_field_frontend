import { useIntl } from "react-intl";
import type { FormConfirmationMessageConfig } from "./form-builder-confirmation";
import { FormBuilderConfirmationEditor } from "./FormBuilderConfirmationEditor";

export interface FormBuilderConfirmationCanvasBlockProps {
  config: FormConfirmationMessageConfig;
  onChange: (patch: Partial<FormConfirmationMessageConfig>) => void;
}

export function FormBuilderConfirmationCanvasBlock({
  config,
  onChange,
}: FormBuilderConfirmationCanvasBlockProps) {
  const intl = useIntl();

  return (
    <div className="mt-6 w-full min-w-0" data-confirmation-root>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[#9CA3AF] m-0">
        {intl.formatMessage({
          id: "settings.requestsBookings.confirmation.canvasLabel",
        })}
      </p>
      <div className="rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] p-4">
        <FormBuilderConfirmationEditor
          config={config}
          onChange={onChange}
          variant="canvas"
        />
      </div>
    </div>
  );
}
