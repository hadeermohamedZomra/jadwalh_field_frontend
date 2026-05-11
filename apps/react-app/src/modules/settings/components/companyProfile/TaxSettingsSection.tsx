import { useIntl } from "react-intl";
import type { Path } from "react-hook-form";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  FieldErrorMessage,
  SyncfusionButton,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";
import type { CompanyFormData, CompanyTaxRate } from "../../types";
import { IoCloseCircle, IoCloseCircleOutline } from "react-icons/io5";

type CompanyProfileFormData = CompanyFormData;

export function normalizeTaxRatesFromApi(raw: unknown): CompanyTaxRate[] {
  if (!Array.isArray(raw)) return [];
  const rows = raw.map((item, index) => {
    if (!item || typeof item !== "object") {
      return {
        name: "",
        rate_percent: "0.0",
        internal_description: "",
        is_default: index === 0,
      };
    }
    const o = item as Record<string, unknown>;
    const rateRaw = o.rate_percent ?? o.rate ?? "0.0";
    return {
      name: String(o.name ?? ""),
      rate_percent: String(rateRaw),
      internal_description: String(
        o.internal_description ?? o.description ?? "",
      ),
      is_default: Boolean(o.is_default),
    };
  });
  if (rows.length === 0) return rows;
  if (!rows.some((r) => r.is_default)) {
    return rows.map((r, i) => ({ ...r, is_default: i === 0 }));
  }
  const firstDefault = rows.findIndex((r) => r.is_default);
  return rows.map((r, i) => ({ ...r, is_default: i === firstDefault }));
}

