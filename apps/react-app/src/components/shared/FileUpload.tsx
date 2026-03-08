import { useRef, useState, useCallback, useEffect } from 'react'
import { HiOutlineTrash } from 'react-icons/hi2'
import { useIntl } from 'react-intl'

// ── Public types ──────────────────────────────────────────────────────────────

export interface UploadedFile {
  id: string
  url: string
  name: string
  size: number
  /** Present in deferred-upload pattern — caller revokes the object URL */
  file?: File
}

/** @deprecated Use UploadedFile */
export type UploadedImage = UploadedFile

export type AllowedFileType = 'image' | 'pdf' | 'excel'

const ALL_TYPES: AllowedFileType[] = ['image', 'pdf', 'excel']

export interface FileUploadProps {
  title?: string
  maxFiles?: number
  /** Max file size in bytes — defaults to 2 MB */
  maxFileSize?: number
  /** Which file types to accept — defaults to all (image, pdf, excel) */
  allowedTypes?: AllowedFileType[]
  value: UploadedFile[]
  onChange: (files: UploadedFile[]) => void
  /**
   * Called to upload one file.  If omitted, creates an object URL immediately
   * (deferred / collect-and-upload-later pattern).
   */
  onUpload?: (
    file: File,
    onProgress: (percent: number) => void
  ) => Promise<{ id: string; url: string; file?: File }>
  /** Called when a thumbnail/preview is clicked — receives index in `value` */
  onPreviewImage?: (index: number) => void
  readOnly?: boolean
  className?: string
}

// ── Internal ──────────────────────────────────────────────────────────────────

interface InFlightFile {
  localId: string
  file: File
  progress: number
  /** Object URL for image preview during upload */
  previewUrl?: string
}

type FeedbackKind = 'error' | 'success'

interface Feedback {
  kind: FeedbackKind
  text: string
}

const DEFAULT_MAX_FILE_SIZE = 2 * 1024 * 1024

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function isImageFile(file: File): boolean {
  return file.type.startsWith('image/') || /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(file.name)
}

function isAllowedFile(file: File, types: AllowedFileType[]): boolean {
  if (types.includes('image') && isImageFile(file)) return true
  if (types.includes('pdf') && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)))
    return true
  if (
    types.includes('excel') &&
    (file.type === 'application/vnd.ms-excel' ||
      file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      /\.xlsx?$/i.test(file.name))
  )
    return true
  return false
}

function buildAcceptString(types: AllowedFileType[]): string {
  const parts: string[] = []
  if (types.includes('image')) parts.push('image/*')
  if (types.includes('pdf')) parts.push('application/pdf', '.pdf')
  if (types.includes('excel'))
    parts.push(
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.xlsx',
      '.xls'
    )
  return parts.join(',')
}

function getExtLabel(file: File): string {
  return (file.name.split('.').pop() ?? '').toUpperCase()
}

function getTypeBadgeStyle(file: File): { bg: string; color: string } {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))
    return { bg: '#FEE2E2', color: '#DC2626' }
  if (/vnd\.ms-excel|openxmlformats.*spreadsheet|\.xlsx?$/i.test(file.type + file.name))
    return { bg: '#D1FAE5', color: '#059669' }
  return { bg: '#E5E7EB', color: '#6B7280' }
}

let _counter = 0
function nextId() {
  return `local-${++_counter}`
}

function defaultLocalUpload(
  file: File,
  _onProgress: (n: number) => void
): Promise<{ id: string; url: string; file: File }> {
  return Promise.resolve({ id: nextId(), url: URL.createObjectURL(file), file })
}

// ── File type badge (for non-images) ─────────────────────────────────────────

