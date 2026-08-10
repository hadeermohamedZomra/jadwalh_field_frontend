/**
 * Colored extension badge for non-image attachments (PDF, Excel, etc.) — matches FileUpload / note modal styling.
 */

export function isAttachmentImage(fileName: string, url?: string): boolean {
  const name = fileName.toLowerCase();
  const path = url?.split("?")[0]?.toLowerCase() ?? "";
  return (
    /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(name) ||
    /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(path)
  );
}

export function getAttachmentTypeStyle(fileName: string): { bg: string; color: string } {
  if (/\.pdf$/i.test(fileName)) return { bg: "#FEE2E2", color: "#DC2626" };
  if (/\.xlsx?$/i.test(fileName)) return { bg: "#D1FAE5", color: "#059669" };
  return { bg: "#E5E7EB", color: "#6B7280" };
}

export function getAttachmentExtensionLabel(fileName: string): string {
  const ext = (fileName.split(".").pop() ?? "").trim().toUpperCase();
  return ext.length > 0 ? ext : "FILE";
}

export interface AttachmentTypeBadgeProps {
  fileName: string;
  /** Tailwind classes for size/typography (default matches FileUpload row: 56px, text-xs). */
  className?: string;
}

export function AttachmentTypeBadge({ fileName, className }: AttachmentTypeBadgeProps) {
  const { bg, color } = getAttachmentTypeStyle(fileName);
  const label = getAttachmentExtensionLabel(fileName);
  return (
    <div
      className={`shrink-0 flex items-center justify-center rounded-md font-bold ${className ?? "w-14 h-14 text-xs"}`}
      style={{ backgroundColor: bg, color }}
    >
      {label}
    </div>
  );
}
