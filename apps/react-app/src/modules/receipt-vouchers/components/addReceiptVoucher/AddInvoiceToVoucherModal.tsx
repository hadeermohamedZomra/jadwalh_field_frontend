import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import {
    Modal,
    StatusBadge,
    SyncfusionButton,
    FormLabel,
} from "@jadwalh-field/ui";
import { HiMiniMagnifyingGlass } from "react-icons/hi2";
import {
    useInfiniteInvoices,
    useViewInvoiceById,
} from "@/services/invoice-service";
import { InvoiceRecordStatusKey } from "@/modules/invoices/invoice-status";
import type { InvoiceListItem } from "@/modules/invoices/types";
import { formatMoneyLabel } from "../../allocation";

const ELIGIBLE_STATUSES = [
    InvoiceRecordStatusKey.Draft,
    InvoiceRecordStatusKey.Verified,
    InvoiceRecordStatusKey.PartiallyPaid,
];

const PANEL_MAX_HEIGHT = 220;
const PANEL_Z = 10_000_100;

export interface AddInvoiceToVoucherModalProps {
    isOpen: boolean;
    onClose: () => void;
    clientId: number;
    /** Invoice ids already on the voucher — dimmed / not selectable. */
    disabledInvoiceIds: number[];
    onSave: (invoice: InvoiceListItem) => void;
}

function invoiceOptionLabel(inv: InvoiceListItem): string {
    const num = inv.invoiceNumberDisplay || `#${inv.id}`;
    const name = inv.subject?.trim() || inv.invoiceTitle?.trim() || "";
    return name ? `${num}-${name}` : num;
}

