import { useIntl } from "react-intl";
import { HiOutlinePlus, HiOutlineXMark } from "react-icons/hi2";
import { FieldErrorMessage, SyncfusionInput } from "@jadwalh-field/ui";
import type { ReceiptVoucherAllocationRow } from "../../types";
import {
    formatMoneyLabel,
    formatScheduleNumericDisplay,
    invoiceRemainingBalance,
    maxDistributedForRow,
    parseScheduleNumericInput,
    remainingUndistributed,
    sumDistributed,
} from "../../allocation";

export interface ReceiptVoucherInvoicesSectionProps {
    containerWidth: string;
    rows: ReceiptVoucherAllocationRow[];
    voucherAmount: number;
    sectionWarning?: string | null;
    distributionError?: string | null;
    rowErrors?: Record<string, string>;
    onAddRow: () => void;
    onDeleteRow: (rowId: string) => void;
    onDistributedChange: (rowId: string, amount: number) => void;
}

export function ReceiptVoucherInvoicesSection({
    containerWidth,
    rows,
    voucherAmount,
    sectionWarning,
    distributionError,
    rowErrors,
    onAddRow,
    onDeleteRow,
    onDistributedChange,
}: ReceiptVoucherInvoicesSectionProps) {
    const { formatMessage } = useIntl();
    const totalDistributed = sumDistributed(rows);
    const remaining = remainingUndistributed(voucherAmount, rows);

    return (
        <section
            className={`${containerWidth} mx-auto mt-4 overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[var(--color-bg-input)] px-4 py-3 md:px-6">
                <h2 className="m-0 text-sm font-semibold text-[#111827]">
                    {formatMessage({
                        id: "receiptVouchers.form.invoicesSection",
                    })}
                </h2>
                <button
                    type="button"
                    onClick={onAddRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB]">
                    <HiOutlinePlus className="h-4 w-4" />
                    {formatMessage({ id: "receiptVouchers.form.addRow" })}
                </button>
            </div>

            <div className="px-4 py-4 md:px-6">
                {sectionWarning ? (
                    <div
                        className="mb-4 rounded-lg border border-[#F59E0B] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]"
                        role="alert">
                        {sectionWarning}
                    </div>
                ) : null}

                {distributionError ? (
                    <div className="mb-4">
                        <FieldErrorMessage
                            message={distributionError}
                            className="mt-0"
                        />
                    </div>
                ) : null}

                <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse text-sm">
                        <thead>
                            <tr className="bg-[#F9FAFB] text-start text-xs font-medium uppercase tracking-wide text-[#6B7280]">
                                <th className="whitespace-nowrap px-3 py-2 font-medium">
                                    {formatMessage({
                                        id: "receiptVouchers.form.col.invoiceNumber",
                                    })}
                                </th>
                                <th className="whitespace-nowrap px-3 py-2 font-medium">
                                    {formatMessage({
                                        id: "receiptVouchers.form.col.invoiceTotal",
                                    })}
                                </th>
                                <th className="whitespace-nowrap px-3 py-2 font-medium">
                                    {formatMessage({
                                        id: "receiptVouchers.form.col.issueDate",
                                    })}
                                </th>
                                <th className="whitespace-nowrap px-3 py-2 font-medium">
                                    {formatMessage({
                                        id: "receiptVouchers.form.col.balance",
                                    })}
                                </th>
                                <th className="whitespace-nowrap px-3 py-2 font-medium">
                                    {formatMessage({
                                        id: "receiptVouchers.form.col.distributedAmount",
                                    })}
                                </th>
                                <th className="whitespace-nowrap px-3 py-2 font-medium">
                                    {formatMessage({
                                        id: "receiptVouchers.form.col.remainingBalance",
                                    })}
                                </th>
                                <th className="px-3 py-2" />
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-3 py-6 text-center text-[#6B7280]">
                                        {formatMessage({
                                            id: "receiptVouchers.form.noInvoiceRows",
                                        })}
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row) => {
                                    const max = maxDistributedForRow(
                                        voucherAmount,
                                        row.invoiceBalance,
                                        rows,
                                        row.rowId,
                                    );
                                    const remainingBal =
                                        invoiceRemainingBalance(
                                            row.invoiceBalance,
                                            row.distributedAmount,
                                        );
                                    const rowError = rowErrors?.[row.rowId];
                                    return (
                                        <tr
                                            key={row.rowId}
                                            className="border-t border-[#E5E7EB] align-top">
                                            <td className="whitespace-nowrap px-3 py-3 text-[#111827]">
                                                {row.invoiceNumber}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-3">
                                                {formatMoneyLabel(
                                                    row.invoiceTotal,
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-3">
                                                {row.issueDate || "—"}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-3">
                                                {formatMoneyLabel(
                                                    row.invoiceBalance,
                                                )}
                                            </td>
                                            <td className="min-w-[140px] px-3 py-2">
                                                <SyncfusionInput
                                                    id={`rv-dist-${row.rowId}`}
                                                    type="number"
                                                    value={formatScheduleNumericDisplay(
                                                        row.distributedAmount,
                                                    )}
                                                    change={(e: {
                                                        value?: string;
                                                    }) => {
                                                        const next =
                                                            parseScheduleNumericInput(
                                                                e.value,
                                                            );
                                                        onDistributedChange(
                                                            row.rowId,
                                                            next,
                                                        );
                                                    }}
                                                    htmlAttributes={{
                                                        step: "0.01",
                                                        min: "0",
                                                        max: String(max),
                                                    }}
                                                    error={!!rowError}
                                                />
                                                {rowError ? (
                                                    <FieldErrorMessage
                                                        message={rowError}
                                                        className="mt-1"
                                                    />
                                                ) : null}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-3">
                                                {formatMoneyLabel(remainingBal)}
                                            </td>
                                            <td className="px-3 py-3">
                                                <button
                                                    type="button"
                                                    aria-label={formatMessage({
                                                        id: "receiptVouchers.form.deleteRow",
                                                    })}
                                                    className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
                                                    onClick={() =>
                                                        onDeleteRow(row.rowId)
                                                    }>
                                                    <HiOutlineXMark className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 flex flex-col items-end gap-1 border-t border-[#E5E7EB] pt-4 text-sm">
                    <div className="flex min-w-[260px] justify-between gap-6">
                        <span className="text-[#6B7280]">
                            {formatMessage({
                                id: "receiptVouchers.form.totalDistributed",
                            })}
                        </span>
                        <span className="font-medium text-[#111827]">
                            {formatMoneyLabel(totalDistributed)}
                        </span>
                    </div>
                    <div className="flex min-w-[260px] justify-between gap-6">
                        <span className="text-[#6B7280]">
                            {formatMessage({
                                id: "receiptVouchers.form.remainingUndistributed",
                            })}
                        </span>
                        <span className="font-medium text-[#111827]">
                            {formatMoneyLabel(remaining)}
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
