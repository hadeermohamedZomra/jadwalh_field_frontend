import { useRef, useState, useCallback, useEffect } from "react";
import { HiOutlineTrash, HiArrowPath, HiXMark } from "react-icons/hi2";
import { useIntl } from "react-intl";
import { AttachmentTypeBadge } from "./AttachmentTypeBadge";

// ── Public types ──────────────────────────────────────────────────────────────

export interface UploadedFile {
  id: string;
  url: string;
  name: string;
  size: string | number;
  /** Present in deferred-upload pattern — caller revokes the object URL */
  file?: File;
  /** Set by the parent during submit-time upload to show a real progress bar */
  uploadStatus?: "uploading" | "error";
  uploadProgress?: number;
}

/** @deprecated Use UploadedFile */
export type UploadedImage = UploadedFile;

export type AllowedFileType = "image" | "pdf" | "excel";

const ALL_TYPES: AllowedFileType[] = ["image", "pdf", "excel"];

export interface FileUploadProps {
  title?: string;
  maxFiles?: number;
  /** Max file size in bytes — defaults to 2 MB */
  maxFileSize?: number;
  /** Which file types to accept — defaults to all (image, pdf, excel) */
  allowedTypes?: AllowedFileType[];
  value: UploadedFile[];
  onChange: (files: UploadedFile[]) => void;
  /**
   * Called to upload one file.  If omitted, creates an object URL immediately
   * (deferred / collect-and-upload-later pattern).
   */
  onUpload?: (
    file: File,
    onProgress: (percent: number) => void,
  ) => Promise<{ id: string; url: string; file?: File }>;
  /** Called when a thumbnail/preview is clicked — receives index in `value` */
  onPreviewImage?: (index: number) => void;
  readOnly?: boolean;
  className?: string;
  /** Optional class for the drop zone wrapper (e.g. for custom dashed border). When set, replaces default border. */
  dropZoneClassName?: string;
  /** Min/fixed height classes for the browse + drop area (default `min-h-[110px]`). */
  dropZoneMinHeightClassName?: string;
  /** When true, hide the browse/drop zone when value.length >= maxFiles (e.g. single image already set). */
  hideBrowseWhenFull?: boolean;
  /**
   * When true and `image` is in `allowedTypes`, only filenames with a known image extension are accepted
   * (not generic `image/*` MIME). Use for product images where extension must match.
   */
  imageExtensionOnly?: boolean;
  /** Replaces default `fileUpload.browse` label (e.g. product modal: "Upload image"). */
  browseLabel?: string;
  /** Replaces default `fileUpload.dropLabel` (e.g. "Or drop files here"). */
  dropLabel?: string;
  /** Helper text shown inside the drop zone (e.g. "Max 50 MB per file"). */
  maxFileSizeLabel?: string;
  /** Replaces default `fileUpload.maxFilesReached` when `maxFiles` is hit. */
  maxFilesReachedMessage?: string;
  /** Replaces default `fileUpload.fileTooLarge` for rejected oversized files. */
  fileTooLargeMessage?: string;
  /** When set, accept any file except those whose names end with these extensions (e.g. `.exe`). */
  blockedExtensions?: string[];
  /** Replaces default blocked-extension feedback message. */
  blockedFileMessage?: string;
  /** Combined size limit for all confirmed + in-flight files (bytes). */
  maxTotalSize?: number;
  /** Replaces default message when `maxTotalSize` would be exceeded. */
  maxTotalSizeMessage?: string;
  /** Disables browse, drop, and remove actions. */
  disabled?: boolean;
  /** Locks drop-zone layout direction (LTR left / RTL right), independent of app locale. */
  contentDir?: "ltr" | "rtl";
  /** When true, hides the "n/max" file counter in the header. */
  hideFileCount?: boolean;
}

// ── Internal ──────────────────────────────────────────────────────────────────

interface InFlightFile {
  localId: string;
  file: File;
  progress: number;
  /** Object URL for image preview during upload */
  previewUrl?: string;
  error?: boolean;
  done?: boolean;
}

interface RejectedFile {
  localId: string;
  file: File;
  reason: string;
  previewUrl?: string;
}

type FeedbackKind = "error" | "success";

interface Feedback {
  kind: FeedbackKind;
  text: string;
}

const DEFAULT_MAX_FILE_SIZE = 2 * 1024 * 1024;

