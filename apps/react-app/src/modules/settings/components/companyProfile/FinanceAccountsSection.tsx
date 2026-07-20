import { useState } from "react";
import { useIntl } from "react-intl";
import { useFormContext } from "react-hook-form";
import {
  DeleteConfirmationModal,
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionInput,
  SyncfusionSelect,
  type SelectOption,
} from "@jadwalh-field/ui";
import { HiOutlinePencilSquare, HiOutlineTrash } from "react-icons/hi2";
import { useMediaQuery } from "usehooks-ts";
import type { CompanyFormData, FinanceAccount } from "../../types";
import { newTaxClientId } from "./taxFormNormalize";

type CompanyProfileFormData = CompanyFormData;

const EMPTY_ACCOUNTS: FinanceAccount[] = [];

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

function defaultSystemAccounts(): FinanceAccount[] {
  return [
    {
      client_id: "sys-bank",
      title_en: "Bank Account",
      title_ar: "حساب بنكي",
      account_type: "bank",
      is_system: true,
    },
    {
      client_id: "sys-cash",
      title_en: "Cash Account",
      title_ar: "حساب نقدي",
      account_type: "cash",
      is_system: true,
    },
  ];
}

export default function FinanceAccountsSection() {
  const { formatMessage } = useIntl();
  const { getValues, setValue } = useFormContext<CompanyProfileFormData>();
  const isMobile = useMediaQuery("(max-width: 1000px)");

  const accounts = getValues("finance_accounts") ?? EMPTY_ACCOUNTS;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [deleteModalAccountId, setDeleteModalAccountId] = useState<
    string | null
  >(null);

  const modalTitle = editingAccountId
    ? formatMessage({ id: "financeAccounts.editAccount" })
    : formatMessage({ id: "financeAccounts.addAccount" });

  function handleOpenAdd() {
    setEditingAccountId(null);
    setModalOpen(true);
  }

  function handleOpenEdit(clientId: string) {
    setEditingAccountId(clientId);
    setModalOpen(true);
  }

  function handleCloseModal() {
    setModalOpen(false);
    setEditingAccountId(null);
  }

  function handleAdd(data: {
    title_en: string;
    title_ar: string;
    account_type: "bank" | "cash";
  }) {
    const newAccount: FinanceAccount = {
      client_id: newTaxClientId(),
      title_en: data.title_en,
      title_ar: data.title_ar,
      account_type: data.account_type,
      is_system: false,
    };
    setValue("finance_accounts", [...accounts, newAccount], {
      shouldDirty: true,
    });
    handleCloseModal();
  }

  function handleEdit(
    clientId: string,
    data: {
      title_en: string;
      title_ar: string;
      account_type: "bank" | "cash";
    },
  ) {
    const updated = accounts.map((a) =>
      a.client_id === clientId
        ? {
            ...a,
            title_en: data.title_en,
            title_ar: data.title_ar,
            account_type: data.account_type,
          }
        : a,
    );
    setValue("finance_accounts", updated, { shouldDirty: true });
    handleCloseModal();
  }

  function handleDeleteConfirm() {
    if (!deleteModalAccountId) return;
    const updated = accounts.filter(
      (a) => a.client_id !== deleteModalAccountId,
    );
    setValue("finance_accounts", updated, { shouldDirty: true });
    setDeleteModalAccountId(null);
  }

  function getAccountTypeLabel(type: "bank" | "cash") {
    const option = getAccountTypeOptions(formatMessage).find(
      (o) => o.value === type,
    );
    return option?.text ?? type;
  }

  return (
    <>
      <div
        className={`${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]`}
      >
        <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
          <h2 className="text-lg font-medium text-[#111827] py-[12px]">
            {formatMessage({ id: "financeAccounts.title" })}
          </h2>
          <div className="ml-auto">
            <SyncfusionButton isPrimary onClick={handleOpenAdd}>
              {formatMessage({ id: "financeAccounts.addAccount" })}
            </SyncfusionButton>
          </div>
        </div>

        <div className="p-4">
          {accounts.length === 0 ? (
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
                  {accounts.map((account) => (
                    <tr
                      key={account.client_id}
                      className="border-b border-[#E5E7EB] last:border-0"
                    >
                      <td className="py-3 pr-4 font-medium text-[#111827]">
                        {account.title_en || "—"}
                      </td>
                      <td className="py-3 pr-4 text-[#111827]" dir="rtl">
                        {account.title_ar || "—"}
                      </td>
                      <td className="py-3 pr-4 text-[#111827]">
                        {getAccountTypeLabel(account.account_type)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(account.client_id)}
                            className="text-primary hover:text-primary/80 p-1"
                            title={formatMessage({ id: "common.edit" })}
                          >
                            <HiOutlinePencilSquare className="h-4 w-4" />
                          </button>
                          {account.is_system ? (
                            <span
                              className="cursor-not-allowed p-1 text-gray-400 opacity-40"
                              title={formatMessage({
                                id: "financeAccounts.cannotDelete",
                              })}
                            >
                              <HiOutlineTrash className="h-4 w-4" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteModalAccountId(account.client_id)
                              }
                              className="text-red-500 hover:text-red-700 p-1"
                              title={formatMessage({ id: "common.delete" })}
                            >
                              <HiOutlineTrash className="h-4 w-4" />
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
          editingClientId={editingAccountId}
          onAdd={handleAdd}
          onEdit={handleEdit}
          onClose={handleCloseModal}
          formatMessage={formatMessage}
        />
      )}

      {deleteModalAccountId && (
        <DeleteConfirmationModal
          isOpen
          title={formatMessage({ id: "common.delete" })}
          onConfirm={handleDeleteConfirm}
          onClose={() => setDeleteModalAccountId(null)}
          message={formatMessage({ id: "financeAccounts.deleteConfirm" })}
          cancelLabel={formatMessage({ id: "common.cancel" })}
          confirmLabel={formatMessage({ id: "common.delete" })}
        />
      )}
    </>
  );
}

interface FinanceAccountModalProps {
  title: string;
  accounts: FinanceAccount[];
  editingClientId: string | null;
  onAdd: (data: {
    title_en: string;
    title_ar: string;
    account_type: "bank" | "cash";
  }) => void;
  onEdit: (
    clientId: string,
    data: {
      title_en: string;
      title_ar: string;
      account_type: "bank" | "cash";
    },
  ) => void;
  onClose: () => void;
  formatMessage: ReturnType<typeof useIntl>["formatMessage"];
}

function FinanceAccountModal({
  title,
  accounts,
  editingClientId,
  onAdd,
  onEdit,
  onClose,
  formatMessage,
}: FinanceAccountModalProps) {
  const editingAccount = editingClientId
    ? accounts.find((a) => a.client_id === editingClientId)
    : undefined;

  const [titleEn, setTitleEn] = useState(editingAccount?.title_en ?? "");
  const [titleAr, setTitleAr] = useState(editingAccount?.title_ar ?? "");
  const [accountType, setAccountType] = useState<"bank" | "cash">(
    editingAccount?.account_type ?? "bank",
  );

  const [errors, setErrors] = useState<{
    title_en?: string;
    title_ar?: string;
  }>({});

  function validate(): boolean {
    const next: typeof errors = {};
    if (!titleEn.trim())
      next.title_en = formatMessage({ id: "validation.required" });
    if (!titleAr.trim())
      next.title_ar = formatMessage({ id: "validation.required" });
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    const data = {
      title_en: titleEn.trim(),
      title_ar: titleAr.trim(),
      account_type: accountType,
    };
    if (editingClientId) {
      onEdit(editingClientId, data);
    } else {
      onAdd(data);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <SyncfusionInput
          id="finance-account-title-en"
          label={formatMessage({ id: "financeAccounts.accountNameEn" })}
          value={titleEn}
          floatLabelType="Never"
          change={(e: { value?: string }) => {
            setTitleEn(e?.value ?? "");
            if (errors.title_en)
              setErrors((prev) => ({ ...prev, title_en: undefined }));
          }}
          error={Boolean(errors.title_en)}
        />
        {errors.title_en && (
          <FieldErrorMessage message={errors.title_en} className="mt-0.5" />
        )}

        <SyncfusionInput
          id="finance-account-title-ar"
          label={formatMessage({ id: "financeAccounts.accountNameAr" })}
          value={titleAr}
          floatLabelType="Never"
          change={(e: { value?: string }) => {
            setTitleAr(e?.value ?? "");
            if (errors.title_ar)
              setErrors((prev) => ({ ...prev, title_ar: undefined }));
          }}
          error={Boolean(errors.title_ar)}
        />
        {errors.title_ar && (
          <FieldErrorMessage message={errors.title_ar} className="mt-0.5" />
        )}

        <SyncfusionSelect
          id="finance-account-type"
          label={formatMessage({ id: "financeAccounts.accountType.label" })}
          dataSource={getAccountTypeOptions(formatMessage)}
          fields={{ text: "text", value: "value" }}
          value={accountType}
          floatLabelType="Never"
          change={(e: { value?: string }) => {
            setAccountType((e?.value as "bank" | "cash") ?? "bank");
          }}
        />

        <div className="mt-2 flex justify-end gap-2">
          <SyncfusionButton onClick={onClose}>
            {formatMessage({ id: "common.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton isPrimary type="submit">
            {formatMessage({ id: "common.save" })}
          </SyncfusionButton>
        </div>
      </form>
    </Modal>
  );
}
