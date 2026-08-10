import { useState } from "react";
import { useIntl } from "react-intl";
import {
  DeleteConfirmationModal,
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionInput,
  SyncfusionSelect,
  type SelectOption,
} from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";
import type { AccountApiResponse } from "@/services/types";
import {
  useGetAccounts,
  useCreateAccount,
  useUpdateAccount,
  useDeleteAccount,
} from "@/services/settings-service";

const ACCOUNT_TYPE_MAP: Record<number, "bank" | "cash"> = {
  2: "bank",
  1: "cash",
};

function accountTypeToLabel(
  type: number,
  formatMessage: ReturnType<typeof useIntl>["formatMessage"],
): string {
  const key =
    type === 2
      ? "financeAccounts.accountType.bank"
      : "financeAccounts.accountType.cash";
  return formatMessage({ id: key });
}

function typeToSelectValue(type: number): "bank" | "cash" {
  return ACCOUNT_TYPE_MAP[type] ?? "bank";
}

function selectValueToType(value: string): number {
  return value === "cash" ? 1 : 2;
}


function getAccountTypeOptions(
  formatMessage: ReturnType<typeof useIntl>["formatMessage"],
): SelectOption[] {
  return [
    {
      value: "bank",
      text: formatMessage({ id: "financeAccounts.accountType.bank" }),
    },
    {
      value: "cash",
      text: formatMessage({ id: "financeAccounts.accountType.cash" }),
    },
  ];
}

