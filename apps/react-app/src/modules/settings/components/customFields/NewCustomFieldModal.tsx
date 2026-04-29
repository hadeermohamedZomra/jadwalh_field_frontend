import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { Link } from "react-router-dom";
import { useIntl, FormattedMessage } from "react-intl";
import { toast } from "react-toastify";
import {
  Modal,
  SyncfusionInput,
  SyncfusionSelect,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import type { CustomField, CustomFieldModuleId, CustomFieldType } from "./types";
import { FieldTypeExample } from "./FieldTypeExampleRows";

const APPLIES_KEY_BY_MODULE: Record<CustomFieldModuleId, string> = {
  client: "allClients",
  property: "allProperties",
  quote: "allQuotes",
  job: "allJobs",
  invoice: "allInvoices",
  team: "allTeam",
};

type FormValues = {
  appliesTo: string;
  transferable: boolean;
  name: string;
  fieldType: CustomFieldType;
  defaultText: string;
  defaultNumeric: string;
  defaultUnit: string;
  areaLength: string;
  areaWidth: string;
  areaUnit: string;
  booleanDefault: "yes" | "no";
};

const DEFAULT_FORM: FormValues = {
  appliesTo: "",
  transferable: false,
  name: "",
  fieldType: "text",
  defaultText: "",
  defaultNumeric: "0",
  defaultUnit: "",
  areaLength: "0",
  areaWidth: "0",
  areaUnit: "",
  booleanDefault: "yes",
};

export interface NewCustomFieldModalProps {
  isOpen: boolean;
  onClose: () => void;
  moduleId: CustomFieldModuleId;
  onCreate: (field: CustomField) => void;
}

function newFieldId(): string {
  return `cf-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function NewCustomFieldModal({
  isOpen,
  onClose,
  moduleId,
  onCreate,
}: NewCustomFieldModalProps) {
  const { formatMessage } = useIntl();
  const nameId = useId();
  const [dropdownOptions, setDropdownOptions] = useState<string[]>([
    "",
    "",
  ]);

  const { control, handleSubmit, watch, reset, setValue } = useForm<FormValues>(
    { defaultValues: DEFAULT_FORM, mode: "onChange" },
  );

  const resetTypeSpecificFieldValues = useCallback(() => {
    setValue("defaultText", DEFAULT_FORM.defaultText);
    setValue("defaultNumeric", DEFAULT_FORM.defaultNumeric);
    setValue("defaultUnit", DEFAULT_FORM.defaultUnit);
    setValue("areaLength", DEFAULT_FORM.areaLength);
    setValue("areaWidth", DEFAULT_FORM.areaWidth);
    setValue("areaUnit", DEFAULT_FORM.areaUnit);
    setValue("booleanDefault", DEFAULT_FORM.booleanDefault);
    setDropdownOptions(["", ""]);
  }, [setValue]);

  const fieldType = watch("fieldType");

  const allDropdownOptionsFilled = useMemo(
    () => dropdownOptions.every((o) => String(o).trim() !== ""),
    [dropdownOptions],
  );

  const appliesMessageKey = APPLIES_KEY_BY_MODULE[moduleId];

  const appliesDataSource = useMemo(
    () => [
      {
        value: appliesMessageKey,
        text: formatMessage({
          id: `settings.customFields.appliesTo.${appliesMessageKey}`,
        }),
      },
    ],
    [appliesMessageKey, formatMessage],
  );

  const fieldTypeDataSource = useMemo(
    () =>
      (
        [
          "text",
          "numeric",
          "boolean",
          "area",
          "dropdown",
        ] as const
      ).map((t) => ({
        value: t,
        text: formatMessage({ id: `settings.customFields.fieldType.${t}` }),
      })),
    [formatMessage],
  );

  const booleanDefaultDataSource = useMemo(
    () => [
      { value: "yes", text: formatMessage({ id: "settings.customFields.yes" }) },
      { value: "no", text: formatMessage({ id: "settings.customFields.no" }) },
    ],
    [formatMessage],
  );

  useEffect(() => {
    if (!isOpen) {
      reset(DEFAULT_FORM);
      setDropdownOptions(["", ""]);
      return;
    }
    setValue("appliesTo", appliesMessageKey);
    setValue("fieldType", "text");
  }, [isOpen, appliesMessageKey, reset, setValue]);

  const onSubmit = (values: FormValues) => {
    const field: CustomField = {
      id: newFieldId(),
      moduleId,
      name: values.name.trim(),
      appliesTo: values.appliesTo,
      transferable: values.transferable,
      fieldType: values.fieldType,
    };
    if (values.fieldType === "text") {
      field.defaultText = values.defaultText;
    } else if (values.fieldType === "numeric") {
      field.defaultNumeric = values.defaultNumeric;
      field.defaultUnit = values.defaultUnit;
    } else if (values.fieldType === "area") {
      field.areaLength = values.areaLength;
      field.areaWidth = values.areaWidth;
      field.areaUnit = values.areaUnit;
    } else if (values.fieldType === "dropdown") {
      if (!dropdownOptions.every((o) => String(o).trim() !== "")) {
        toast.error(
          formatMessage({ id: "settings.customFields.dropdownOptionsIncomplete" }),
        );
        return;
      }
      field.defaultText = values.defaultText?.trim() ?? "";
      field.dropdownOptions = dropdownOptions.map((s) => s.trim());
    } else if (values.fieldType === "boolean") {
      field.booleanDefault = values.booleanDefault;
    }
    onCreate(field);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: "settings.customFields.modalTitle" })}
      maxWidth="520px"
      className="new-custom-field-modal"
      contentClassName="!p-0 flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      closeButtonLabel={formatMessage({ id: "addClient.modalClose" })}
      buttons={[
        {
          buttonModel: {
            content: formatMessage({ id: "settings.cancel" }),
          },
          click: onClose,
        },
        {
          buttonModel: {
            content: formatMessage({ id: "settings.save" }),
            isPrimary: true,
          },
          click: () => handleSubmit(onSubmit)(),
        },
      ]}
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden"
      >
        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden  [scrollbar-gutter:stable]">
          <div className="flex flex-col gap-4">
            <Controller
              name="appliesTo"
              control={control}
              render={({ field: f }) => (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-[#6B7280]">
                    {formatMessage({ id: "settings.customFields.appliesToLabel" })}
                  </span>
                  <SyncfusionSelect
                    dataSource={appliesDataSource}
                    fields={{ text: "text", value: "value" }}
                    value={f.value}
                    change={(e: { value: string | null }) =>
                      f.onChange(e.value ?? appliesMessageKey)
                    }
                    enabled={false}
                    className="w-full bg-[#F3F4F6]"
                    repositionPopupOnOpen
                    expandPopupToContentWidth={false}
                    zIndex={10002}
                  />
                </div>
              )}
            />

            <Controller
              name="transferable"
              control={control}
              render={({ field: f }) => (
                <SyncfusionCheckbox
                  checked={f.value}
                  change={(c: boolean) => f.onChange(c)}
                  label={formatMessage({
                    id: "settings.customFields.transferable",
                  })}
                />
              )}
            />

            <Controller
              name="name"
              control={control}
              rules={{
                required: formatMessage({ id: "auth.required" }),
                validate: (v) =>
                  String(v).trim() !== "" ||
                  formatMessage({ id: "auth.required" }),
              }}
              render={({ field: f, fieldState }) => (
                <div className="flex flex-col gap-1">
                  <FormInputLabel
                    id={nameId}
                    text={formatMessage({ id: "settings.customFields.fieldName" })}
                  />
                  <SyncfusionInput
                    id={nameId}
                    value={f.value}
                    input={(e: { value?: string }) => f.onChange(e.value ?? "")}
                    className="w-full"
                    // placeholder={formatMessage({
                    //   id: "settings.customFields.fieldNamePlaceholder",
                    // })}
                  />
                  {fieldState.error ? (
                    <p className="text-xs text-red-600" role="alert">
                      {fieldState.error.message}
                    </p>
                  ) : null}
                </div>
              )}
            />

            <Controller
              name="fieldType"
              control={control}
              render={({ field: f }) => (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-[#6B7280]">
                    {formatMessage({ id: "settings.customFields.fieldTypeLabel" })}
                  </span>
                  <SyncfusionSelect
                    dataSource={fieldTypeDataSource}
                    fields={{ text: "text", value: "value" }}
                    value={f.value}
                    change={(e: { value: CustomFieldType | null }) => {
                      const next = (e.value ?? "text") as CustomFieldType;
                      if (next === f.value) return;
                      f.onChange(next);
                      resetTypeSpecificFieldValues();
                    }}
                    className="w-full"
                    repositionPopupOnOpen
                    expandPopupToContentWidth={false}
                    zIndex={10002}
                  />
                </div>
              )}
            />

            {fieldType === "text" && (
              <>
                <FieldTypeExample fieldType="text" formatMessage={formatMessage} />
                <Controller
                  name="defaultText"
                  control={control}
                  render={({ field: f }) => (
                    <div className="flex flex-col gap-0.5">
                      <FormInputLabel
                        text={formatMessage({
                          id: "settings.customFields.defaultValue",
                        })}
                      />
                      <SyncfusionInput
                        value={f.value}
                        input={(e: { value?: string }) => f.onChange(e.value ?? "")}
                        className="w-full"
                      />
                    </div>
                  )}
                />
              </>
            )}

            {fieldType === "numeric" && (
              <>
                <FieldTypeExample fieldType="numeric" formatMessage={formatMessage} />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Controller
                    name="defaultNumeric"
                    control={control}
                    render={({ field: f }) => (
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <FormInputLabel
                          text={formatMessage({
                            id: "settings.customFields.defaultValue",
                          })}
                        />
                        <SyncfusionInput
                          value={f.value}
                          input={(e: { value?: string }) =>
                            f.onChange(e.value ?? "")
                          }
                          className="w-full"
                        />
                      </div>
                    )}
                  />
                  <Controller
                    name="defaultUnit"
                    control={control}
                    render={({ field: f }) => (
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <FormInputLabel
                          text={formatMessage({ id: "settings.customFields.unit" })}
                        />
                        <SyncfusionInput
                          value={f.value}
                          input={(e: { value?: string }) =>
                            f.onChange(e.value ?? "")
                          }
                          className="w-full"
                        />
                      </div>
                    )}
                  />
                </div>
              </>
            )}

            {fieldType === "area" && (
              <>
                <FieldTypeExample fieldType="area" formatMessage={formatMessage} />
                <p className="text-xs font-medium text-[#374151]">
                  {formatMessage({ id: "settings.customFields.defaultValues" })}
                </p>
                <div className="flex flex-wrap items-end gap-2">
                  <Controller
                    name="areaLength"
                    control={control}
                    render={({ field: f }) => (
                      <div className="flex min-w-0 max-w-[120px] flex-1 flex-col gap-0.5">
                        <FormInputLabel
                          text={formatMessage({ id: "settings.customFields.length" })}
                        />
                        <SyncfusionInput
                          value={f.value}
                          input={(e: { value?: string }) =>
                            f.onChange(e.value ?? "")
                          }
                          className="w-full"
                        />
                      </div>
                    )}
                  />
                  <span className="pb-2 text-sm text-[#6B7280]">×</span>
                  <Controller
                    name="areaWidth"
                    control={control}
                    render={({ field: f }) => (
                      <div className="flex min-w-0 max-w-[120px] flex-1 flex-col gap-0.5">
                        <FormInputLabel
                          text={formatMessage({ id: "settings.customFields.width" })}
                        />
                        <SyncfusionInput
                          value={f.value}
                          input={(e: { value?: string }) =>
                            f.onChange(e.value ?? "")
                          }
                          className="w-full"
                        />
                      </div>
                    )}
                  />
                  <Controller
                    name="areaUnit"
                    control={control}
                    render={({ field: f }) => (
                      <div className="flex min-w-0 max-w-[100px] flex-1 flex-col gap-0.5">
                        <FormInputLabel
                          text={formatMessage({ id: "settings.customFields.unit" })}
                        />
                        <SyncfusionInput
                          value={f.value}
                          input={(e: { value?: string }) =>
                            f.onChange(e.value ?? "")
                          }
                          className="w-full"
                        />
                      </div>
                    )}
                  />
                </div>
              </>
            )}

            {fieldType === "dropdown" && (
              <>
                <FieldTypeExample
                  fieldType="dropdown"
                  formatMessage={formatMessage}
                />
                <Controller
                  name="defaultText"
                  control={control}
                  render={({ field: f }) => (
                    <div className="flex flex-col gap-0.5">
                      <FormInputLabel
                        text={formatMessage({
                          id: "settings.customFields.defaultValue",
                        })}
                      />
                      <SyncfusionInput
                        value={f.value}
                        input={(e: { value?: string }) => f.onChange(e.value ?? "")}
                        className="w-full"
                      />
                    </div>
                  )}
                />
                <div className="flex flex-col gap-3 pr-0.5">
                  {dropdownOptions.map((opt, i) => (
                    <div key={i} className="flex flex-col gap-0.5">
                      <FormInputLabel
                        text={formatMessage({
                          id: "settings.customFields.optionFieldLabel",
                        })}
                      />
                      <SyncfusionInput
                        value={opt}
                        input={(e: { value?: string }) => {
                          setDropdownOptions((rows) => {
                            const n = [...rows];
                            n[i] = e.value ?? "";
                            return n;
                          });
                        }}
                        className="w-full"
                        placeholder={
                          i === 0
                            ? formatMessage({
                                id: "settings.customFields.defaultOption",
                              })
                            : formatMessage({ id: "settings.customFields.optionN" })
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={!allDropdownOptionsFilled}
                    onClick={() => {
                      if (!allDropdownOptionsFilled) return;
                      setDropdownOptions((rows) => [...rows, ""]);
                    }}
                    className="rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white"
                  >
                    {formatMessage({ id: "settings.customFields.addOption" })}
                  </button>
                  {!allDropdownOptionsFilled ? (
                    <p className="text-xs text-[#6B7280]">
                      {formatMessage({
                        id: "settings.customFields.fillAllOptionsBeforeAdd",
                      })}
                    </p>
                  ) : null}
                </div>
              </>
            )}

            {fieldType === "boolean" && (
              <>
                <FieldTypeExample
                  fieldType="boolean"
                  formatMessage={formatMessage}
                />
                <Controller
                  name="booleanDefault"
                  control={control}
                  render={({ field: f }) => (
                    <div className="flex flex-col gap-0.5">
                      <FormInputLabel
                        text={formatMessage({
                          id: "settings.customFields.defaultValue",
                        })}
                      />
                      <SyncfusionSelect
                        dataSource={booleanDefaultDataSource}
                        fields={{ text: "text", value: "value" }}
                        value={f.value}
                        change={(e: { value: "yes" | "no" | null }) =>
                          f.onChange(e.value ?? "yes")
                        }
                        className="w-full"
                        repositionPopupOnOpen
                        expandPopupToContentWidth={false}
                        zIndex={10002}
                      />
                    </div>
                  )}
                />
              </>
            )}

            <p className="text-xs leading-relaxed text-[#6B7280]">
              <FormattedMessage
                id="settings.customFields.footerNote"
                values={{
                  link: (chunks) => (
                    <Link
                      to="/settings/custom-fields"
                      className="font-medium text-blue-600 underline hover:text-blue-700"
                      onClick={onClose}
                    >
                      {chunks}
                    </Link>
                  ),
                }}
              />
            </p>
          </div>
        </div>

        {/* <div className="mt-0 flex flex-shrink-0 items-center justify-end gap-2 border-t border-[#E5E7EB] bg-white px-4 py-3">
          <SyncfusionButton
            type="button"
            variant="secondary"
            onClick={onClose}
            className="min-w-[88px] !border-[#D1D5DB] !bg-white !text-[#111827] hover:!bg-[#F9FAFB]"
          >
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton
            type="submit"
            variant="primary"
            className="min-w-[100px] !border !border-[#111827] !bg-[#111827] !text-white hover:!bg-black hover:!border-black"
          >
            {formatMessage({ id: "settings.save" })}
          </SyncfusionButton>
        </div> */}
      </form>
    </Modal>
  );
}

function FormInputLabel({ id, text }: { id?: string; text: string }) {
  return (
    <span id={id} className="text-xs text-[#6B7280]">
      {text}
    </span>
  );
}
