import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useIntl } from "react-intl";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import { useLayout } from "@/contexts/LayoutContext";
import { Modal } from "@jadwalh-field/ui";
import { FormPageSkeleton } from "@/components/FormPageSkeleton";
import { useGetAllClients } from "@/services/client-service";
import { useInfiniteInvoices, useViewInvoiceById } from "@/services/invoice-service";
import {
  useCreateReceiptVoucher,
  useReceiptVoucherById,
  useUpdateReceiptVoucher,
} from "@/services/receipt-vouchers-service";
import { InvoiceRecordStatusKey } from "@/modules/invoices/invoice-status";
import type { InvoiceListItem } from "@/modules/invoices/types";
import type {
  AddReceiptVoucherFormData,
  ReceiptVoucherAllocationRow,
  ReceiptVoucherSavePayload,
} from "./types";
import {
  generateAllocationRowId,
  parseScheduleNumericInput,
  remainingUndistributed,
  roundMoney2,
  sumDistributed,
  todayIsoDate,
} from "./allocation";
import { clientListItemToCardOption } from "./components/addReceiptVoucher/clientCardOption";
import type { ClientCardOption } from "./components/addReceiptVoucher/clientCardOption";
import { buildInvoiceVoucherPrefill } from "./receipt-voucher-prefill";
import { ReceiptVoucherFormHeader } from "./components/addReceiptVoucher/ReceiptVoucherFormHeader";
import { ReceiptVoucherDetailsCard } from "./components/addReceiptVoucher/ReceiptVoucherDetailsCard";
import { ReceiptVoucherInvoicesSection } from "./components/addReceiptVoucher/ReceiptVoucherInvoicesSection";
import { AddInvoiceToVoucherModal } from "./components/addReceiptVoucher/AddInvoiceToVoucherModal";

const ELIGIBLE_STATUSES = [
  InvoiceRecordStatusKey.Draft,
  InvoiceRecordStatusKey.Verified,
  InvoiceRecordStatusKey.PartiallyPaid,
];

type ReceiptVoucherLocationState = {
  fromInvoice?: InvoiceListItem;
};

function buildDefaultValues(): AddReceiptVoucherFormData {
  return {
    voucher_number: "",
    description: "",
    client_id: "",
    issued_date: todayIsoDate(),
    voucher_amount: "",
  };
}

function invoiceToAllocationRow(
  invoice: InvoiceListItem,
  distributedAmount: number,
): ReceiptVoucherAllocationRow {
  return {
    rowId: generateAllocationRowId(),
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumberDisplay || `#${invoice.id}`,
    invoiceTitle: invoice.subject?.trim() || invoice.invoiceTitle,
    invoiceTotal: invoice.totalAmount ?? 0,
    issueDate: invoice.issue_date ?? invoice.issueDate ?? null,
    invoiceBalance: invoice.balanceAmount ?? invoice.totalAmount ?? 0,
    distributedAmount: roundMoney2(distributedAmount),
  };
}

