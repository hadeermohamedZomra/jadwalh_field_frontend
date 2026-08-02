import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useIntl } from "react-intl";
import { FiInfo } from "react-icons/fi";
import type { FormBuilderPaletteItem } from "./form-builder-catalog";
import { paletteDragId } from "./form-builder-dnd";
import type { FormBuilderAddQuestionPayload } from "./form-builder-dnd";

interface FormBuilderPaletteItemRowProps {
  item: FormBuilderPaletteItem;
  variant?: "default" | "action";
  disabled?: boolean;
  onClickAdd?: (payload: FormBuilderAddQuestionPayload) => void;
}

function PaletteItemContent({
  item,
  variant = "default",
}: {
  item: FormBuilderPaletteItem;
  variant?: "default" | "action";
}) {
  const intl = useIntl();
  const Icon = item.icon;
  const label = intl.formatMessage({ id: item.labelKey });
  const infoText =
    item.descriptionKey && item.showInfo
      ? intl.formatMessage({ id: item.descriptionKey })
      : undefined;
  const isAction = variant === "action";

  return (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]">
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex flex-1 items-center gap-1.5">
        <span className="font-medium text-[#111827]">{label}</span>
        {infoText ? (
          <span
            className="inline-flex shrink-0 text-[#374151]"
            title={infoText}
            aria-label={infoText}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <FiInfo size={14} />
          </span>
        ) : null}
      </span>
    </>
  );
}
// isAction ? "text-[#9CA3AF]" :
export function PaletteDragPreview({ item }: { item: FormBuilderPaletteItem }) {
  const isAction = item.category === "action";
  return (
    <div
      className={`flex items-center gap-3 rounded-lg border border-[#E5E7EB] bg-white px-2 py-2 text-sm shadow-md text-[#374151]
      }`}
    >
      <PaletteItemContent item={item} variant={isAction ? "action" : "default"} />
    </div>
  );
}

export function FormBuilderPaletteItemRow({
  item,
  variant = "default",
  disabled = false,
  onClickAdd,
}: FormBuilderPaletteItemRowProps) {
  const dragId = paletteDragId(item.category, item.type);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: dragId,
    data: { category: item.category, type: item.type },
    disabled,
  });

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;
  const isAction = variant === "action";

  return (
    <li ref={setNodeRef} style={style} className={isDragging ? "opacity-40" : undefined}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          onClickAdd?.({ category: item.category, type: item.type });
        }}
        className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm text-start transition-colors touch-none ${
          disabled
            ? "cursor-not-allowed text-[#9CA3AF] opacity-60"
            : "text-[#374151] hover:bg-[#F3F4F6] cursor-grab active:cursor-grabbing"
        }`}
        {...(disabled ? {} : { ...listeners, ...attributes })}
      >
        <PaletteItemContent item={item} variant={variant} />
      </button>
    </li>
  );
}
