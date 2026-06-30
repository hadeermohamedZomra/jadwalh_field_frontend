import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { HiXMark, HiCheck } from "react-icons/hi2";
import { useAnchoredDropdownPosition } from "@jadwalh-field/ui";
import { useGetAllTeamMembers } from "@/services/team-service";
import type { User } from "@/services/types";

const DROPDOWN_Z_INDEX = 9100;

interface AssignFieldProps {
  assignedUserIds: string[];
  onChange: (ids: string[]) => void;
}

function getUserDisplayName(u: User): string {
  const parts = [u.first_name ?? "", u.last_name ?? ""].filter(Boolean);
  return parts.join(" ").trim() || u.name || String(u.id);
}

export function AssignField({ assignedUserIds, onChange }: AssignFieldProps) {
  const { formatMessage } = useIntl();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data: allMembers = [] } = useGetAllTeamMembers();

  const filteredMembers = useMemo(
    () =>
      search.trim()
        ? allMembers.filter((m) =>
            getUserDisplayName(m).toLowerCase().includes(search.trim().toLowerCase()),
          )
        : allMembers,
    [allMembers, search],
  );

  const selectedMembers = useMemo(
    () => allMembers.filter((m) => assignedUserIds.includes(String(m.id))),
    [allMembers, assignedUserIds],
  );

  const hasNoResults = Boolean(search) && filteredMembers.length === 0;
  const showDropdown = isOpen && (filteredMembers.length > 0 || hasNoResults);

  const dropdownRect = useAnchoredDropdownPosition({
    enabled: showDropdown,
    anchorRef,
    deps: [filteredMembers.length, search, assignedUserIds.length],
  });

  const handleOpen = () => {
    setIsOpen(true);
    setSearch("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const toggleMember = (id: string) => {
    if (assignedUserIds.includes(id)) {
      onChange(assignedUserIds.filter((uid) => uid !== id));
    } else {
      onChange([...assignedUserIds, id]);
    }
  };

  const removeMember = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(assignedUserIds.filter((uid) => uid !== id));
  };

  /* Close when interacting outside the field or its portaled dropdown */
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (containerRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [isOpen]);

  return (
    <div className="flex flex-col gap-2" ref={containerRef}>
      {/* Selected chips — always visible */}
      {selectedMembers.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedMembers.map((m) => (
            <span
              key={m.id}
              className="inline-flex h-[30px] items-center gap-1.5 rounded border border-[#E5E7EB] bg-white pl-2.5 pr-1 text-sm text-label shadow-sm"
            >
              {getUserDisplayName(m)}
              <button
                type="button"
                onClick={(e) => removeMember(String(m.id), e)}
                aria-label={formatMessage({ id: "addRequest.clearSelection" })}
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded hover:bg-[#E5E7EB]"
              >
                <HiXMark className="h-3 w-3 text-[#6B7280]" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search input (open state) OR "+ Assign" button (closed state) */}
      {isOpen ? (
        <div className="relative" ref={anchorRef}>
          <input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={formatMessage({ id: "calendar.quickCreate.searchAssignee" })}
            className="w-full rounded border border-[#4F46E5] bg-white px-3 py-2 text-sm text-foreground placeholder-[#9CA3AF] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
          />

          {showDropdown &&
            dropdownRect &&
            createPortal(
              <div
                ref={dropdownRef}
                className="overflow-y-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
                style={{
                  position: "fixed",
                  left: dropdownRect.left,
                  top: dropdownRect.top,
                  width: dropdownRect.width,
                  maxHeight: dropdownRect.maxHeight,
                  zIndex: DROPDOWN_Z_INDEX,
                }}
              >
                {hasNoResults ? (
                  <div className="px-4 py-3 text-sm text-(--color-text-secondary)">
                    {formatMessage({ id: "settings.noResults" })}
                  </div>
                ) : (
                  <>
                    {assignedUserIds.length > 0 && (
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-(--color-text-secondary) hover:bg-[#F3F4F6]"
                        onMouseDown={() => {
                          onChange([]);
                          setSearch("");
                          setIsOpen(false);
                        }}
                      >
                        {formatMessage({ id: "addRequest.clearSelection" })}
                      </button>
                    )}
                    {filteredMembers.map((m) => {
                      const id = String(m.id);
                      const isSelected = assignedUserIds.includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-selected={isSelected}
                          className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-(--color-text-primary) hover:bg-[#F3F4F6]"
                          onMouseDown={() => toggleMember(id)}
                        >
                          {isSelected ? (
                            <HiCheck className="h-4 w-4 shrink-0 text-(--color-text-primary)" />
                          ) : (
                            <span className="h-4 w-4 shrink-0" aria-hidden />
                          )}
                          {getUserDisplayName(m)}
                        </button>
                      );
                    })}
                  </>
                )}
              </div>,
              document.body,
            )}
        </div>
      ) : (
        <button
          type="button"
          onClick={handleOpen}
          className="flex items-center gap-1 rounded px-2 py-1 text-sm font-medium text-label hover:bg-gray-100 transition-colors"
        >
          <span className="text-base leading-none">+</span>
          {formatMessage({ id: "calendar.quickCreate.assign" })}
        </button>
      )}
    </div>
  );
}