export function AddInvoiceToVoucherModal({
    isOpen,
    onClose,
    clientId,
    disabledInvoiceIds,
    onSave,
}: AddInvoiceToVoucherModalProps) {
    const { formatMessage } = useIntl();
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLUListElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const [panelRect, setPanelRect] = useState<{
        top: number;
        left: number;
        width: number;
        maxHeight: number;
    } | null>(null);

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search.trim()), 250);
        return () => clearTimeout(t);
    }, [search]);

    useEffect(() => {
        if (!isOpen) {
            setSearch("");
            setDebouncedSearch("");
            setSelectedId(null);
            setDropdownOpen(false);
            setPanelRect(null);
        }
    }, [isOpen]);

    const updatePanelRect = useCallback(() => {
        const el = triggerRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const spaceBelow = window.innerHeight - r.bottom - 8;
        const spaceAbove = r.top - 8;
        const openAbove = spaceBelow < 160 && spaceAbove > spaceBelow;
        const maxHeight = Math.max(
            120,
            Math.min(PANEL_MAX_HEIGHT, openAbove ? spaceAbove : spaceBelow),
        );
        const top = openAbove
            ? Math.max(8, r.top - maxHeight - 4)
            : r.bottom + 4;
        setPanelRect({
            top,
            left: r.left,
            width: r.width,
            maxHeight,
        });
    }, []);

    useLayoutEffect(() => {
        if (!dropdownOpen) {
            setPanelRect(null);
            return;
        }
        updatePanelRect();
        requestAnimationFrame(() => searchInputRef.current?.focus());
    }, [dropdownOpen, updatePanelRect]);

    useEffect(() => {
        if (!dropdownOpen) return;
        const onReposition = () => updatePanelRect();
        window.addEventListener("resize", onReposition);
        window.addEventListener("scroll", onReposition, true);
        return () => {
            window.removeEventListener("resize", onReposition);
            window.removeEventListener("scroll", onReposition, true);
        };
    }, [dropdownOpen, updatePanelRect]);

    useEffect(() => {
        if (!dropdownOpen) return;
        const onDoc = (e: MouseEvent) => {
            const t = e.target as Node;
            if (triggerRef.current?.contains(t)) return;
            if (panelRef.current?.contains(t)) return;
            setDropdownOpen(false);
        };
        document.addEventListener("mousedown", onDoc);
        return () => document.removeEventListener("mousedown", onDoc);
    }, [dropdownOpen]);

    const invoicesQuery = useInfiniteInvoices(
        {
            client: clientId,
            status: ELIGIBLE_STATUSES,
            search: debouncedSearch || undefined,
            limit: 50,
        },
        { enabled: isOpen && clientId > 0 },
    );

    const invoices = useMemo(() => {
        const pages = invoicesQuery.data?.pages ?? [];
        const all = pages.flatMap((p) => p.data);
        const seen = new Set<number>();
        return all.filter((inv) => {
            if (seen.has(inv.id)) return false;
            seen.add(inv.id);
            return true;
        });
    }, [invoicesQuery.data]);

    const selectedFromList = invoices.find((i) => i.id === selectedId) ?? null;

    const { data: viewedInvoice } = useViewInvoiceById(
        isOpen && selectedId != null ? selectedId : undefined,
    );

    const detail = viewedInvoice ?? selectedFromList;

    const disabledSet = useMemo(
        () => new Set(disabledInvoiceIds),
        [disabledInvoiceIds],
    );

    const selectedLabel =
        detail != null ? invoiceOptionLabel(detail) : search || "";

    const lineItems = detail?.lineItems ?? [];
    const expanded = selectedId != null && detail != null;

    const dropdownPanel =
        dropdownOpen && panelRect
            ? createPortal(
                  <ul
                      ref={panelRef}
                      role="listbox"
                      className="overflow-y-auto rounded-lg border border-[#e5e7eb] bg-white py-1 shadow-lg"
                      style={{
                          position: "fixed",
                          top: panelRect.top,
                          left: panelRect.left,
                          width: panelRect.width,
                          maxHeight: panelRect.maxHeight,
                          zIndex: PANEL_Z,
                      }}>
                      {invoices.length === 0 ? (
                          <li className="px-4 py-3 text-sm text-[#6B7280]">
                              {formatMessage({
                                  id: "receiptVouchers.form.noEligibleInvoicesInSearch",
                              })}
                          </li>
                      ) : (
                          invoices.map((inv) => {
                              const dimmed = disabledSet.has(inv.id);
                              return (
                                  <li key={inv.id}>
                                      <button
                                          type="button"
                                          disabled={dimmed}
                                          className={`flex w-full px-3 py-2.5 text-start text-sm ${
                                              dimmed
                                                  ? "cursor-not-allowed text-[#9CA3AF] opacity-50"
                                                  : "text-[#111827] hover:bg-[#f3f4f6]"
                                          }`}
                                          onClick={() => {
                                              if (dimmed) return;
                                              setSelectedId(inv.id);
                                              setSearch(
                                                  invoiceOptionLabel(inv),
                                              );
                                              setDropdownOpen(false);
                                          }}>
                                          {invoiceOptionLabel(inv)}
                                      </button>
                                  </li>
                              );
                          })
                      )}
                  </ul>,
                  document.body,
              )
            : null;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={formatMessage({
                id: "receiptVouchers.form.addInvoiceTitle",
            })}
            maxWidth="640px"
            className="modal-scroll-layout"
            closeButtonLabel={formatMessage({ id: "settings.cancel" })}
            footer={
                <div className="flex justify-end gap-3">
                    <SyncfusionButton variant="outline" onClick={onClose}>
                        {formatMessage({ id: "settings.cancel" })}
                    </SyncfusionButton>
                    <SyncfusionButton
                        variant="primary"
                        disabled={selectedId == null || detail == null}
                        onClick={() => {
                            if (!detail) return;
                            onSave(detail);
                            onClose();
                        }}>
                        {formatMessage({ id: "receiptVouchers.form.save" })}
                    </SyncfusionButton>
                </div>
            }>
            <div className="modal-scroll-body flex flex-col gap-5 p-4">
                <div className="request-select-wrapper relative w-full">
                    <FormLabel htmlFor="rv-add-invoice-search">
                        {formatMessage({ id: "receiptVouchers.form.invoice" })}
                    </FormLabel>
                    <button
                        ref={triggerRef}
                        type="button"
                        id="rv-add-invoice-search"
                        aria-expanded={dropdownOpen}
                        aria-haspopup="listbox"
                        onClick={() => setDropdownOpen((v) => !v)}
                        className={`request-select-trigger box-border flex h-[38px] min-h-[38px] w-full items-center gap-2 rounded-sm border bg-[#f9fafb] px-3 text-left text-sm leading-5 text-[#374151] outline-none hover:border-[#9ca3af] focus:border-[#060606] focus:bg-[#f9fafb] ${
                            dropdownOpen
                                ? "border-[#060606]"
                                : "border-[#d1d5db]"
                        }`}>
                        <HiMiniMagnifyingGlass className="h-4 w-4 shrink-0 text-[#9ca3af]" />
                        {dropdownOpen ? (
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    const next = e.target.value;
                                    const wasNonEmpty = search.trim() !== "";
                                    setSearch(next);
                                    setSelectedId(null);
                                    if (next.trim() === "" && wasNonEmpty) {
                                        setDropdownOpen(false);
                                        setPanelRect(null);
                                    }
                                }}
                                onClick={(e) => e.stopPropagation()}
                                placeholder={formatMessage({
                                    id: "receiptVouchers.form.searchInvoice",
                                })}
                                className="min-w-0 flex-1 border-none bg-transparent outline-none placeholder:text-[#9ca3af]"
                            />
                        ) : (
                            <span
                                className={`min-w-0 flex-1 truncate ${
                                    selectedId ? "" : "text-[#9ca3af]"
                                }`}>
                                {selectedId
                                    ? selectedLabel
                                    : formatMessage({
                                          id: "receiptVouchers.form.searchInvoice",
                                      })}
                            </span>
                        )}
                        <svg
                            className={`h-4 w-4 shrink-0 text-[#6b7280] transition-transform ${
                                dropdownOpen ? "rotate-180" : ""
                            }`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                            aria-hidden>
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M19 9l-7 7-7-7"
                            />
                        </svg>
                    </button>
                    {dropdownPanel}
                </div>

                {expanded ? (
                    <div className="flex flex-col gap-4">
                        <div>
                            <p className="m-0 text-lg font-semibold text-[#111827]">
                                {detail.subject?.trim() ||
                                    detail.invoiceTitle?.trim() ||
                                    detail.invoiceNumberDisplay}
                            </p>
                            <div className="mt-2">
                                <StatusBadge
                                    status={detail.status}
                                    label={detail.statusLabel}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="m-0 text-xs text-[#6B7280]">
                                    {formatMessage({
                                        id: "receiptVouchers.form.invoiceBalance",
                                    })}
                                </p>
                                <p className="m-0 mt-1 font-medium text-[#111827]">
                                    {formatMoneyLabel(
                                        detail.balanceAmount ??
                                            detail.totalAmount ??
                                            0,
                                    )}
                                </p>
                            </div>
                            {detail.jobNumber ? (
                                <div>
                                    <p className="m-0 text-xs text-[#6B7280]">
                                        {formatMessage({
                                            id: "receiptVouchers.form.jobNumber",
                                        })}
                                    </p>
                                    <p className="m-0 mt-1 font-medium text-[#111827]">
                                        {detail.jobNumber}
                                    </p>
                                </div>
                            ) : null}
                        </div>

                        <div className="border-t border-[#E5E7EB] pt-4">
                            <p className="m-0 mb-3 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
                                {formatMessage({
                                    id: "receiptVouchers.form.invoiceLineItems",
                                })}
                            </p>
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead>
                                        <tr className="bg-[#F3F4F6] text-start text-xs text-[#6B7280]">
                                            <th className="px-3 py-2 font-medium">
                                                {formatMessage({
                                                    id: "receiptVouchers.form.lineItemTitle",
                                                })}
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                {formatMessage({
                                                    id: "receiptVouchers.form.lineItemPrice",
                                                })}
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                {formatMessage({
                                                    id: "receiptVouchers.form.lineItemQty",
                                                })}
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                {formatMessage({
                                                    id: "receiptVouchers.form.lineItemTotal",
                                                })}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {lineItems.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={4}
                                                    className="px-3 py-4 text-center text-[#6B7280]">
                                                    {formatMessage({
                                                        id: "receiptVouchers.form.noLineItems",
                                                    })}
                                                </td>
                                            </tr>
                                        ) : (
                                            lineItems.map((line, idx) => (
                                                <tr
                                                    key={`${line.title}-${idx}`}
                                                    className="border-t border-[#E5E7EB]">
                                                    <td className="px-3 py-2">
                                                        {line.title}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {formatMoneyLabel(
                                                            line.unitPrice,
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {line.quantity}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {formatMoneyLabel(
                                                            line.lineTotal,
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-4 flex flex-col items-end gap-1 text-sm">
                                <div className="flex min-w-[200px] justify-between gap-6">
                                    <span className="text-[#6B7280]">
                                        {formatMessage({
                                            id: "receiptVouchers.form.subTotal",
                                        })}
                                    </span>
                                    <span>
                                        {formatMoneyLabel(
                                            detail.subtotalAmount ?? 0,
                                        )}
                                    </span>
                                </div>
                                {detail.discountAmount != null &&
                                detail.discountAmount !== 0 ? (
                                    <div className="flex min-w-[200px] justify-between gap-6">
                                        <span className="text-[#6B7280]">
                                            {formatMessage({
                                                id: "receiptVouchers.form.discount",
                                            })}
                                        </span>
                                        <span>
                                            {formatMoneyLabel(
                                                detail.discountAmount,
                                            )}
                                        </span>
                                    </div>
                                ) : null}
                                {detail.vatAmount != null &&
                                detail.vatAmount !== 0 ? (
                                    <div className="flex min-w-[200px] justify-between gap-6">
                                        <span className="text-[#6B7280]">
                                            {formatMessage({
                                                id: "receiptVouchers.form.vat",
                                            })}
                                        </span>
                                        <span>
                                            {formatMoneyLabel(detail.vatAmount)}
                                        </span>
                                    </div>
                                ) : null}
                                <div className="flex min-w-[200px] justify-between gap-6 font-semibold">
                                    <span>
                                        {formatMessage({
                                            id: "receiptVouchers.form.total",
                                        })}
                                    </span>
                                    <span>
                                        {formatMoneyLabel(
                                            detail.totalAmount ?? 0,
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </Modal>
    );
}
