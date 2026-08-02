import { useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { FormLabel, StatusBadge } from "@jadwalh-field/ui";
import { HiMiniMagnifyingGlass } from "react-icons/hi2";
import { clientBadgeStatus } from "@/modules/clients/utils/clientListMapper";
import type { ClientCardOption } from "./clientCardOption";

export interface ClientCardSelectProps {
  id?: string;
  label?: string;
  placeholder: string;
  value: string;
  options: ClientCardOption[];
  onChange: (value: string) => void;
  error?: boolean;
  disabled?: boolean;
}

export function ClientCardSelect({
  id,
  label,
  placeholder,
  value,
  options,
  onChange,
  error,
  disabled,
}: ClientCardSelectProps) {
  const { formatMessage } = useIntl();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = options.find((o) => String(o.id) === value);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      const hay = [o.title, o.firstName, o.lastName, o.displayName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [options, search]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  }, [open]);

  return (
    <div ref={rootRef} className="request-select-wrapper relative w-full">
      {label ? <FormLabel htmlFor={id}>{label}</FormLabel> : null}
      <button
        type="button"
        id={id}
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          if (disabled) return;
          setOpen((v) => !v);
        }}
        className={`request-select-trigger box-border flex h-[38px] min-h-[38px] w-full items-center justify-between gap-2 rounded-sm border bg-[#f9fafb] px-3 text-left text-sm leading-5 text-[#374151] outline-none ${
          disabled
            ? "cursor-not-allowed opacity-60"
            : "hover:border-[#9ca3af] focus:border-[#060606] focus:bg-[#f9fafb]"
        } ${error ? "border-[#f87171]" : "border-[#d1d5db]"}`}
      >
        <span
          className={`min-w-0 truncate ${selected ? "" : "text-[#9ca3af]"}`}
        >
          {selected ? selected.displayName : placeholder}
        </span>
        <svg
          className={`h-4 w-4 shrink-0 text-[#6b7280] transition-transform ${
            open ? "rotate-180" : ""
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {open ? (
        <div className="request-select-panel absolute start-0 top-full z-[1001] mt-0 flex max-h-[280px] w-full flex-col overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-lg">
          <div className="space-y-2 border-b border-[#f3f4f6] p-2">
            <div className="relative">
              <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[#9ca3af]">
                <HiMiniMagnifyingGlass className="h-4 w-4" />
              </span>
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={formatMessage({
                  id: "receiptVouchers.form.searchClient",
                })}
                className="h-8 w-full rounded-lg border border-[#D1D5DB] bg-white ps-9 pe-3 text-sm text-[#374151] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none placeholder:text-[#9ca3af] focus:border-[#060606] focus:bg-white focus:shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]"
                aria-label={formatMessage({
                  id: "receiptVouchers.form.searchClient",
                })}
              />
            </div>
          </div>
          <ul role="listbox" className="overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-4 py-3 text-sm text-[#6B7280]">
                {formatMessage({ id: "receiptVouchers.form.noClients" })}
              </li>
            ) : (
              filtered.map((client) => {
                const badge = clientBadgeStatus(
                  client.statusKey,
                  client.statusLabel,
                );
                return (
                  <li key={client.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={String(client.id) === value}
                      className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-start hover:bg-[#f3f4f6] ${
                        String(client.id) === value ? "bg-[#f3f4f6]" : ""
                      }`}
                      onClick={() => {
                        onChange(String(client.id));
                        setOpen(false);
                        setSearch("");
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-normal text-[#111827]">
                          {[client.title, client.firstName, client.lastName]
                            .filter(Boolean)
                            .join(" ") || client.displayName}
                        </p>
                      </div>
                      <StatusBadge
                        status={badge}
                        showCircleOnly
                        label={client.statusLabel || badge}
                      />
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
