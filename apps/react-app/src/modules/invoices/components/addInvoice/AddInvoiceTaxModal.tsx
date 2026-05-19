import { useState } from "react";
import { useIntl } from "react-intl";
import { useQueryClient } from "@tanstack/react-query";
import {
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { useCreateCompanyTax } from "@/services/settings-service";
import { newTaxClientId } from "@/modules/settings/components/companyProfile/taxFormNormalize";

export interface AddInvoiceTaxModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (taxId: number) => void;
}

export function AddInvoiceTaxModal({
  isOpen,
  onClose,
  onCreated,
}: AddInvoiceTaxModalProps) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const createTax = useCreateCompanyTax();

  const [name, setName] = useState("");
  const [rate, setRate] = useState("");
  const [description, setDescription] = useState("");
  const [isDefault, setIsDefault] = useState(true);
  const [touched, setTouched] = useState(false);

  const trimmedName = name.trim();
  const rateNum = Number.parseFloat(rate.replace(/,/g, ""));
  const rateValid =
    Number.isFinite(rateNum) && rateNum >= 1 && rateNum <= 100;

  const nameError =
    touched && !trimmedName
      ? formatMessage({ id: "invoices.form.validation.taxNameRequired" })
      : touched && trimmedName.length > 100
        ? formatMessage({ id: "invoices.form.validation.taxNameMaxLength" })
        : undefined;

  const rateError =
    touched && !rateValid
      ? formatMessage({ id: "invoices.form.validation.taxRateRequired" })
      : undefined;

  const reset = () => {
    setName("");
    setRate("");
    setDescription("");
    setIsDefault(true);
    setTouched(false);
  };

  const handleClose = () => {
    if (createTax.isPending) return;
    reset();
    onClose();
  };

  const handleSave = async () => {
    setTouched(true);
    if (!trimmedName || trimmedName.length > 100 || !rateValid) return;
    if (description.trim().length > 500) return;

    try {
      const created = await createTax.mutateAsync({
        client_id: newTaxClientId(),
        name: trimmedName,
        rate_percent: String(rateNum),
        internal_description: description.trim(),
        is_default: isDefault,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["settings", "tax-rates"] }),
        queryClient.invalidateQueries({ queryKey: ["settings", "tax-catalog"] }),
      ]);
      const id = created.id;
      if (id != null && Number(id) > 0) {
        onCreated(Number(id));
      }
      onClose();
      reset();
    } catch {
      /* toast handled in mutation */
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={formatMessage({ id: "invoices.form.addTaxTypeTitle" })}
      maxWidth="480px"
      closeButtonLabel={formatMessage({ id: "settings.cancel" })}
    >
      <div className="flex flex-col gap-4 p-1">
        <SyncfusionInput
          id="invoice-new-tax-name"
          label={formatMessage({ id: "invoices.form.taxName" })}
          value={name}
          change={(e: { value?: string }) => setName((e as { value?: string })?.value ?? "")}
          error={!!nameError}
        />
        {nameError ? <FieldErrorMessage message={nameError} /> : null}

        <SyncfusionInput
          id="invoice-new-tax-rate"
          label={formatMessage({ id: "invoices.form.taxRate" })}
          value={rate}
          change={(e: { value?: string }) => setRate((e as { value?: string })?.value ?? "")}
          error={!!rateError}
        />
        {rateError ? <FieldErrorMessage message={rateError} /> : null}

        <div className="flex flex-col gap-1">
          <label
            htmlFor="invoice-new-tax-desc"
            className="text-sm font-medium text-[#374151]"
          >
            {formatMessage({ id: "invoices.form.taxInternalDescription" })}
          </label>
          <textarea
            id="invoice-new-tax-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            rows={3}
            className="w-full resize-y rounded-sm border border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-3 py-2 text-sm"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#374151]">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="size-4 rounded border-[#D1D5DB]"
          />
          {formatMessage({ id: "invoices.form.taxDefaultCheckbox" })}
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <SyncfusionButton variant="outline" onClick={handleClose} disabled={createTax.isPending}>
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton variant="primary" onClick={() => void handleSave()} disabled={createTax.isPending}>
            {formatMessage({ id: "save" })}
          </SyncfusionButton>
        </div>
      </div>
    </Modal>
  );
}
