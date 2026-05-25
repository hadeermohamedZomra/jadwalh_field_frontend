import type { IconType } from "react-icons";
import type { IntlShape } from "react-intl";
import type { IntlShape } from "react-intl";

interface ContextMenuAction {
  id: string;
  label: string;
  icon: IconType;
  onClick: () => void;
  separated?: boolean;
}

interface CalendarCellContextMenuProps {
  contextMenu: { date: Date; left: number; top: number } | null;
  contextMenuRef: React.RefObject<HTMLDivElement | null>;
  formatDate: IntlShape["formatDate"];
  formatMessage: IntlShape["formatMessage"];
  contextMenuActions: ContextMenuAction[];
}

export function CalendarCellContextMenu({
  contextMenu,
  contextMenuRef,
  formatDate,
  formatMessage,
  contextMenuActions,
}: CalendarCellContextMenuProps) {
  if (!contextMenu) return null;

  return (
    <div
      ref={contextMenuRef}
      className="calendar-cell-context-menu"
      style={{ left: contextMenu.left, top: contextMenu.top }}
      role="menu"
    >
      <div className="px-4 pb-2 pt-3 text-[14px] font-medium text-[#6B7280]">
        {formatMessage(
          { id: "calendar.context.addToDate" },
          {
            date: formatDate(contextMenu.date, {
              month: "long",
              day: "numeric",
            }),
          },
        )}
      </div>

      {contextMenuActions.map((action) => {
        const Icon = action.icon;

        return (
          <button
            key={action.id}
            type="button"
            className={`calendar-cell-context-menu-item ${
              action.separated ? "calendar-cell-context-menu-item-separated" : ""
            }`}
            onClick={action.onClick}
            role="menuitem"
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden />
            <span>{action.label}</span>
          </button>
        );
      })}
    </div>
  );
}