export default function FinanceAccountsSection() {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");

  const { data: accounts = [], isLoading } = useGetAccounts();
  const createAccount = useCreateAccount();
  const updateAccount = useUpdateAccount();
  const deleteAccount = useDeleteAccount();

  const isMutating =
    createAccount.isPending ||
    updateAccount.isPending ||
    deleteAccount.isPending;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<number | null>(null);
  const [deleteModalAccountId, setDeleteModalAccountId] = useState<
    number | null
  >(null);

  const modalTitle = editingAccountId
    ? formatMessage({ id: "financeAccounts.editAccount" })
    : formatMessage({ id: "financeAccounts.addAccount" });

  function handleOpenAdd() {
    setEditingAccountId(null);
    setModalOpen(true);
  }

  function handleOpenEdit(accountId: number) {
    setEditingAccountId(accountId);
    setModalOpen(true);
  }

  function handleCloseModal() {
    setModalOpen(false);
    setEditingAccountId(null);
  }

  async function handleAdd(data: {
    name_en: string;
    name_ar: string;
    type: number;
  }) {
    await createAccount.mutateAsync(data);
    handleCloseModal();
  }

  async function handleEdit(
    accountId: number,
    data: {
      name_en: string;
      name_ar: string;
      type?: number;
    },
  ) {
    await updateAccount.mutateAsync({ id: accountId, ...data });
    handleCloseModal();
  }

  async function handleDeleteConfirm() {
    if (deleteModalAccountId == null) return;
    await deleteAccount.mutateAsync(deleteModalAccountId);
    setDeleteModalAccountId(null);
  }

  return (
    <>
      <div
        className={`${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}
      >
        <div className="flex items-center justify-between px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
          <h2 className="text-lg font-medium text-[#111827] py-[12px]">
            {formatMessage({ id: "financeAccounts.title" })}
          </h2>
          <div>
            <SyncfusionButton
              isPrimary
              onClick={handleOpenAdd}
              disabled={isMutating}
            >
              {formatMessage({ id: "financeAccounts.addAccount" })}
            </SyncfusionButton>
          </div>
        </div>

        <div className="p-4">
          {isLoading ? (
            <p className="text-[#6B7280] py-6 text-center text-sm">
              {formatMessage({ id: "common.loading" })}
            </p>
          ) : accounts.length === 0 ? (
            <p className="text-[#6B7280] py-6 text-center text-sm">
              {formatMessage({ id: "financeAccounts.noAccounts" })}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB]">
                    <th className="text-[#6B7280] pb-3 pr-4 font-medium">
                      {formatMessage({ id: "financeAccounts.column.titleEn" })}
                    </th>
                    <th className="text-[#6B7280] pb-3 pr-4 font-medium">
                      {formatMessage({ id: "financeAccounts.column.titleAr" })}
                    </th>
                    <th className="text-[#6B7280] pb-3 pr-4 font-medium">
                      {formatMessage({
                        id: "financeAccounts.column.accountType",
                      })}
                    </th>
                    <th className="text-[#6B7280] pb-3 text-right font-medium">
                      {formatMessage({ id: "financeAccounts.column.actions" })}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account: AccountApiResponse) => (
                    <tr
                      key={account.id}
                      className="border-b border-[#E5E7EB] last:border-0"
                    >
                      <td className="py-3 pr-4 font-medium text-[#111827] truncate max-w-[150px]">
                        {account.name_en || "—"}
                      </td>
                      <td className="py-3 pr-4 text-[#111827] truncate max-w-[150px]" dir="rtl">
                        {account.name_ar || "—"}
                      </td>
                      <td className="py-3 pr-4 text-[#111827]">
                        {accountTypeToLabel(account.type, formatMessage)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(account.id)}
                            className="cursor-pointer text-sm font-medium text-[#111827] hover:underline p-1"
                            disabled={isMutating}
                            title={formatMessage({ id: "edit" })}
                          >
                            {formatMessage({ id: "edit" })}
                          </button>
                          {account.is_system_defined ? (
                            <span
                              className="cursor-not-allowed p-1 text-sm font-medium text-[#111827]/50"
                              title={formatMessage({
                                id: "financeAccounts.cannotDelete",
                              })}
                            >
                              {formatMessage({ id: "remove" })}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteModalAccountId(account.id)
                              }
                              className="text-sm font-medium text-[#111827] hover:underline cursor-pointer p-1"
                              disabled={isMutating}
                              title={formatMessage({ id: "remove" })}
                            >
                              {formatMessage({ id: "remove" })}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <FinanceAccountModal
          title={modalTitle}
          accounts={accounts}
          editingAccountId={editingAccountId}
          onAdd={handleAdd}
          onEdit={handleEdit}
          onClose={handleCloseModal}
          formatMessage={formatMessage}
          isSystem={
            editingAccountId != null &&
            accounts.find((a: AccountApiResponse) => a.id === editingAccountId)
              ?.is_system_defined
          }
          isPending={isMutating}
        />
      )}

      {deleteModalAccountId != null && (
        <DeleteConfirmationModal
          isOpen
          title={formatMessage({ id: "financeAccounts.removeAccount" })}
          onConfirm={handleDeleteConfirm}
          onClose={() => setDeleteModalAccountId(null)}
          message={formatMessage({
            id: "financeAccounts.removeAccountConfirm",
          })}
          cancelLabel={formatMessage({ id: "common.cancel" })}
          confirmLabel={formatMessage({ id: "remove" })}
        />
      )}
    </>
  );
}

interface FinanceAccountModalProps {
  title: string;
  accounts: AccountApiResponse[];
  editingAccountId: number | null;
  onAdd: (data: {
    name_en: string;
    name_ar: string;
    type: number;
  }) => Promise<void>;
  onEdit: (
    accountId: number,
    data: {
      name_en: string;
      name_ar: string;
      type?: number;
    },
  ) => Promise<void>;
  onClose: () => void;
  formatMessage: ReturnType<typeof useIntl>["formatMessage"];
  isSystem?: boolean;
  isPending?: boolean;
}

function FinanceAccountModal({
  title,
  accounts,
  editingAccountId,
  onAdd,
  onEdit,
  onClose,
  formatMessage,
  isSystem,
  isPending,
}: FinanceAccountModalProps) {
  const editingAccount =
    editingAccountId != null
      ? accounts.find((a) => a.id === editingAccountId)
      : undefined;

  const [nameEn, setNameEn] = useState(editingAccount?.name_en ?? "");
  const [nameAr, setNameAr] = useState(editingAccount?.name_ar ?? "");
  const [accountType, setAccountType] = useState<"bank" | "cash">(
    editingAccount ? typeToSelectValue(editingAccount.type) : "bank",
  );

  const [errors, setErrors] = useState<{
    name_en?: string;
    name_ar?: string;
  }>({});

  function validate(): boolean {
    const next: typeof errors = {};
    if (!nameEn.trim()) next.name_en = formatMessage({ id: "requiredField" });
    else if (nameEn.length > 255)
      next.name_en = formatMessage({ id: "validation.maxLength255" });
    if (!nameAr.trim()) next.name_ar = formatMessage({ id: "requiredField" });
    else if (nameAr.length > 255)
      next.name_ar = formatMessage({ id: "validation.maxLength255" });
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!validate()) return;

    if (editingAccountId != null) {
      const editFormData = {
        name_en: nameEn.trim(),
        name_ar: nameAr.trim(),
        ...(!isSystem ? { type: selectValueToType(accountType) } : {}),
      };
      await onEdit(editingAccountId, editFormData);
    } else {
      const data = {
        name_en: nameEn.trim(),
        name_ar: nameAr.trim(),
        type: selectValueToType(accountType),
      };
      await onAdd(data);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <SyncfusionInput
            id="finance-account-name-en"
            label={formatMessage({ id: "financeAccounts.accountNameEn" })}
            value={nameEn}
            floatLabelType="Never"
            maxLength={255}
            change={(e: { value?: string }) => {
              setNameEn(e?.value ?? "");
              if (errors.name_en)
                setErrors((prev) => ({ ...prev, name_en: undefined }));
            }}
            error={Boolean(errors.name_en)}
          />
          {errors.name_en && (
            <FieldErrorMessage message={errors.name_en} className="mt-0.5" />
          )}
        </div>

        <div className="flex flex-col gap-1">
          <SyncfusionInput
            id="finance-account-name-ar"
            label={formatMessage({ id: "financeAccounts.accountNameAr" })}
            value={nameAr}
            floatLabelType="Never"
            maxLength={255}
            change={(e: { value?: string }) => {
              setNameAr(e?.value ?? "");
              if (errors.name_ar)
                setErrors((prev) => ({ ...prev, name_ar: undefined }));
            }}
            error={Boolean(errors.name_ar)}
          />
          {errors.name_ar && (
            <FieldErrorMessage message={errors.name_ar} className="mt-0.5" />
          )}
        </div>

          <SyncfusionSelect
            id="finance-account-type"
            label={formatMessage({ id: "financeAccounts.accountType.label" })}
            dataSource={getAccountTypeOptions(formatMessage)}
            fields={{ text: "text", value: "value" }}
            value={accountType}
            floatLabelType="Never"
            enabled={!isSystem}
            repositionPopupOnOpen
            expandPopupToContentWidth={false}
            change={(e: { value?: string }) => {
              setAccountType((e?.value as "bank" | "cash") ?? "bank");
            }}
          />

        <div className="mt-2 flex justify-end gap-2">
          <SyncfusionButton onClick={onClose} disabled={isPending}>
            {formatMessage({ id: "common.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton
            isPrimary
            onClick={() =>
              handleSubmit(new Event("submit") as unknown as React.FormEvent)
            }
            type="button"
            disabled={isPending}
          >
            {formatMessage({ id: "common.save" })}
          </SyncfusionButton>
        </div>
      </form>
    </Modal>
  );
}