export function AddReceiptVoucherForm() {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { voucherId: voucherIdParam } = useParams<{ voucherId?: string }>();
  const isEditMode = Boolean(voucherIdParam);
  const numericId = voucherIdParam
    ? Number.parseInt(voucherIdParam, 10)
    : undefined;

  const fromInvoiceIdParam = searchParams.get("from_invoice_id");
  const fromInvoiceId =
    fromInvoiceIdParam != null && fromInvoiceIdParam.trim() !== ""
      ? Number(fromInvoiceIdParam)
      : NaN;
  const hasSourceInvoice = Number.isFinite(fromInvoiceId) && fromInvoiceId > 0;
  const fromStateInvoice = (
    location.state as ReceiptVoucherLocationState | null
  )?.fromInvoice;

  const isMobile = useMediaQuery("(max-width: 767px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const { setHideSidebar } = useLayout();
  const scrollRootRef = useBoundedScrollRootRef();

  const [rows, setRows] = useState<ReceiptVoucherAllocationRow[]>([]);
  const [addInvoiceOpen, setAddInvoiceOpen] = useState(false);
  const [sectionWarning, setSectionWarning] = useState<string | null>(null);
  const [distributionError, setDistributionError] = useState<string | null>(
    null,
  );
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [pendingClientId, setPendingClientId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(!isEditMode);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<AddReceiptVoucherFormData>({
    defaultValues: buildDefaultValues(),
    mode: "onSubmit",
  });

  const clientId = useWatch({ control, name: "client_id" }) ?? "";
  const voucherAmountRaw = useWatch({ control, name: "voucher_amount" }) ?? "";
  const voucherAmount = parseScheduleNumericInput(voucherAmountRaw);

  const { data: clientsResponse } = useGetAllClients();
  const clientOptions: ClientCardOption[] = useMemo(
    () =>
      (clientsResponse?.clients ?? []).map((c) =>
        clientListItemToCardOption(c),
      ),
    [clientsResponse],
  );

  const selectedClient = clientOptions.find((c) => String(c.id) === clientId);

  const clientIdNum = clientId ? Number(clientId) : 0;

  const eligibleInvoicesQuery = useInfiniteInvoices(
    {
      client: clientIdNum,
      status: ELIGIBLE_STATUSES,
      limit: 50,
    },
    { enabled: clientIdNum > 0 },
  );

  const eligibleInvoiceCount = useMemo(() => {
    const pages = eligibleInvoicesQuery.data?.pages ?? [];
    return pages.reduce((n, p) => n + p.data.length, 0);
  }, [eligibleInvoicesQuery.data]);

  const {
    data: existingVoucher,
    isPending: isLoadingVoucher,
    isError: isVoucherError,
  } = useReceiptVoucherById(isEditMode ? numericId : undefined);

  const { data: sourceInvoiceFromApi } = useViewInvoiceById(
    hasSourceInvoice ? fromInvoiceId : undefined,
  );

  const createMutation = useCreateReceiptVoucher();
  const updateMutation = useUpdateReceiptVoucher();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  useEffect(() => {
    if (!isEditMode) {
      setHydrated(true);
      return;
    }
    if (isLoadingVoucher || !existingVoucher) return;

    reset({
      voucher_number: existingVoucher.voucherNumber,
      description: existingVoucher.description ?? "",
      client_id:
        existingVoucher.clientId != null
          ? String(existingVoucher.clientId)
          : "",
      issued_date: existingVoucher.issuedDate ?? todayIsoDate(),
      voucher_amount:
        existingVoucher.amount != null ? String(existingVoucher.amount) : "",
    });

    setRows(
      existingVoucher.invoices.map((inv) => ({
        rowId: generateAllocationRowId(),
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        invoiceTitle: inv.invoiceTitle,
        invoiceTotal: inv.remainingBalance + inv.distributedAmount,
        issueDate: null,
        // This invoice is already part of the submitted voucher, so its
        // available cap must come from the voucher object itself
        // (remainingBalance + this voucher's own distributedAmount), not
        // the invoice's live balance — the live balance is already net of
        // this voucher's own distribution and would wrongly shrink the cap.
        invoiceBalance: roundMoney2(inv.remainingBalance + inv.distributedAmount),
        distributedAmount: inv.distributedAmount,
      })),
    );
    setHydrated(true);
  }, [isEditMode, isLoadingVoucher, existingVoucher, reset]);

  const hydratedSourceInvoiceRef = useRef<number | null>(null);

  useEffect(() => {
    if (isEditMode) return;
    if (!hasSourceInvoice) return;
    if (hydratedSourceInvoiceRef.current === fromInvoiceId) return;

    const sourceInvoice = fromStateInvoice ?? sourceInvoiceFromApi;
    if (sourceInvoice == null) return;

    const prefill = buildInvoiceVoucherPrefill(sourceInvoice);
    reset({
      voucher_number: "",
      description: "",
      client_id: prefill.clientId,
      issued_date: todayIsoDate(),
      voucher_amount: prefill.voucherAmount,
    });
    setRows(prefill.rows);
    setSectionWarning(null);
    setDistributionError(null);
    setRowErrors({});
    hydratedSourceInvoiceRef.current = fromInvoiceId;
  }, [
    isEditMode,
    hasSourceInvoice,
    fromInvoiceId,
    fromStateInvoice,
    sourceInvoiceFromApi,
    reset,
  ]);

  const clientChangeWarning = pendingClientId
    ? formatMessage({ id: "receiptVouchers.form.clientChangeWarning" })
    : null;

  const handleBack = () => {
    navigate("/receipt-vouchers");
  };

  const applyClientChange = (nextId: string) => {
    setValue("client_id", nextId, { shouldValidate: true });
    setRows([]);
    setSectionWarning(null);
    setDistributionError(null);
    setRowErrors({});
    setPendingClientId(null);
  };

  const onClientSelectAttempt = (nextId: string) => {
    const current = getValues("client_id");
    if (nextId === current) return;
    if (rows.length > 0) {
      setPendingClientId(nextId);
      return;
    }
    applyClientChange(nextId);
  };

  const handleAddRow = () => {
    setSectionWarning(null);
    if (!clientId) {
      setSectionWarning(
        formatMessage({ id: "receiptVouchers.form.selectClientFirst" }),
      );
      return;
    }
    if (eligibleInvoicesQuery.isPending || eligibleInvoicesQuery.isFetching) {
      setAddInvoiceOpen(true);
      return;
    }
    if (eligibleInvoiceCount === 0) {
      const name = selectedClient?.displayName ?? "";
      setSectionWarning(
        formatMessage(
          { id: "receiptVouchers.form.clientHasNoEligibleInvoices" },
          { clientName: name },
        ),
      );
      return;
    }
    setAddInvoiceOpen(true);
  };

  const handleInvoiceModalSave = (invoice: InvoiceListItem) => {
    const remaining = remainingUndistributed(voucherAmount, rows);
    const balance = invoice.balanceAmount ?? invoice.totalAmount ?? 0;
    const prefill = roundMoney2(Math.min(balance, Math.max(0, remaining)));
    setRows((prev) => [...prev, invoiceToAllocationRow(invoice, prefill)]);
    setSectionWarning(null);
    setDistributionError(null);
  };

  const onValidSubmit = async (data: AddReceiptVoucherFormData) => {
    setDistributionError(null);
    setRowErrors({});

    const amount = parseScheduleNumericInput(data.voucher_amount);
    const totalDist = sumDistributed(rows);
    const remaining = roundMoney2(amount - totalDist);

    const nextRowErrors: Record<string, string> = {};
    for (const row of rows) {
      if (!(row.distributedAmount > 0)) {
        nextRowErrors[row.rowId] = formatMessage({
          id: "receiptVouchers.form.validation.distributedRequired",
        });
      } else if (row.distributedAmount > row.invoiceBalance) {
        nextRowErrors[row.rowId] = formatMessage({
          id: "receiptVouchers.form.validation.distributedExceedsBalance",
        });
      }
    }
    if (Object.keys(nextRowErrors).length > 0) {
      setRowErrors(nextRowErrors);
      return;
    }

    if (remaining > 0) {
      setDistributionError(
        formatMessage({
          id: "receiptVouchers.form.validation.mustDistributeFull",
        }),
      );
      return;
    }
    if (totalDist > amount) {
      setDistributionError(
        formatMessage({
          id: "receiptVouchers.form.validation.sumMustEqualAmount",
        }),
      );
      return;
    }
    if (rows.length === 0 || Math.abs(remaining) > 0.001) {
      setDistributionError(
        formatMessage({
          id: "receiptVouchers.form.validation.mustDistributeFull",
        }),
      );
      return;
    }

    const client = clientOptions.find((c) => String(c.id) === data.client_id);
    const payload: ReceiptVoucherSavePayload = {
      voucher_number: data.voucher_number.trim(),
      description: data.description.trim() || undefined,
      client_id: Number(data.client_id),
      client_name: client?.displayName ?? "",
      client_title: client?.title,
      client_first_name: client?.firstName,
      client_last_name: client?.lastName,
      issued_date: data.issued_date,
      amount,
      invoices: rows.map((row) => ({
        invoice_id: row.invoiceId,
        invoice_number: row.invoiceNumber,
        invoice_title: row.invoiceTitle,
        invoice_total: row.invoiceTotal,
        issue_date: row.issueDate,
        invoice_balance: row.invoiceBalance,
        distributed_amount: row.distributedAmount,
      })),
    };

    try {
      if (isEditMode && numericId != null) {
        await updateMutation.mutateAsync({ voucherId: numericId, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      navigate("/receipt-vouchers");
    } catch {
      setDistributionError(
        formatMessage({ id: "receiptVouchers.form.saveFailed" }),
      );
    }
  };

  if (isEditMode && (!hydrated || isLoadingVoucher)) {
    return <FormPageSkeleton />;
  }

  if (isEditMode && (isVoucherError || !existingVoucher)) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-6 text-sm text-[#6B7280]">
        {formatMessage({ id: "receiptVouchers.detail.notFound" })}
      </div>
    );
  }

  return (
    <div
      ref={scrollRootRef}
      className={`${boundedScrollRootClassName} bg-[#EEEEEE]`}
    >
      <ReceiptVoucherFormHeader
        isRTL={isRTL}
        containerWidth={containerWidth}
        isEdit={isEditMode}
        onBack={handleBack}
        onSave={() => void handleSubmit(onValidSubmit)()}
        isSaving={isSaving}
      />

      <div className="flex w-full flex-col px-4 pb-10 md:px-6">
        <ReceiptVoucherDetailsCard
          containerWidth={containerWidth}
          control={control}
          errors={errors}
          clientOptions={clientOptions}
          clientDisabled={isEditMode}
          onClientSelectAttempt={onClientSelectAttempt}
        />

        <ReceiptVoucherInvoicesSection
          containerWidth={containerWidth}
          rows={rows}
          voucherAmount={voucherAmount}
          sectionWarning={sectionWarning}
          distributionError={distributionError}
          rowErrors={rowErrors}
          onAddRow={handleAddRow}
          onDeleteRow={(rowId) => {
            setRows((prev) => prev.filter((r) => r.rowId !== rowId));
            setRowErrors((prev) => {
              const next = { ...prev };
              delete next[rowId];
              return next;
            });
            setDistributionError(null);
          }}
          onDistributedChange={(rowId, amount) => {
            setRows((prev) =>
              prev.map((r) =>
                r.rowId === rowId
                  ? { ...r, distributedAmount: roundMoney2(amount) }
                  : r,
              ),
            );
            setDistributionError(null);
            setRowErrors((prev) => {
              if (!prev[rowId]) return prev;
              const next = { ...prev };
              delete next[rowId];
              return next;
            });
          }}
        />
      </div>

      {clientIdNum > 0 ? (
        <AddInvoiceToVoucherModal
          isOpen={addInvoiceOpen}
          onClose={() => setAddInvoiceOpen(false)}
          clientId={clientIdNum}
          disabledInvoiceIds={rows.map((r) => r.invoiceId)}
          onSave={handleInvoiceModalSave}
        />
      ) : null}

      <Modal
        isOpen={pendingClientId != null}
        onClose={() => setPendingClientId(null)}
        title={formatMessage({ id: "receiptVouchers.form.clientChangeTitle" })}
        maxWidth="480px"
        closeButtonLabel={formatMessage({ id: "settings.cancel" })}
        buttons={[
          {
            click: () => setPendingClientId(null),
            buttonModel: {
              content: formatMessage({ id: "receiptVouchers.form.keepClient" }),
            },
          },
          {
            click: () => {
              if (pendingClientId) applyClientChange(pendingClientId);
            },
            buttonModel: {
              isPrimary: true,
              content: formatMessage({
                id: "receiptVouchers.form.confirmClientChange",
              }),
            },
          },
        ]}
      >
        <p className="m-0 text-sm text-[#374151] break-words">
          {clientChangeWarning}
        </p>
      </Modal>
    </div>
  );
}
