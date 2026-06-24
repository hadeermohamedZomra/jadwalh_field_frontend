import { useCallback, useId, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import {
  DeleteConfirmationModal,
  DropdownMenu,
  FieldErrorMessage,
  FormLabel,
  Modal,
  SyncfusionButton,
  SyncfusionInput,
  SyncfusionSelect,
} from "@jadwalh-field/ui";
import { FiBriefcase, FiMoreHorizontal, FiUser } from "react-icons/fi";
import { HiOutlineLockClosed } from "react-icons/hi2";
import { BsPlus } from "react-icons/bs";
import {
  type WorkApiPaymentTerm,
  type PaymentTermFormFieldErrors,
  hasPaymentTermFieldErrors,
  isLockedPaymentTerm,
  isValidPaymentTermName,
  paymentTermFieldErrorsFromBackend,
} from "./paymentTermModel";
import {
  useCreatePaymentTerm,
  useDeletePaymentTerm,
  useUpdatePaymentTerm,
} from "@/services/work-settings-service";
import { getBackendErrorMessage } from "@/utils/form-errors";

export type { WorkApiPaymentTerm } from "./paymentTermModel";

export interface PaymentTermsSectionProps {
  isRTL: boolean;
  terms: WorkApiPaymentTerm[];
  onTermsChange: (rows: WorkApiPaymentTerm[]) => void;
  defaultResidentialId: number;
  onDefaultResidentialIdChange: (id: number) => void;
  defaultCommercialId: number;
  onDefaultCommercialIdChange: (id: number) => void;
}

export function PaymentTermsSection({
  isRTL,
  terms,
  onTermsChange,
  defaultResidentialId,
  onDefaultResidentialIdChange,
  defaultCommercialId,
  onDefaultCommercialIdChange,
}: PaymentTermsSectionProps) {
  const { formatMessage } = useIntl();

  const createPaymentTermMutation = useCreatePaymentTerm();
  const updatePaymentTermMutation = useUpdatePaymentTerm();
  const deletePaymentTermMutation = useDeletePaymentTerm();

  const saveTermPending =
    createPaymentTermMutation.isPending || updatePaymentTermMutation.isPending;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formName, setFormName] = useState("");
  const [formDays, setFormDays] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [daysTouched, setDaysTouched] = useState(false);
  const [serverFieldErrors, setServerFieldErrors] =
    useState<PaymentTermFormFieldErrors>({});

  const [deleteTarget, setDeleteTarget] = useState<WorkApiPaymentTerm | null>(
    null,
  );

  const modalDaysInputId = useId();

  const selectDataSource = useMemo(
    () =>
      terms.map((t) => ({
        text: t.name,
        value: String(t.id),
      })),
    [terms],
  );

  const trimmedName = formName.trim();
  const nameError =
    nameTouched && !trimmedName
      ? formatMessage({
          id: "settings.workSettings.paymentTerms.nameRequired",
        })
      : nameTouched && trimmedName.length > 100
        ? formatMessage({
            id: "settings.workSettings.paymentTerms.nameMaxLength",
          })
        : nameTouched && trimmedName.length > 0 && !isValidPaymentTermName(trimmedName)
          ? formatMessage({
              id: "settings.workSettings.paymentTerms.nameLettersOnly",
            })
          : null;

  const parsedDays = Number.parseInt(formDays, 10);
  const daysError = !daysTouched
    ? null
    : formDays.trim() === ""
      ? formatMessage({
          id: "settings.workSettings.paymentTerms.daysRequired",
        })
      : Number.isNaN(parsedDays)
        ? formatMessage({
            id: "settings.workSettings.paymentTerms.daysInvalid",
          })
        : parsedDays < 1
          ? formatMessage({
              id: "settings.workSettings.paymentTerms.daysMin1",
            })
          : parsedDays > 365
            ? formatMessage({
                id: "settings.workSettings.paymentTerms.daysMax365",
              })
            : null;

  const resolvedNameError = serverFieldErrors.name ?? nameError;
  const resolvedDaysError = serverFieldErrors.days ?? daysError;

  const resetForm = () => {
    setFormName("");
    setFormDays("");
    setNameTouched(false);
    setDaysTouched(false);
    setServerFieldErrors({});
    setEditingId(null);
  };

  const openAdd = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEdit = (row: WorkApiPaymentTerm) => {
    if (isLockedPaymentTerm(row)) return;
    setEditingId(row.id);
    setFormName(row.name);
    setFormDays(
      row.number_of_days == null ? "" : String(row.number_of_days),
    );
    setNameTouched(false);
    setDaysTouched(false);
    setServerFieldErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    resetForm();
  };

  const handleSaveTerm = async () => {
    setNameTouched(true);
    setDaysTouched(true);

    const trimmedName = formName.trim();
    const daysTrim = formDays.trim();
    const parsed = Number.parseInt(formDays, 10);
    const nameOk = isValidPaymentTermName(trimmedName);
    const daysOk =
      daysTrim !== "" &&
      !Number.isNaN(parsed) &&
      parsed >= 1 &&
      parsed <= 365;
    if (!nameOk || !daysOk) return;

    const days = parsed;
    try {
      if (editingId != null) {
        const updated = await updatePaymentTermMutation.mutateAsync({
          id: editingId,
          name: trimmedName,
          number_of_days: days,
        });
        onTermsChange(
          terms.map((t) =>
            t.id === editingId
              ? (updated ?? {
                  ...t,
                  name: trimmedName,
                  number_of_days: days,
                  is_system: t.is_system,
                })
              : t,
          ),
        );
      } else {
        const created = await createPaymentTermMutation.mutateAsync({
          name: trimmedName,
          number_of_days: days,
        });
        onTermsChange([...terms, created as unknown as WorkApiPaymentTerm]);
      }
      closeModal();
    } catch (error) {
      const fieldErrors = paymentTermFieldErrorsFromBackend(error);
      setServerFieldErrors(fieldErrors);
      if (!hasPaymentTermFieldErrors(fieldErrors)) {
        const msg = getBackendErrorMessage(error);
        toast.error(
          msg ||
            formatMessage({
              id: "settings.workSettings.paymentTerms.saveFailed",
            }),
        );
      }
    }
  };

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    try {
      await deletePaymentTermMutation.mutateAsync(id);
      const next = terms.filter((t) => t.id !== id);
      onTermsChange(next);
      if (defaultResidentialId === id) {
        onDefaultResidentialIdChange(next[0]?.id ?? 0);
      }
      if (defaultCommercialId === id) {
        onDefaultCommercialIdChange(next[0]?.id ?? 0);
      }
      setDeleteTarget(null);
    } catch {
      /* mutation hook toasts */
    }
  }, [
    defaultCommercialId,
    defaultResidentialId,
    deletePaymentTermMutation,
    deleteTarget,
    onDefaultCommercialIdChange,
    onDefaultResidentialIdChange,
    onTermsChange,
    terms,
  ]);

  const formatDaysCell = (row: WorkApiPaymentTerm) =>
    formatMessage(
      { id: "settings.workSettings.paymentTerms.daysCount" },
      { count: row.number_of_days },
    );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-4">
        <div className="min-w-0 flex flex-col gap-2">
          <h3 className="text-sm font-medium text-[#111827]">
            {formatMessage({ id: "settings.workSettings.paymentTerms.title" })}
          </h3>
          <p className="max-w-xl text-xs leading-relaxed text-[#374151]">
            {formatMessage({
              id: "settings.workSettings.paymentTerms.description",
            })}
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-3 sm:flex-row sm:gap-3 lg:w-auto lg:min-w-[280px]">
          <div className="min-w-0 flex-1">
            <SyncfusionSelect
              dataSource={selectDataSource}
              fields={{ text: "text", value: "value" }}
              value={String(defaultResidentialId)}
              change={(e: { value?: string }) => {
                const n = Number(e.value);
                onDefaultResidentialIdChange(
                  Number.isFinite(n) ? n : defaultResidentialId,
                );
              }}
              floatLabelType="Never"
              label={
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                  <FiUser
                    className="h-3.5 w-3.5 shrink-0 text-[#6B7280]"
                    aria-hidden
                  />
                  {formatMessage({
                    id: "settings.workSettings.paymentTerms.defaultResidential",
                  })}
                </span>
              }
            />
          </div>
          <div className="min-w-0 flex-1">
            <SyncfusionSelect
              dataSource={selectDataSource}
              fields={{ text: "text", value: "value" }}
              value={String(defaultCommercialId)}
              change={(e: { value?: string }) => {
                const n = Number(e.value);
                onDefaultCommercialIdChange(
                  Number.isFinite(n) ? n : defaultCommercialId,
                );
              }}
              floatLabelType="Never"
              label={
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                  <FiBriefcase
                    className="h-3.5 w-3.5 shrink-0 text-[#6B7280]"
                    aria-hidden
                  />
                  {formatMessage({
                    id: "settings.workSettings.paymentTerms.defaultCommercial",
                  })}
                </span>
              }
            />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
        <div className="grid grid-cols-[1fr_minmax(0,88px)_40px] gap-0 bg-[#F9FAFB] sm:grid-cols-[1fr_120px_44px]">
          <div className={`${isRTL ? 'border-l' : 'border-r'}  border-[#E5E7EB] px-3 py-2.5 text-xs font-medium uppercase tracking-wide text-[#6B7280] sm:px-4`}>
            {formatMessage({
              id: "settings.workSettings.paymentTerms.columnTermName",
            })}
          </div>
          <div className={`${isRTL ? 'border-l' : 'border-r'}  border-[#E5E7EB] px-2 py-2.5 text-center text-xs font-medium uppercase tracking-wide text-[#6B7280] sm:px-4`}>
            {formatMessage({
              id: "settings.workSettings.paymentTerms.columnDays",
            })}
          </div>
          <div className="px-1 py-2.5 text-center text-xs font-medium uppercase tracking-wide text-[#6B7280] sm:px-2">
            <span className="sr-only">
              {formatMessage({
                id: "settings.workSettings.paymentTerms.columnActions",
              })}
            </span>
          </div>
        </div>
        {terms.map((row) => (
          <div
            key={row.id}
            className="grid grid-cols-[1fr_minmax(0,88px)_40px] items-center gap-0 border-t border-[#E5E7EB] bg-white sm:grid-cols-[1fr_120px_44px]"
          >
            <div className={`${isRTL ? 'border-l' : 'border-r'} truncate border-[#E5E7EB] px-3 py-2.5 text-sm text-[#374151] sm:px-4`}>
              <span className="block truncate">{row.name}</span>
            </div>
            <div className={`${isRTL ? 'border-l' : 'border-r'}  border-[#E5E7EB] px-2 py-2.5 text-center text-sm text-[#374151] sm:px-4 ${row.number_of_days === null ? 'text-[#9CA3AF]' : ''}`}>
              {row.number_of_days === null ? '_' : formatDaysCell(row)}
            </div>
            <div className="flex items-center justify-center py-1">
              {isLockedPaymentTerm(row) ? (
                <span
                  className="inline-flex h-8 w-8 items-center justify-center text-[#9CA3AF]"
                  title={formatMessage({
                    id: "settings.workSettings.paymentTerms.lockedHint",
                  })}
                >
                  <HiOutlineLockClosed className="h-4 w-4" aria-hidden />
                  <span className="sr-only">
                    {formatMessage({
                      id: "settings.workSettings.paymentTerms.lockedHint",
                    })}
                  </span>
                </span>
              ) : (
                <DropdownMenu
                  width={160}
                  isRTL={isRTL}
                  trigger={
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
                      aria-label={formatMessage({
                        id: "settings.workSettings.paymentTerms.rowActions",
                      })}
                    >
                      <FiMoreHorizontal
                        className="h-4 w-4 text-[#0D2B46]"
                        aria-hidden
                      />
                    </button>
                  }
                >
                  {(close) => (
                    <div className="py-1">
                      <button
                        type="button"
                        className="w-full cursor-pointer px-4 py-2 text-start text-sm text-[#374151] hover:bg-[#F9FAFB]"
                        onClick={() => {
                          openEdit(row);
                          close();
                        }}
                      >
                        {formatMessage({
                          id: "settings.workSettings.paymentTerms.edit",
                        })}
                      </button>
                      <button
                        type="button"
                        className="w-full cursor-pointer px-4 py-2 text-start text-sm text-[#374151] hover:bg-[#F9FAFB]"
                        onClick={() => {
                          setDeleteTarget(row);
                          close();
                        }}
                      >
                        {formatMessage({
                          id: "settings.workSettings.paymentTerms.delete",
                        })}
                      </button>
                    </div>
                  )}
                </DropdownMenu>
              )}
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={openAdd}
        className="flex w-fit items-center gap-1 self-start text-sm font-semibold text-[#4F46E5] cursor-pointer decoration-[#4F46E5] underline-offset-2 hover:text-[#4338CA]"
      >
        <span className="text-base leading-none" aria-hidden>
          <BsPlus className="h-4 w-4 text-[#4F46E5]" />
        </span>
        {formatMessage({ id: "settings.workSettings.paymentTerms.addNew" })}
      </button>

      {modalOpen && (
        <Modal
          isOpen={modalOpen}
          onClose={closeModal}
          title={formatMessage({
            id:
              editingId != null
                ? "settings.workSettings.paymentTerms.modalEditTitle"
                : "settings.workSettings.paymentTerms.modalAddTitle",
          })}
          maxWidth="440px"
          closeButtonLabel={formatMessage({ id: "addClient.modalClose" })}
          footer={
            <div className="flex w-full flex-wrap items-center justify-end gap-2">
              <SyncfusionButton variant="outline" onClick={closeModal}>
                {formatMessage({ id: "settings.cancel" })}
              </SyncfusionButton>
              <SyncfusionButton
                variant="primary"
                disabled={saveTermPending}
                onClick={() => void handleSaveTerm()}
              >
                {formatMessage({ id: "settings.save" })}
              </SyncfusionButton>
            </div>
          }
        >
          <div className="flex flex-col gap-4 pt-1">
            <div className="flex flex-col gap-1">
              <SyncfusionInput
                label={formatMessage({
                  id: "settings.workSettings.paymentTerms.modalFieldName",
                })}
                placeholder={formatMessage({
                  id: "settings.workSettings.paymentTerms.namePlaceholder",
                })}
                value={formName}
                maxLength={100}
                change={(e: { value?: string }) => {
                  setFormName(e.value ?? "");
                  setNameTouched(true);
                  setServerFieldErrors((prev) => ({ ...prev, name: undefined }));
                }}
                error={Boolean(resolvedNameError)}
                floatLabelType="Never"
              />
              {resolvedNameError ? (
                <FieldErrorMessage message={resolvedNameError} className="mt-0.5" />
              ) : null}
            </div>
            <div className="flex flex-col gap-1">
              <FormLabel htmlFor={modalDaysInputId}>
                {formatMessage({
                  id: "settings.workSettings.paymentTerms.modalFieldDays",
                })}
              </FormLabel>
              <div className="flex w-full items-center gap-2">
                <div className="min-w-0 flex-1">
                  <SyncfusionInput
                    id={modalDaysInputId}
                    type="number"
                    htmlAttributes={{ min: "1", max: "365" }}
                    placeholder={formatMessage({
                      id: "settings.workSettings.paymentTerms.daysPlaceholder",
                    })}
                    value={formDays}
                    change={(e: { value?: string }) => {
                      setFormDays(e.value != null ? String(e.value) : "");
                      setDaysTouched(true);
                      setServerFieldErrors((prev) => ({ ...prev, days: undefined }));
                    }}
                    error={Boolean(resolvedDaysError)}
                    floatLabelType="Never"
                  />
                </div>
                <span className="shrink-0 text-sm leading-5 text-[#6B7280]">
                  {formatMessage({
                    id: "settings.workSettings.paymentTerms.daysSuffix",
                  })}
                </span>
              </div>
              {resolvedDaysError ? (
                <FieldErrorMessage message={resolvedDaysError} className="mt-0.5" />
              ) : null}
            </div>
          </div>
        </Modal>
      )}

      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title={formatMessage({
          id: "settings.workSettings.paymentTerms.deleteTitle",
        })}
        message={
          deleteTarget
            ? formatMessage(
                {
                  id: "settings.workSettings.paymentTerms.deleteMessage",
                },
                { name: deleteTarget.name },
              )
            : undefined
        }
        cancelLabel={formatMessage({ id: "settings.cancel" })}
        confirmLabel={formatMessage({
          id: "settings.workSettings.paymentTerms.deleteConfirm",
        })}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        confirmDisabled={deletePaymentTermMutation.isPending}
      />
    </section>
  );
}