export function TaxSettingsSection() {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const {
    control,
    clearErrors,
    setValue,
    getValues,
    watch,
    formState: { errors: formErrors },
  } = useFormContext<CompanyProfileFormData>();

  const taxRatesErrors = formErrors.tax_rates as
    | Array<
        Partial<
          Record<
            keyof CompanyTaxRate,
            { message?: string } | undefined
          >
        >
      >
    | undefined;

  const { fields, append, remove } = useFieldArray({
    control,
    name: "tax_rates",
  });

  const containerClass = `${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`;

  const appendRate = () => {
    const isFirst = fields.length === 0;
    append({
      name: "",
      rate_percent: "0.0",
      internal_description: "",
      is_default: isFirst,
    });
  };

  const setDefaultAt = (index: number) => {
    const list = getValues("tax_rates");
    list.forEach((_, i) => {
      setValue(`tax_rates.${i}.is_default`, i === index, { shouldDirty: true });
    });
  };

  const handleRemove = (index: number) => {
    const list = getValues("tax_rates");
    const wasDefault = list[index]?.is_default;
    remove(index);
    if (wasDefault) {
      requestAnimationFrame(() => {
        const rest = getValues("tax_rates");
        if (rest.length > 0) {
          rest.forEach((_, i) => {
            setValue(`tax_rates.${i}.is_default`, i === 0, {
              shouldDirty: true,
            });
          });
        }
      });
    }
  };

  return (
    <div className={containerClass}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <h2 className="text-lg font-medium text-[#111827] py-[12px]">
          {formatMessage({ id: "settings.taxSettings" })}
        </h2>
        <div className="flex flex-wrap items-center gap-3 pb-3 sm:pb-0">
          <button
            type="button"
            className="text-sm font-medium text-[#111827] hover:underline bg-transparent border-0 p-0 cursor-pointer shrink-0"
          >
            {formatMessage({ id: "settings.taxCreateTaxGroup" })}
          </button>
          <SyncfusionButton
            type="button"
            variant="outline"
            onClick={appendRate}
            className="shrink-0"
          >
            {formatMessage({ id: "settings.taxCreateTaxRate" })}
          </SyncfusionButton>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
          <div className="flex-1 min-w-0">
            <Controller
              name="tax_id_name"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  placeholder={formatMessage({
                    id: "settings.taxIdNamePlaceholder",
                  })}
                  label={formatMessage({ id: "settings.taxIdName" })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("tax_id_name")}
                  error={!!formErrors.tax_id_name}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="tax_id_name"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>
          <div className="flex-1 min-w-0">
            <Controller
              name="tax_id"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  label={formatMessage({ id: "settings.taxIdNumber" })}
                  placeholder={formatMessage({
                    id: "settings.taxIdNumberPlaceholder",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("tax_id")}
                  error={!!formErrors.tax_id}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="tax_id"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>
        </div>
        <p className="text-sm text-[#6B7280] -mt-2">
          {formatMessage({ id: "settings.taxIdInvoiceHelper" })}
        </p>

        {fields.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-10 px-4 text-center">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F3F4F6] text-xl font-semibold text-[#9CA3AF]"
              aria-hidden
            >
              %
            </div>
            <p className="text-base font-semibold text-[#111827]">
              {formatMessage({ id: "settings.taxNoRatesTitle" })}
            </p>
            <p className="max-w-md text-sm text-[#6B7280]">
              {formatMessage({ id: "settings.taxNoRatesDescription" })}
            </p>
            <SyncfusionButton
              type="button"
              variant="primary"
              onClick={appendRate}
              className="mt-1"
            >
              {formatMessage({ id: "settings.taxCreateTaxRate" })}
            </SyncfusionButton>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {fields.map((row, index) => (
              <div
                key={row.id}
                className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-3"
              >
                <div className="flex items-start gap-2 lg:shrink-0">
                  <label className="mt-8 flex cursor-pointer items-center gap-2 lg:mt-8">
                    <input
                      type="radio"
                      className="h-4 w-4 shrink-0 accent-[#111827]"
                      checked={!!watch(`tax_rates.${index}.is_default`)}
                      onChange={() => {
                        setDefaultAt(index);
                      }}
                      aria-label={formatMessage({
                        id: "settings.taxDefaultRate",
                      })}
                    />
                  </label>
                </div>
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:gap-3">
                  <div className="sm:col-span-1 lg:col-span-4">
                    <Controller
                      name={`tax_rates.${index}.name`}
                      control={control}
                      render={({ field: f }) => (
                        <SyncfusionInput
                          label={formatMessage({ id: "settings.taxName" })}
                          placeholder={formatMessage({
                            id: "settings.taxNamePlaceholder",
                          })}
                          value={f.value}
                          change={(e: { value?: string }) =>
                            f.onChange((e as { value?: string })?.value ?? "")
                          }
                          focus={() =>
                            clearErrors(
                              `tax_rates.${index}.name` as Path<CompanyProfileFormData>,
                            )
                          }
                          error={!!taxRatesErrors?.[index]?.name}
                        />
                      )}
                    />
                  </div>
                  <div className="sm:col-span-1 lg:col-span-3">
                    <Controller
                      name={`tax_rates.${index}.rate_percent`}
                      control={control}
                      render={({ field: f }) => (
                        <SyncfusionInput
                          label={formatMessage({
                            id: "settings.taxRatePercent",
                          })}
                          type="number"
                          htmlAttributes={{
                            min: "0",
                            max: "100",
                            step: "0.01",
                          }}
                          value={f.value}
                          change={(e: { value?: string }) =>
                            f.onChange((e as { value?: string })?.value ?? "")
                          }
                          focus={() =>
                            clearErrors(
                              `tax_rates.${index}.rate_percent` as Path<CompanyProfileFormData>,
                            )
                          }
                          error={!!taxRatesErrors?.[index]?.rate_percent}
                        />
                      )}
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-5">
                    <Controller
                      name={`tax_rates.${index}.internal_description`}
                      control={control}
                      render={({ field: f }) => (
                        <SyncfusionInput
                          label={formatMessage({
                            id: "settings.taxInternalDescription",
                          })}
                          placeholder={formatMessage({
                            id: "settings.taxInternalDescriptionPlaceholder",
                          })}
                          value={f.value}
                          change={(e: { value?: string }) =>
                            f.onChange((e as { value?: string })?.value ?? "")
                          }
                          focus={() =>
                            clearErrors(
                              `tax_rates.${index}.internal_description` as Path<CompanyProfileFormData>,
                            )
                          }
                          error={!!taxRatesErrors?.[index]?.internal_description}
                        />
                      )}
                    />
                  </div>
                </div>
                <div className="flex justify-end lg:shrink-0 lg:pt-8">
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    className="text-sm font-medium text-[#111827] bg-transparent border-0 p-0 cursor-pointer"
                  >
                    <IoCloseCircleOutline className="w-5 h-5 text-[#111827]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