function formatSize(size: string | number): string {
  if (typeof size === "string") return size;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

/** Allowed image extensions for product uploads (`imageExtensionOnly`). */
const IMAGE_EXTENSION_PATTERN = /\.(jpe?g|png|gif|webp|bmp|svg)$/i;

function hasImageExtension(file: File): boolean {
  return IMAGE_EXTENSION_PATTERN.test(file.name);
}

function isImageFile(file: File): boolean {
  return file.type.startsWith("image/") || hasImageExtension(file);
}

function isBlockedExtension(file: File, blockedExtensions: string[]): boolean {
  const name = file.name.trim().toLowerCase();
  return blockedExtensions.some((ext) =>
    name.endsWith(ext.trim().toLowerCase()),
  );
}

function uploadedFileBytes(file: UploadedFile): number {
  if (typeof file.size === "number") return file.size;
  return file.file?.size ?? 0;
}

function isAllowedFile(
  file: File,
  types: AllowedFileType[],
  imageExtensionOnly?: boolean,
): boolean {
  if (types.includes("image")) {
    const imageOk = imageExtensionOnly
      ? hasImageExtension(file)
      : isImageFile(file);
    if (imageOk) return true;
  }
  if (
    types.includes("pdf") &&
    (file.type === "application/pdf" || /\.pdf$/i.test(file.name))
  )
    return true;
  if (
    types.includes("excel") &&
    (file.type === "application/vnd.ms-excel" ||
      file.type ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      /\.xlsx?$/i.test(file.name))
  )
    return true;
  return false;
}

function buildAcceptString(
  types: AllowedFileType[],
  imageExtensionOnly?: boolean,
): string {
  const parts: string[] = [];
  if (types.includes("image")) {
    if (imageExtensionOnly) {
      parts.push(".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg");
    } else {
      parts.push("image/*");
    }
  }
  if (types.includes("pdf")) parts.push("application/pdf", ".pdf");
  if (types.includes("excel"))
    parts.push(
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ".xlsx",
      ".xls",
    );
  return parts.join(",");
}

let _counter = 0;
function nextId() {
  return `local-${++_counter}`;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function FileUpload({
  title,
  maxFiles,
  maxFileSize = DEFAULT_MAX_FILE_SIZE,
  allowedTypes = ALL_TYPES,
  value,
  onChange,
  onUpload,
  onPreviewImage,
  readOnly = false,
  className = "",
  dropZoneClassName,
  dropZoneMinHeightClassName = "min-h-[110px]",
  hideBrowseWhenFull = false,
  imageExtensionOnly = false,
  browseLabel,
  dropLabel,
  maxFileSizeLabel,
  maxFilesReachedMessage,
  fileTooLargeMessage,
  blockedExtensions,
  blockedFileMessage,
  maxTotalSize,
  maxTotalSizeMessage,
  disabled = false,
  contentDir,
  hideFileCount = false,
}: FileUploadProps) {
  const intl = useIntl();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [inFlight, setInFlight] = useState<InFlightFile[]>([]);
  const [rejected, setRejected] = useState<RejectedFile[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const upload = onUpload ?? null;

  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  // Revoke preview URLs created for in-flight image items
  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const removeRejected = useCallback((localId: string) => {
    setRejected((prev) => {
      const item = prev.find((f) => f.localId === localId);
      if (item?.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter(
          (u) => u !== item.previewUrl,
        );
      }
      return prev.filter((f) => f.localId !== localId);
    });
  }, []);

  const removeRejectedRef = useRef(removeRejected)
  useEffect(() => {
    removeRejectedRef.current = removeRejected
  }, [removeRejected])

  const removeInFlight = useCallback((localId: string) => {
    setInFlight((prev) => {
      const item = prev.find((f) => f.localId === localId);
      if (item?.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter(
          (u) => u !== item.previewUrl,
        );
      }
      return prev.filter((f) => f.localId !== localId);
    });
  }, []);

  const removeInFlightRef = useRef(removeInFlight)
  useEffect(() => {
    removeInFlightRef.current = removeInFlight
  }, [removeInFlight])

  const runSingleUpload = useCallback(
    (entry: InFlightFile, onSuccess: (newFile: UploadedFile) => void) => {
      const setProgress = (percent: number) =>
        setInFlight((prev) =>
          prev.map((f) =>
            f.localId === entry.localId
              ? { ...f, progress: percent, error: false }
              : f,
          ),
        );

      upload!(entry.file, setProgress)
        .then((result) => {
          const newFile: UploadedFile = {
            id: result.id,
            url: result.url,
            name: entry.file.name,
            size: entry.file.size,
            file: result.file,
          };
          // First reach 100%, then show success text, then move to confirmed list
          setInFlight((prev) =>
            prev.map((f) =>
              f.localId === entry.localId ? { ...f, progress: 100 } : f,
            ),
          );
          setTimeout(() => {
            setInFlight((prev) =>
              prev.map((f) =>
                f.localId === entry.localId ? { ...f, done: true } : f,
              ),
            );
            setTimeout(() => {
              removeInFlight(entry.localId);
              onSuccess(newFile);
            }, 800);
          }, 400);
        })
        .catch(() => {
          setInFlight((prev) =>
            prev.map((f) =>
              f.localId === entry.localId
                ? { ...f, progress: 0, error: true }
                : f,
            ),
          );
        });
    },
    [upload, removeInFlight],
  );

  const startUpload = useCallback(
    (files: File[]) => {
      setFeedback(null);

      const totalExisting = value.length + inFlight.length;
      if (maxFiles != null && totalExisting >= maxFiles) {
        setFeedback({
          kind: "error",
          text:
            maxFilesReachedMessage ??
            intl.formatMessage(
              { id: "fileUpload.maxFilesReached" },
              { count: maxFiles },
            ),
        });
        return;
      }

      const useBlockedExtensions = (blockedExtensions?.length ?? 0) > 0;
      const existingTotalBytes =
        value.reduce((sum, item) => sum + uploadedFileBytes(item), 0) +
        inFlight.reduce((sum, item) => sum + item.file.size, 0);

      // Validate each file — oversized files are shown inline, invalid types are global
      const validFiles: File[] = [];
      const oversizedFiles: File[] = [];
      let nextTotalBytes = existingTotalBytes;
      for (const file of files) {
        if (useBlockedExtensions) {
          if (isBlockedExtension(file, blockedExtensions!)) {
            setFeedback({
              kind: "error",
              text:
                blockedFileMessage ??
                intl.formatMessage({ id: "fileUpload.invalidType" }),
            });
            return;
          }
        } else if (!isAllowedFile(file, allowedTypes, imageExtensionOnly)) {
          setFeedback({
            kind: "error",
            text: intl.formatMessage({
              id: imageExtensionOnly
                ? "fileUpload.invalidImageExtension"
                : "fileUpload.invalidType",
            }),
          });
          return;
        }

        if (maxTotalSize != null && nextTotalBytes + file.size > maxTotalSize) {
          setFeedback({
            kind: "error",
            text:
              maxTotalSizeMessage ??
              intl.formatMessage({ id: "fileUpload.fileTooLarge" }),
          });
          return;
        }

        if (file.size > maxFileSize) {
          oversizedFiles.push(file);
        } else {
          validFiles.push(file);
          nextTotalBytes += file.size;
        }
      }

      if (oversizedFiles.length > 0) {
        const newRejected: RejectedFile[] = oversizedFiles.map((file) => {
          const previewUrl = (
            imageExtensionOnly ? hasImageExtension(file) : isImageFile(file)
          )
            ? URL.createObjectURL(file)
            : undefined;
          if (previewUrl) previewUrlsRef.current.push(previewUrl);
          return {
            localId: nextId(),
            file,
            reason:
              fileTooLargeMessage ??
              intl.formatMessage({ id: "fileUpload.fileTooLarge" }),
            previewUrl,
          };
        });
        setRejected((prev) => [...prev, ...newRejected]);
      }

      const allowed =
        maxFiles != null
          ? validFiles.slice(0, maxFiles - totalExisting)
          : validFiles;

      if (allowed.length === 0) return;

      // Deferred pattern: no onUpload — add files directly as UploadedFiles
      if (!upload) {
        const newFiles: UploadedFile[] = allowed.map((file) => ({
          id: nextId(),
          url: URL.createObjectURL(file),
          name: file.name,
          size: file.size,
          file,
        }));
        const next = [...valueRef.current, ...newFiles];
        valueRef.current = next;
        onChange(next);
        return;
      }

      // Immediate upload pattern: show in-flight progress bars
      const newEntries: InFlightFile[] = allowed.map((file) => {
        const previewUrl = (
          imageExtensionOnly ? hasImageExtension(file) : isImageFile(file)
        )
          ? URL.createObjectURL(file)
          : undefined;
        if (previewUrl) previewUrlsRef.current.push(previewUrl);
        return { localId: nextId(), file, progress: 0, previewUrl };
      });

      setInFlight((prev) => [...prev, ...newEntries]);

      newEntries.forEach((entry) =>
        runSingleUpload(entry, (newFile) => {
          const next = [...valueRef.current, newFile];
          valueRef.current = next;
          onChange(next);
        }),
      );
    },
    [
      value,
      inFlight,
      maxFiles,
      maxFileSize,
      runSingleUpload,
      intl,
      allowedTypes,
      imageExtensionOnly,
      maxFilesReachedMessage,
      fileTooLargeMessage,
      blockedExtensions,
      blockedFileMessage,
      maxTotalSize,
      maxTotalSizeMessage,
    ],
  );

  const startUploadRef = useRef(startUpload);
  useEffect(() => {
    startUploadRef.current = startUpload;
  }, [startUpload]);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const handleRemoveRef = useRef((id: string) => {
    const filtered = valueRef.current.filter((f) => f.id !== id);
    valueRef.current = filtered;
    onChangeRef.current(filtered);
    setFeedback(null);
  });
  handleRemoveRef.current = (id: string) => {
    const filtered = valueRef.current.filter((f) => f.id !== id);
    valueRef.current = filtered;
    onChangeRef.current(filtered);
    setFeedback(null);
  };

  const handleRetry = useCallback(
    (entry: InFlightFile) => {
      setInFlight((prev) =>
        prev.map((f) =>
          f.localId === entry.localId ? { ...f, progress: 0, error: false } : f,
        ),
      );
      runSingleUpload(entry, (newFile) => {
        const next = [...valueRef.current, newFile];
        valueRef.current = next;
        onChange(next);
      });
    },
    [runSingleUpload, onChange],
  );

  const handleRetryRef = useRef(handleRetry);
  useEffect(() => {
    handleRetryRef.current = handleRetry;
  }, [handleRetry]);

  const totalCount = value.length + inFlight.length;
  const isAtCapacity = maxFiles != null && totalCount >= maxFiles;
  const showDropZone = !hideBrowseWhenFull || !isAtCapacity;
  const useBlockedExtensions = (blockedExtensions?.length ?? 0) > 0;

  const dropZoneContentClasses =
    contentDir === "ltr"
      ? {
          zone: "file-upload-drop-zone file-upload-drop-zone--ltr items-start justify-start w-full [direction:ltr]",
          row: "file-upload-browse-row file-upload-browse-row--ltr justify-start w-full [direction:ltr]",
          text: "text-left",
        }
      : contentDir === "rtl"
        ? {
            zone: "file-upload-drop-zone file-upload-drop-zone--rtl items-end justify-start w-full [direction:rtl]",
            row: "file-upload-browse-row file-upload-browse-row--rtl justify-start w-full [direction:rtl]",
            text: "text-right",
          }
        : {
            zone: "items-center justify-center",
            row: "justify-center sm:justify-start",
            text: "",
          };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    startUpload(Array.from(e.dataTransfer.files));
  };

  // ── Read-only / view mode ────────────────────────────────────────────────
  if (readOnly) {
    return (
      <div className={`flex flex-col gap-2 ${className}`}>
        {(title != null || maxFiles != null) && (
          <div className="flex items-center justify-between">
            {title && (
              <span className="text-sm font-medium text-label">{title}</span>
            )}
            {maxFiles != null && !hideFileCount && (
              <span className="text-sm text-[#6B7280]">
                {value.length}/{maxFiles}
              </span>
            )}
          </div>
        )}
        {value.length === 0 ? (
          <p className="text-sm text-[#9CA3AF]">No files</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {value.map((f, index) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onPreviewImage?.(index)}
                className="relative aspect-square rounded-lg overflow-hidden border border-[#E5E7EB] bg-[#F9FAFB] cursor-zoom-in focus:outline-none group"
                aria-label={f.name}
              >
                {(f.file && isImageFile(f.file)) ||
                /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(f.name) ? (
                  <img
                    src={f.url}
                    alt={f.name}
                    className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <AttachmentTypeBadge
                    fileName={f.name}
                    className="w-full h-full text-sm"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── Upload mode ──────────────────────────────────────────────────────────
  return (
    <div
      className={`flex flex-col gap-0 ${className}`}
      dir={contentDir ?? undefined}
    >
      {/* Header */}
      {(title != null || maxFiles != null) && (
        <div className="flex items-center justify-between mb-2">
          {title && (
            <span className="text-sm font-medium text-label">{title}</span>
          )}
          {maxFiles != null && !hideFileCount && (
            <span className="text-sm text-[#6B7280]">
              {totalCount}/{maxFiles}
            </span>
          )}
        </div>
      )}

      <div
        className={`rounded-lg overflow-hidden ${dropZoneClassName ?? "border border-dashed border-[#D1D5DB]"}`}
      >
        {/* Drop zone — hidden when hideBrowseWhenFull and at capacity */}
        {showDropZone && (
          <div
            className={`${dropZoneMinHeightClassName} box-border px-4 py-4 flex flex-col gap-2 transition-colors ${dropZoneContentClasses.zone} ${
              isDragging ? "bg-indigo-50" : "bg-white"
            } ${disabled ? "pointer-events-none opacity-60" : ""}`}
            dir={contentDir ?? undefined}
            onDragOver={(e) => {
              if (disabled) return;
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              if (disabled) return;
              handleDrop(e);
            }}
          >
            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${dropZoneContentClasses.row}`}
            >
              <label
                className={`relative inline-flex h-[38px] min-h-[38px] items-center justify-center whitespace-nowrap rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm font-medium text-label transition-colors hover:bg-[#F9FAFB] cursor-pointer ${maxFiles && inFlight.length + value.length >= maxFiles ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {browseLabel ?? intl.formatMessage({ id: "fileUpload.browse" })}
                <input
                  ref={(el) => {
                    inputRef.current = el;
                    if (el) {
                      el.addEventListener("change", (e) => {
                        const target = e.target as HTMLInputElement;
                        if (target.files && target.files.length > 0) {
                          startUploadRef.current(Array.from(target.files));
                          target.value = "";
                        }
                      });
                    }
                  }}
                  type="file"
                  accept={
                    useBlockedExtensions
                      ? undefined
                      : buildAcceptString(allowedTypes, imageExtensionOnly)
                  }
                  multiple={maxFiles !== 1}
                  title=""
                  disabled={
                    disabled ||
                    (maxFiles && inFlight.length + value.length >= maxFiles
                      ? true
                      : false)
                  }
                  className="absolute inset-0 opacity-0 cursor-pointer pointer-events-none"
                />
              </label>
              <span className={`text-sm text-[#6B7280] ${dropZoneContentClasses.text}`}>
                {dropLabel ??
                  intl.formatMessage({ id: "fileUpload.dropLabel" })}
              </span>
            </div>
            {maxFileSizeLabel && (
              <p className={`text-xs text-[#9CA3AF] ${dropZoneContentClasses.text}`}>
                {maxFileSizeLabel}
              </p>
            )}
            {maxFiles && inFlight.length + value.length >= maxFiles && (
              <p className={`text-xs text-red-500 ${dropZoneContentClasses.text}`}>
                {intl.formatMessage(
                  { id: "fileUpload.maxFilesReached" },
                  { count: maxFiles },
                )}
              </p>
            )}
            {feedback && feedback.kind === "error" && (
              <p className={`text-xs text-red-500 ${dropZoneContentClasses.text}`}>
                {feedback.text}
              </p>
            )}
          </div>
        )}

        {/* Confirmed + uploading items from value */}
        {value.map((item, index) => {
          const isImg =
            /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(item.name) ||
            (item.file && isImageFile(item.file));
          const isUploading =
            item.uploadStatus === "uploading" &&
            (item.uploadProgress ?? 0) < 100;
          const isUploadDone =
            item.uploadStatus === "uploading" &&
            (item.uploadProgress ?? 0) >= 100;
          const isUploadError = item.uploadStatus === "error";
          return (
            <div key={item.id} className="border-t border-[#E5E7EB] px-4 py-3">
              <div className="flex items-center gap-3">
                {/* Thumbnail / type badge */}
                {item.url && isImg ? (
                  <button
                    type="button"
                    onClick={() => !isUploading && onPreviewImage?.(index)}
                    className="shrink-0 w-14 h-14 rounded border border-[#E5E7EB] overflow-hidden bg-[#F9FAFB] cursor-zoom-in focus:outline-none"
                    aria-label="Preview"
                  >
                    <img
                      src={item.url}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ) : (
                  <AttachmentTypeBadge
                    fileName={item.file?.name ?? item.name}
                  />
                )}

                {/* Info + progress/error */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-normal text-foreground truncate">
                    {item.name}
                  </p>
                  <p className="text-sm text-[#6B7280] mt-0.5">
                    {formatSize(item.size)}
                  </p>
                  {isUploading && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1 bg-[#E5E7EB] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#060606] rounded-full transition-all duration-300"
                          style={{
                            width: `${item.uploadProgress ?? 0}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm text-[#6B7280] shrink-0 w-8 text-right">
                        {item.uploadProgress ?? 0}%
                      </span>
                    </div>
                  )}
                  {isUploadDone && (
                    <p className="text-sm text-green-600 mt-1">
                      {intl.formatMessage({
                        id: "fileUpload.uploadSuccess",
                      })}
                    </p>
                  )}
                  {isUploadError && (
                    <p className="text-sm text-red-500 mt-1">
                      {intl.formatMessage({
                        id: "fileUpload.uploadFailed",
                      })}
                    </p>
                  )}
                </div>

                {/* Remove — native click listener needed because Syncfusion Dialog renders outside React root */}
                {!isUploading && !isUploadDone && !disabled && (
                  <button
                    type="button"
                    ref={(el) => {
                      if (!el) return;
                      const id = item.id;
                      el.onclick = (e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleRemoveRef.current(id);
                      };
                    }}
                    className="p-1 text-[#6B7280] hover:text-red-500 bg-transparent border-none cursor-pointer transition-colors shrink-0"
                    aria-label="Remove file"
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Rejected (oversized) items */}
        {rejected.map((item) => (
          <div
            key={item.localId}
            className="border-t border-[#E5E7EB] px-4 py-3"
          >
            <div className="flex items-center gap-3">
              {item.previewUrl ? (
                <div className="shrink-0 w-14 h-14 rounded border border-[#E5E7EB] overflow-hidden bg-[#F9FAFB] opacity-50">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <AttachmentTypeBadge fileName={item.file.name} />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-normal text-[#111827] truncate">
                  {item.file.name}
                </p>
                <p className="text-sm text-[#6B7280] mt-0.5">
                  {formatSize(item.file.size)}
                </p>
                <p className="text-sm text-red-500 mt-1">{item.reason}</p>
              </div>
              <button
                type="button"
                ref={(el) => {
                  if (!el) return
                  const localId = item.localId
                  el.onclick = (e) => {
                    e.stopPropagation()
                    e.preventDefault()
                    removeRejectedRef.current(localId)
                  }
                }}
                className="p-1 text-[#6B7280] hover:text-red-500 bg-transparent border-none cursor-pointer transition-colors shrink-0"
                aria-label="Dismiss"
              >
                <HiXMark className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {/* In-flight items */}
        {inFlight.map((item) => (
          <div
            key={item.localId}
            className="border-t border-[#E5E7EB] px-4 py-3"
          >
            <div className="flex items-center gap-3">
              {/* Thumbnail / type badge */}
              {item.previewUrl ? (
                <div className="shrink-0 w-14 h-14 rounded border border-[#E5E7EB] overflow-hidden bg-[#F9FAFB]">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <AttachmentTypeBadge fileName={item.file.name} />
              )}

              {/* Info + progress / done / error */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-normal text-[#111827] truncate">
                  {item.file.name}
                </p>
                <p className="text-sm text-[#6B7280] mt-0.5">
                  {formatSize(item.file.size)}
                </p>
                {item.done ? (
                  <p className="text-sm text-green-600 mt-1">
                    {intl.formatMessage({ id: "fileUpload.uploadSuccess" })}
                  </p>
                ) : item.error ? (
                  <p className="text-sm text-red-500 mt-1">
                    {intl.formatMessage({ id: "fileUpload.uploadFailed" })}
                  </p>
                ) : (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-1 bg-[#E5E7EB] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#060606] rounded-full transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <span className="text-sm text-[#6B7280] shrink-0 w-8 text-right">
                      {item.progress}%
                    </span>
                  </div>
                )}
              </div>

              {/* Actions: retry + remove on error, nothing while uploading or done */}
              {item.error && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    ref={(el) => {
                      if (!el) return
                      const entry = item
                      el.onclick = (e) => {
                        e.stopPropagation()
                        e.preventDefault()
                        handleRetryRef.current(entry)
                      }
                    }}
                    className="p-1 text-[#6B7280] hover:text-foreground bg-transparent border-none cursor-pointer transition-colors"
                    aria-label="Retry upload"
                  >
                    <HiArrowPath className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    ref={(el) => {
                      if (!el) return
                      const localId = item.localId
                      el.onclick = (e) => {
                        e.stopPropagation()
                        e.preventDefault()
                        removeInFlightRef.current(localId)
                      }
                    }}
                    className="p-1 text-[#6B7280] hover:text-red-500 bg-transparent border-none cursor-pointer transition-colors"
                    aria-label="Remove file"
                  >
                    <HiXMark className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
