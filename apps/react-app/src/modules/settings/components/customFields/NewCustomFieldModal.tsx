import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { Link } from "react-router-dom";
import { useIntl, FormattedMessage } from "react-intl";
import { ErrorMessage } from "@hookform/error-message";
import {
  Modal,
  SyncfusionInput,
  SyncfusionSelect,
  SyncfusionCheckbox,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import type {
  CustomField,
  CustomFieldModuleId,
  CustomFieldType,
} from "./types";
import {
  buildCustomFieldPayload,
  pickDropdownDefaultRowIndex,
  splitCustomFieldForForm,
} from "./customFieldApiMapping";
import { HiOutlineTrash } from "react-icons/hi2";
import { IoMdClose } from "react-icons/io";
import { FieldTypeExample } from "./FieldTypeExampleRows";

const APPLIES_KEY_BY_MODULE: Record<CustomFieldModuleId, string> = {
  client: "allClients",
  address: "allProperties",
  quote: "allQuotes",
  job: "allJobs",
  invoice: "allInvoices",
  team: "allTeam",
};

type FormValues = {
  owner_entity_type: string;
  is_transferable: boolean;
  title: string;
  type: CustomFieldType;
  default_value: string;
  length: string;
  width: string;
  unit: string;
  booleanDefault: "yes" | "no";
  option: string;
};

const DEFAULT_FORM: FormValues = {
  owner_entity_type: "",
  is_transferable: false,
  title: "",
  type: "text",
  default_value: "",
  length: "0",
  width: "0",
  unit: "",
  booleanDefault: "yes",
  option: "",
};

export interface NewCustomFieldModalProps {
  isOpen: boolean;
  onClose: () => void;
  moduleId: CustomFieldModuleId;
  /** When set, modal is in edit mode and `getCustomField` data is loaded into the form. */
  editingFieldId?: string | null;
  isEditDataLoading?: boolean;
  isEditDataError?: boolean;
  onCreate: (field: CustomField) => void;
  onUpdate: (fieldId: string, field: CustomField) => void;
  customField?: CustomField;
}

export function NewCustomFieldModal({
  isOpen,
  onClose,
  moduleId,
  editingFieldId = null,
  isEditDataLoading = false,
  isEditDataError = false,
  onCreate,
  onUpdate,
  customField,
}: NewCustomFieldModalProps) {
  const { formatMessage } = useIntl();
  const nameId = useId();
  const [dropdownOptions, setDropdownOptions] = useState<string[]>(["", ""]);
  const [dropdownOptionsError, setDropdownOptionsError] = useState<
    string | null
  >(null);

  const {
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    getValues,
    clearErrors,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: DEFAULT_FORM,
    mode: "onChange",
    shouldFocusError: true,
  });

  const resetTypeSpecificFieldValues = useCallback(() => {
    setValue("default_value", DEFAULT_FORM.default_value);
    setValue("length", DEFAULT_FORM.length);
    setValue("width", DEFAULT_FORM.width);
    setValue("unit", DEFAULT_FORM.unit);
    setValue("booleanDefault", DEFAULT_FORM.booleanDefault);
    setValue("option", DEFAULT_FORM.option);
    setDropdownOptions(["", ""]);
  }, [setValue]);

  const type = watch("type");
  const optionForDefault = watch("option");

  const defaultSelectDataSource = useMemo(() => {
    return dropdownOptions
      .map((raw) => raw.trim())
      .filter((s) => s.length > 0)
      .map((s) => ({ value: s, text: s }));
  }, [dropdownOptions]);

  const defaultValueRowIndex = useMemo(
    () =>
      pickDropdownDefaultRowIndex(
        dropdownOptions,
        (optionForDefault as string) ?? "",
      ),
    [dropdownOptions, optionForDefault],
  );

  const allDropdownOptionsFilled = useMemo(
    () => dropdownOptions.every((o) => String(o).trim() !== ""),
    [dropdownOptions],
  );

  useEffect(() => {
    clearErrors(["unit"]);
  }, [type, clearErrors]);

  useEffect(() => {
    if (allDropdownOptionsFilled) {
      setDropdownOptionsError(null);
    }
  }, [allDropdownOptionsFilled]);

  useEffect(() => {
    if (type !== "dropdown" || !isOpen) {
      return;
    }
    if (defaultSelectDataSource.length === 0) {
      return;
    }
    const cur = (getValues("option") ?? "").trim();
    if (cur) {
      return;
    }
    setValue("option", defaultSelectDataSource[0].value, {
      shouldValidate: true,
    });
  }, [type, isOpen, defaultSelectDataSource, getValues, setValue]);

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

  const typeDataSource = useMemo(
    () =>
      (["text", "numeric", "boolean", "area", "dropdown"] as const).map(
        (t) => ({
          value: t,
          text: formatMessage({ id: `settings.customFields.fieldType.${t}` }),
        }),
      ),
    [formatMessage],
  );

  const booleanDefaultDataSource = useMemo(
    () => [
      {
        value: "yes" as const,
        text: formatMessage({ id: "settings.customFields.yes" }),
      },
      {
        value: "no" as const,
        text: formatMessage({ id: "settings.customFields.no" }),
      },
    ],
    [formatMessage],
  );

  const requiredMsg = useMemo(
    () => formatMessage({ id: "auth.required" }),
    [formatMessage],
  );

  const unitRequiredMsg = useMemo(
    () => formatMessage({ id: "settings.customFields.unitRequired" }),
    [formatMessage],
  );

  const onDropdownOptionRowChange = useCallback(
    (rowIndex: number) => (e: { value?: string | null }) => {
      const v = (e as { value?: string | null })?.value ?? "";
      const dIdx = pickDropdownDefaultRowIndex(
        dropdownOptions,
        getValues("option") ?? "",
      );
      setDropdownOptions((rows) => {
        const n = [...rows];
        n[rowIndex] = v;
        return n;
      });
      if (rowIndex === dIdx) {
        queueMicrotask(() => {
          setValue("option", v.trim());
        });
      }
    },
    [dropdownOptions, getValues, setValue],
  );

  const removeDropdownOptionAt = useCallback(
    (i: number) => {
      const dIdx = pickDropdownDefaultRowIndex(
        dropdownOptions,
        getValues("option") ?? "",
      );
      if (i === dIdx) return;
      if (dropdownOptions.length <= 2) return;
      setDropdownOptions((rows) => rows.filter((_, j) => j !== i));
    },
    [dropdownOptions, getValues],
  );

  useEffect(() => {
    if (!isOpen) {
      reset(DEFAULT_FORM);
      setDropdownOptions(["", ""]);
      setDropdownOptionsError(null);
      return;
    }
    if (editingFieldId && isEditDataLoading) {
      return;
    }
    if (editingFieldId && isEditDataError) {
      return;
    }
    if (editingFieldId && customField?.id) {
      const { values, dropdownOptions: opts } = splitCustomFieldForForm(
        customField,
        appliesMessageKey,
      );
      reset(values);
      setDropdownOptions(opts);
    } else if (!editingFieldId) {
      reset({ ...DEFAULT_FORM, owner_entity_type: appliesMessageKey });
      setDropdownOptions(["", ""]);
    }
  }, [
    isOpen,
    editingFieldId,
    isEditDataLoading,
    isEditDataError,
    customField,
    appliesMessageKey,
    reset,
  ]);

  const onSubmit = (values: FormValues) => {
    setDropdownOptionsError(null);
    if (values.type === "dropdown") {
      if (!dropdownOptions.every((o) => String(o).trim() !== "")) {
        setDropdownOptionsError(
          formatMessage({
            id: "settings.customFields.dropdownOptionsIncomplete",
          }),
        );
        return;
      }
    }
    const field = buildCustomFieldPayload(
      {
        title: values.title,
        is_transferable: values.is_transferable,
        type: values.type,
        default_value: values.default_value,
        length: values.length,
        width: values.width,
        unit: values.unit,
        booleanDefault: values.booleanDefault,
        option: String(getValues("option") ?? values.option ?? "").trim(),
      },
      moduleId,
      dropdownOptions,
    );
    if (customField?.id) {
      onUpdate(customField.id, field);
    } else {
      onCreate(field);
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={customField ? formatMessage({ id: "settings.customFields.updateModalTitle" }) : formatMessage({ id: "settings.customFields.modalTitle" })}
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
            disabled: isEditDataLoading || isEditDataError,
          },
          click: () => {
            if (isEditDataLoading || isEditDataError) return;
            void handleSubmit(onSubmit)();
          },
        },
      ]}
    >
      {isEditDataLoading ? (
        <CustomFieldModalFormSkeleton
          label={formatMessage({ id: "loading" })}
        />
      ) : isEditDataError ? (
        <div className="flex min-h-[220px] w-full flex-1 items-center justify-center px-4 py-8">
          <p className="text-center text-sm text-red-600" role="alert">
            {formatMessage({ id: "settings.customFields.loadFailed" })}
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden"
        >
          <div className="custom-scrollbar min-h-0 w-full min-w-0 flex-1 self-stretch overflow-y-auto overflow-x-hidden p-0">
            <div className="box-border flex w-full min-w-0 flex-col gap-4">
              <Controller
                name="owner_entity_type"
                control={control}
                render={({ field: f }) => (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-[#6B7280]">
                      {formatMessage({
                        id: "settings.customFields.appliesToLabel",
                      })}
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
                name="is_transferable"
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
                name="title"
                control={control}
                rules={{
                  validate: (v) =>
                    String(v ?? "").trim() !== "" ? true : requiredMsg,
                }}
                render={({ field: f }) => (
                  <div className="flex flex-col gap-1">
                    <FormInputLabel
                      id={nameId}
                      text={formatMessage({
                        id: "settings.customFields.fieldName",
                      })}
                    />
                    <SyncfusionInput
                      id={nameId}
                      value={f.value}
                      error={!!errors.title}
                      change={(e: { value?: string }) =>
                        f.onChange((e as { value?: string })?.value ?? "")
                      }
                      className="w-full"
                    />
                    <ErrorMessage
                      errors={errors}
                      name="title"
                      render={({ message }) => (
                        <FieldErrorMessage
                          message={message}
                          className="mt-0.5"
                          role="alert"
                        />
                      )}
                    />
                  </div>
                )}
              />

              <Controller
                name="type"
                control={control}
                render={({ field: f }) => (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-[#6B7280]">
                      {formatMessage({
                        id: "settings.customFields.fieldTypeLabel",
                      })}
                    </span>
                    <SyncfusionSelect
                      dataSource={typeDataSource}
                      fields={{ text: "text", value: "value" }}
                      value={f.value}
                      // enabled={!!customField}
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

              {type === "text" && (
                <>
                  <FieldTypeExample
                    fieldType="text"
                    formatMessage={formatMessage}
                  />
                  <Controller
                    name="default_value"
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
                          change={(e: { value?: string }) =>
                            f.onChange((e as { value?: string })?.value ?? "")
                          }
                          className="w-full"
                        />
                      </div>
                    )}
                  />
                </>
              )}

              {type === "number" && (
                <>
                  <FieldTypeExample
                    fieldType="number"
                    formatMessage={formatMessage}
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Controller
                      name="default_value"
                      control={control}
                      render={({ field: f }) => (
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <FormInputLabel
                            text={formatMessage({
                              id: "settings.customFields.defaultValue",
                            })}
                          />
                          <SyncfusionInput
                            type="number"
                            value={f.value}
                            change={(e: { value?: string | number | null }) => {
                              const raw = e?.value;
                              f.onChange(
                                raw == null || raw === "" ? "" : String(raw),
                              );
                            }}
                            htmlAttributes={{
                              step: "any",
                            }}
                            className="w-full"
                          />
                        </div>
                      )}
                    />
                    <Controller
                      name="unit"
                      control={control}
                      rules={{
                        validate: (v) => {
                          if (getValues("type") !== "number") {
                            return true;
                          }
                          return String(v ?? "").trim() !== ""
                            ? true
                            : unitRequiredMsg;
                        },
                      }}
                      render={({ field: f }) => (
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <FormInputLabel
                            text={formatMessage({
                              id: "settings.customFields.unit",
                            })}
                          />
                          <SyncfusionInput
                            value={f.value}
                            error={!!errors.unit}
                            change={(e: { value?: string | number | null }) => {
                              const raw = e?.value;
                              f.onChange(raw == null ? "" : String(raw));
                            }}
                            className="w-full"
                          />
                          <ErrorMessage
                            errors={errors}
                            name="unit"
                            render={({ message }) => (
                              <FieldErrorMessage
                                message={message}
                                className="mt-0.5"
                                role="alert"
                              />
                            )}
                          />
                        </div>
                      )}
                    />
                  </div>
                </>
              )}

              {type === "area" && (
                <>
                  <FieldTypeExample
                    fieldType="area"
                    formatMessage={formatMessage}
                  />
                  <p className="text-xs font-medium text-[#374151]">
                    {formatMessage({
                      id: "settings.customFields.defaultValues",
                    })}
                  </p>
                  <div className="flex flex-wrap items-start gap-2">
                    <Controller
                      name="length"
                      control={control}
                      render={({ field: f }) => (
                        <div className="flex min-w-0 max-w-[180px] flex-1 flex-col gap-0.5">
                          <FormInputLabel
                            text={formatMessage({
                              id: "settings.customFields.length",
                            })}
                          />
                          <SyncfusionInput
                            value={f.value}
                            change={(e: { value?: string }) =>
                              f.onChange((e as { value?: string })?.value ?? "")
                            }
                            className="w-full"
                          />
                        </div>
                      )}
                    />
                    <IoMdClose
                      className="h-2.5 w-2.5 text-xs text-[#374151] mt-[30px]"
                      aria-hidden
                    />
                    <Controller
                      name="width"
                      control={control}
                      render={({ field: f }) => (
                        <div className="flex min-w-0 max-w-[180px] flex-1 flex-col gap-0.5">
                          <FormInputLabel
                            text={formatMessage({
                              id: "settings.customFields.width",
                            })}
                          />
                          <SyncfusionInput
                            value={f.value}
                            change={(e: { value?: string }) =>
                              f.onChange((e as { value?: string })?.value ?? "")
                            }
                            className="w-full"
                          />
                        </div>
                      )}
                    />
                    <Controller
                      name="unit"
                      control={control}
                      rules={{
                        validate: (v) => {
                          if (getValues("type") !== "area") {
                            return true;
                          }
                          return String(v ?? "").trim() !== ""
                            ? true
                            : unitRequiredMsg;
                        },
                      }}
                      render={({ field: f }) => (
                        <div className="flex min-w-0 max-w-[120px] flex-1 flex-col gap-0.5">
                          <FormInputLabel
                            text={formatMessage({
                              id: "settings.customFields.unit",
                            })}
                          />
                          <SyncfusionInput
                            value={f.value}
                            error={!!errors.unit}
                            change={(e: { value?: string }) =>
                              f.onChange((e as { value?: string })?.value ?? "")
                            }
                            className="w-full"
                          />
                          <ErrorMessage
                            errors={errors}
                            name="unit"
                            render={({ message }) => (
                              <FieldErrorMessage
                                message={message}
                                className="mt-0.5"
                                role="alert"
                              />
                            )}
                          />
                        </div>
                      )}
                    />
                  </div>
                </>
              )}

              {type === "dropdown" && (
                <>
                  <FieldTypeExample
                    fieldType="dropdown"
                    formatMessage={formatMessage}
                  />
                  <p className="text-xs font-medium text-[#374151]">
                    {formatMessage({
                      id: "settings.customFields.dropdownOptions",
                    })}
                  </p>
                  <div className="flex flex-col gap-3 pr-0.5">
                    {dropdownOptions.map((opt, i) => {
                      const isDefaultRow = i === defaultValueRowIndex;
                      const canDeleteRow =
                        dropdownOptions.length > 2 && !isDefaultRow;
                      return (
                        <div key={i} className="flex min-w-0 items-end gap-2">
                          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                            <FormInputLabel
                              text={formatMessage({
                                id: "settings.customFields.optionFieldLabel",
                              })}
                            />
                            <SyncfusionInput
                              value={opt}
                              change={onDropdownOptionRowChange(i)}
                              className="w-full"
                              placeholder={
                                i === 0
                                  ? formatMessage({
                                      id: "settings.customFields.defaultOption",
                                    })
                                  : formatMessage({
                                      id: "settings.customFields.optionN",
                                    })
                              }
                            />
                          </div>
                          <button
                            type="button"
                            disabled={!canDeleteRow}
                            onClick={() => removeDropdownOptionAt(i)}
                            className="flex h-[38px] w-9 shrink-0 items-center justify-center self-end rounded-md border border-[#E5E7EB] bg-white text-[#6B7280] hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#E5E7EB] disabled:hover:bg-white disabled:hover:text-[#6B7280]"
                            aria-label={formatMessage({
                              id: "settings.customFields.removeOption",
                            })}
                            title={formatMessage({
                              id: "settings.customFields.removeOption",
                            })}
                          >
                            <HiOutlineTrash className="h-4 w-4" aria-hidden />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {dropdownOptionsError ? (
                    <div role="alert" className="px-0.5">
                      <FieldErrorMessage
                        message={dropdownOptionsError}
                        className="mt-0.5"
                      />
                    </div>
                  ) : null}
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={!allDropdownOptionsFilled}
                      onClick={() => {
                        if (!allDropdownOptionsFilled) return;
                        setDropdownOptions((rows) => [...rows, ""]);
                      }}
                      className="w-fit rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white"
                    >
                      {formatMessage({ id: "settings.customFields.addOption" })}
                    </button>
                  </div>
                </>
              )}

              {type === "boolean" && (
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
                            f.onChange((e.value ?? "yes") as "yes" | "no")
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
        </form>
      )}
    </Modal>
  );
}

/** Shown while a field is being fetched for edit. Matches form density (label + 38px row). */
function CustomFieldModalFormSkeleton({ label }: { label: string }) {
  return (
    <div
      className="box-border flex min-h-[220px] w-full min-w-0 flex-1 flex-col overflow-hidden px-4 py-4"
      role="status"
      aria-busy={true}
      aria-label={label}
    >
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4">
        {Array.from({ length: 4}, (_, i) => (
          <div key={i} className="flex min-w-0 flex-col gap-1.5">
            <div
              className="h-3 w-28 max-w-full animate-pulse rounded bg-[#E5E7EB]"
              aria-hidden
            />
            <div
              className="h-[38px] w-full max-w-full animate-pulse rounded-lg border border-[#E5E7EB] bg-[#F3F4F6]"
              aria-hidden
            />
          </div>
        ))}
        <div
          className="h-9 w-2/3 max-w-xs shrink-0 animate-pulse rounded-md bg-[#E5E7EB]"
          aria-hidden
        />
      </div>
    </div>
  );
}

function FormInputLabel({ id, text }: { id?: string; text: string }) {
  return (
    <span id={id} className="text-xs text-[#6B7280]">
      {text}
    </span>
  );
}
