import { useIntl } from "react-intl";
import type { FormConfirmationMessageConfig } from "./form-builder-confirmation";
import { FormBuilderConfirmationEditor } from "./FormBuilderConfirmationEditor";

export interface FormBuilderConfirmationCanvasBlockProps {
  config: FormConfirmationMessageConfig;
  onChange: (patch: Partial<FormConfirmationMessageConfig>) => void;
  errors?: string[];
}

export function FormBuilderConfirmationCanvasBlock({
  config,
  onChange,
  errors = [],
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
        {errors.length > 0 && (
          <ul className="mt-3 m-0 flex flex-col gap-1 list-none p-0">
            {errors.map((message, index) => (
              <li
                key={index}
                className="text-xs text-red-600 leading-relaxed"
              >
                {message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