function FileTypeBadge({ file }: { file: File }) {
  const { bg, color } = getTypeBadgeStyle(file)
  return (
    <div
      className="shrink-0 w-14 h-14 rounded border border-[#E5E7EB] flex items-center justify-center text-xs font-bold"
      style={{ backgroundColor: bg, color }}
    >
      {getExtLabel(file)}
    </div>
  )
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
  className = '',
}: FileUploadProps) {
  const intl = useIntl()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [inFlight, setInFlight] = useState<InFlightFile[]>([])
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const previewUrlsRef = useRef<string[]>([])

  const upload = onUpload ?? defaultLocalUpload

  // Revoke preview URLs created for in-flight image items
  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [])

  const removeInFlight = useCallback((localId: string) => {
    setInFlight((prev) => {
      const item = prev.find((f) => f.localId === localId)
      if (item?.previewUrl) {
        URL.revokeObjectURL(item.previewUrl)
        previewUrlsRef.current = previewUrlsRef.current.filter((u) => u !== item.previewUrl)
      }
      return prev.filter((f) => f.localId !== localId)
    })
  }, [])

  const runUpload = useCallback(
    (entry: InFlightFile, currentValue: UploadedFile[]) => {
      const setProgress = (percent: number) =>
        setInFlight((prev) =>
          prev.map((f) => (f.localId === entry.localId ? { ...f, progress: percent } : f))
        )

      upload(entry.file, setProgress)
        .then((result) => {
          removeInFlight(entry.localId)
          onChange([
            ...currentValue,
            {
              id: result.id,
              url: result.url,
              name: entry.file.name,
              size: entry.file.size,
              file: result.file,
            },
          ])
          setFeedback({
            kind: 'success',
            text: intl.formatMessage({ id: 'fileUpload.uploadSuccess' }),
          })
        })
        .catch(() => {
          removeInFlight(entry.localId)
          setFeedback({
            kind: 'error',
            text: intl.formatMessage({ id: 'fileUpload.uploadFailed' }),
          })
        })
    },
    [upload, onChange, removeInFlight, intl]
  )

  const startUpload = useCallback(
    (files: File[]) => {
      setFeedback(null)

      const totalExisting = value.length + inFlight.length
      if (maxFiles != null && totalExisting >= maxFiles) {
        setFeedback({
          kind: 'error',
          text: intl.formatMessage({ id: 'fileUpload.maxFilesReached' }),
        })
        return
      }

      // Validate each file
      for (const file of files) {
        if (!isAllowedFile(file, allowedTypes)) {
          setFeedback({
            kind: 'error',
            text: intl.formatMessage({ id: 'fileUpload.invalidType' }),
          })
          return
        }
        if (file.size > maxFileSize) {
          setFeedback({
            kind: 'error',
            text: intl.formatMessage({ id: 'fileUpload.fileTooLarge' }),
          })
          return
        }
      }

      const allowed = maxFiles != null
        ? files.slice(0, maxFiles - totalExisting)
        : files

      if (allowed.length === 0) return

      const newEntries: InFlightFile[] = allowed.map((file) => {
        const previewUrl = isImageFile(file) ? URL.createObjectURL(file) : undefined
        if (previewUrl) previewUrlsRef.current.push(previewUrl)
        return { localId: nextId(), file, progress: 0, previewUrl }
      })

      setInFlight((prev) => [...prev, ...newEntries])
      newEntries.forEach((entry) => runUpload(entry, value))
    },
    [value, inFlight, maxFiles, maxFileSize, runUpload, intl]
  )

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      startUpload(Array.from(e.target.files))
      e.target.value = ''
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    startUpload(Array.from(e.dataTransfer.files))
  }

  const handleRemove = (id: string) => {
    onChange(value.filter((f) => f.id !== id))
    setFeedback(null)
  }

  const totalCount = value.length + inFlight.length

  // ── Read-only / view mode ────────────────────────────────────────────────
  if (readOnly) {
    return (
      <div className={`flex flex-col gap-2 ${className}`}>
        {(title != null || maxFiles != null) && (
          <div className="flex items-center justify-between">
            {title && <span className="text-sm font-medium text-[#111827]">{title}</span>}
            {maxFiles != null && (
              <span className="text-sm text-[#6B7280]">{value.length}/{maxFiles}</span>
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
                {f.file && isImageFile(f.file) || /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(f.name) ? (
                  <img
                    src={f.url}
                    alt={f.name}
                    className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-sm font-bold"
                    style={getTypeBadgeStyle(f as unknown as File)}
                  >
                    {(f.name.split('.').pop() ?? '').toUpperCase()}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ── Upload mode ──────────────────────────────────────────────────────────
  return (
    <div className={`flex flex-col gap-0 ${className}`}>
      {/* Header */}
      {(title != null || maxFiles != null) && (
        <div className="flex items-center justify-between mb-2">
          {title && <span className="text-sm font-medium text-[#111827]">{title}</span>}
          {maxFiles != null && (
            <span className="text-sm text-[#6B7280]">{totalCount}/{maxFiles}</span>
          )}
        </div>
      )}

      <div className="border border-dashed border-[#D1D5DB] rounded-lg overflow-hidden">
        {/* Drop zone */}
        <div
          className={`px-4 py-6 flex items-center justify-center gap-3 transition-colors ${
            isDragging ? 'bg-indigo-50' : 'bg-white'
          }`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="px-4 py-1.5 text-sm font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors cursor-pointer"
          >
            {intl.formatMessage({ id: 'fileUpload.browse' })}
          </button>
          <span className="text-sm text-[#9CA3AF]">
            {intl.formatMessage({ id: 'fileUpload.dropLabel' })}
          </span>
          <input
            ref={inputRef}
            type="file"
            accept={buildAcceptString(allowedTypes)}
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* Feedback message */}
        {feedback && (
          <div
            className={`px-4 py-2 text-xs border-t border-[#E5E7EB] ${
              feedback.kind === 'error' ? 'text-red-500' : 'text-green-600'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Successfully uploaded items */}
        {value.map((item, index) => (
          <div key={item.id} className="border-t border-[#E5E7EB] px-4 py-3">
            <div className="flex items-center gap-3">
              {/* Thumbnail / type badge */}
              {item.url && (/\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(item.name) || (item.file && isImageFile(item.file))) ? (
                <button
                  type="button"
                  onClick={() => onPreviewImage?.(index)}
                  className="shrink-0 w-14 h-14 rounded border border-[#E5E7EB] overflow-hidden bg-[#F9FAFB] cursor-zoom-in focus:outline-none"
                  aria-label="Preview"
                >
                  <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                </button>
              ) : (
                <FileTypeBadge file={item.file ?? ({ name: item.name, type: '' } as File)} />
              )}

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#111827] truncate">{item.name}</p>
                <p className="text-xs text-[#6B7280] mt-0.5">{formatSize(item.size)}</p>
              </div>

              {/* Remove */}
              <button
                type="button"
                onClick={() => handleRemove(item.id)}
                className="p-1 text-[#6B7280] hover:text-red-500 bg-transparent border-none cursor-pointer transition-colors shrink-0"
                aria-label="Remove file"
              >
                <HiOutlineTrash className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {/* In-flight items (uploading only — no action icons) */}
        {inFlight.map((item) => (
          <div key={item.localId} className="border-t border-[#E5E7EB] px-4 py-3">
            <div className="flex items-center gap-3">
              {/* Thumbnail / type badge */}
              {item.previewUrl ? (
                <div className="shrink-0 w-14 h-14 rounded border border-[#E5E7EB] overflow-hidden bg-[#F9FAFB]">
                  <img src={item.previewUrl} alt={item.file.name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <FileTypeBadge file={item.file} />
              )}

              {/* Info + progress */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#111827] truncate">{item.file.name}</p>
                <p className="text-xs text-[#6B7280] mt-0.5">{formatSize(item.file.size)}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-1 bg-[#E5E7EB] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#060606] rounded-full transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                  <span className="text-xs text-[#6B7280] shrink-0 w-8 text-right">
                    {item.progress}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
