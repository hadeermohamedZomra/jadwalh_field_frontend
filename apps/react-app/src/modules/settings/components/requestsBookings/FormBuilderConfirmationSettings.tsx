import type { FormConfirmationMessageConfig } from "./form-builder-confirmation";
import { FormBuilderConfirmationEditor } from "./FormBuilderConfirmationEditor";

export interface FormBuilderConfirmationSettingsProps {
  config: FormConfirmationMessageConfig;
  onChange: (patch: Partial<FormConfirmationMessageConfig>) => void;
}

/** @deprecated Prefer canvas inline editor; kept for narrow panel fallback. */
export function FormBuilderConfirmationSettings({
  config,
  onChange,
}: FormBuilderConfirmationSettingsProps) {
  return (
    <section className="border-b border-[#E5E7EB] pb-6">
      <FormBuilderConfirmationEditor
        config={config}
        onChange={onChange}
        variant="panel"
      />
    </section>
  );
}
