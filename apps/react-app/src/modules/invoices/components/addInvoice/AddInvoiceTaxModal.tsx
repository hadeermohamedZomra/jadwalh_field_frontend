import { useLayoutEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { useCreateCompanyTax } from "@/services/settings-service";
import {
  formatTaxRatePercentStorage,
  hasInvoiceTaxFieldErrors,
  invoiceTaxFieldErrorsFromBackend,
  isTaxRatePercentInRange,
  isValidTaxRatePercentInput,
  newTaxClientId,
  parseTaxRatePercentInput,
} from "@/modules/settings/components/companyProfile/taxFormNormalize";
import { getBackendErrorMessage } from "@/utils/form-errors";

export interface AddInvoiceTaxModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (taxId: number) => void;
  /** Clears tax field validation on the invoice form after a successful create. */
  onClearTaxError?: () => void;
}

export function AddInvoiceTaxModal({
  isOpen,
  onClose,
  onCreated,
  onClearTaxError,
}: AddInvoiceTaxModalProps) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const createTax = useCreateCompanyTax({ showErrorToast: false });

  const [name, setName] = useState("");
  const [rate, setRate] = useState("");
  const [description, setDescription] = useState("");
  const [isDefault, setIsDefault] = useState(true);
  const [showValidation, setShowValidation] = useState(false);
  const [serverFieldErrors, setServerFieldErrors] = useState<
    ReturnType<typeof invoiceTaxFieldErrorsFromBackend>
  >({});

  const trimmedName = name.trim();
  const rateNum = parseTaxRatePercentInput(rate);

  const nameError = useMemo(() => {
    if (!showValidation) return undefined;
    if (!trimmedName) {
      return formatMessage({ id: "invoices.form.validation.taxNameRequired" });
    }
    if (trimmedName.length > 100) {
      return formatMessage({ id: "invoices.form.validation.taxNameMaxLength" });
    }
    return undefined;
  }, [showValidation, trimmedName, formatMessage]);

  const rateError = useMemo(() => {
    if (!showValidation) return undefined;
    const trimmedRate = rate.trim();
    if (!trimmedRate) {
      return formatMessage({ id: "invoices.form.validation.taxRateRequired" });
    }
    if (!isTaxRatePercentInRange(rateNum)) {
      return formatMessage({ id: "invoices.form.validation.taxRateRange" });
    }
    return undefined;
  }, [showValidation, rate, rateNum, formatMessage]);

  const resolvedNameError = serverFieldErrors.name ?? nameError;
  const resolvedRateError = serverFieldErrors.rate ?? rateError;

  const reset = () => {
    setName("");
    setRate("");
    setDescription("");
    setIsDefault(true);
    setShowValidation(false);
    setServerFieldErrors({});
  };

  useLayoutEffect(() => {
    if (!isOpen) {
      reset();
    }
  }, [isOpen]);

  const handleClose = () => {
    if (createTax.isPending) return;
    onClose();
  };

  const handleSave = async () => {
    setShowValidation(true);
    setServerFieldErrors({});

    const nameOk = trimmedName.length > 0 && trimmedName.length <= 100;
    const rateOk = isValidTaxRatePercentInput(rate);
    if (!nameOk || !rateOk) return;
    if (description.trim().length > 500) return;

    try {
      const created = await createTax.mutateAsync({
        client_id: newTaxClientId(),
        name: trimmedName,
        rate_percent: formatTaxRatePercentStorage(rate),
        internal_description: description.trim(),
        is_default: isDefault,
      });
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ["settings", "tax-rates"] }),
        queryClient.refetchQueries({ queryKey: ["settings", "tax-catalog"] }),
      ]);
      onClearTaxError?.();
      const id = created.id;
      if (id != null && Number(id) > 0) {
        onCreated(Number(id));
      }
      onClose();
    } catch (error) {
      const fieldErrors = invoiceTaxFieldErrorsFromBackend(error);
      setServerFieldErrors(fieldErrors);
      if (!hasInvoiceTaxFieldErrors(fieldErrors)) {
        toast.error(
          getBackendErrorMessage(error) ||
            formatMessage({ id: "settings.taxApiSaveFailed" }),
        );
      }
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
        <div className="flex flex-col gap-1">
          <SyncfusionInput
            id="invoice-new-tax-name"
            label={formatMessage({ id: "invoices.form.taxName" })}
            value={name}
            maxLength={100}
            change={(e: { value?: string }) => {
              setName((e as { value?: string })?.value ?? "");
              setServerFieldErrors((prev) => ({ ...prev, name: undefined }));
            }}
            error={Boolean(resolvedNameError)}
          />
          {resolvedNameError ? (
            <FieldErrorMessage message={resolvedNameError} className="mt-0.5" />
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <SyncfusionInput
            id="invoice-new-tax-rate"
            label={formatMessage({ id: "invoices.form.taxRate" })}
            value={rate}
            type="number"
            htmlAttributes={{ min: "0", max: "100", step: "any" }}
            change={(e: { value?: string }) => {
              setRate(e.value != null ? String(e.value) : "");
              setServerFieldErrors((prev) => ({ ...prev, rate: undefined }));
            }}
            error={Boolean(resolvedRateError)}
          />
          {resolvedRateError ? (
            <FieldErrorMessage message={resolvedRateError} className="mt-0.5" />
          ) : null}
        </div>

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
            onChange={(e) => {
              setDescription(e.target.value);
              setServerFieldErrors((prev) => ({
                ...prev,
                description: undefined,
              }));
            }}
            maxLength={500}
            rows={3}
            className="w-full resize-y rounded-sm border border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-3 py-2 text-sm"
          />
          {serverFieldErrors.description ? (
            <FieldErrorMessage
              message={serverFieldErrors.description}
              className="mt-0.5"
            />
          ) : null}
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
          <SyncfusionButton
            variant="outline"
            onClick={handleClose}
            disabled={createTax.isPending}
          >
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="primary"
            onClick={() => void handleSave()}
            disabled={createTax.isPending}
          >
            {formatMessage({ id: "save" })}
          </SyncfusionButton>
        </div>
      </div>
    </Modal>
  );
}
