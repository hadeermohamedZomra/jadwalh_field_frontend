import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { FieldErrorMessage, Modal } from "@jadwalh-field/ui";
import { HiMiniPlus, HiOutlineDocument } from "react-icons/hi2";
import { HiOutlineDocumentPlus } from "react-icons/hi2";

export const MAX_FILES = 3;
export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export interface RequestNoteImage {
  id: string;
  url: string;
  name: string;
}

export interface RequestNote {
  id: string;
  content: string;
  images?: RequestNoteImage[];
}

export interface NoteFormData {
  content: string;
  newImageItems: Array<{ file: File; url: string }>;
  existingImages: RequestNoteImage[];
}

interface NoteFormValues {
  content: string;
}

interface RejectedFile {
  name: string;
  size: number;
  reason: string;
}

type UploadProgressMap = Record<string, number>;

export interface NoteModalProps {
  isOpen: boolean;
  editNote: RequestNote | null;
  onClose: () => void;
  onSave: (data: NoteFormData, noteId?: string) => void;
}

export default function NoteModal({
  isOpen,
  editNote,
  onClose,
  onSave,
}: NoteModalProps) {
  const intl = useIntl();
  const objectUrlsRef = useRef<string[]>([]);
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [notes, setNotes] = useState<RequestNote[]>([]);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NoteFormValues>({
    defaultValues: { content: "" },
  });

  const [existingImages, setExistingImages] = useState<RequestNoteImage[]>([]);
  const [newImageItems, setNewImageItems] = useState<
    Array<{ file: File; url: string }>
  >([]);
  const [fileError, setFileError] = useState("");
  const [rejectedFiles, setRejectedFiles] = useState<RejectedFile[]>([]);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressMap>({});
  const uploadTimerRef = useRef<number | null>(null);

  //   useEffect(() => {
  //     if (isOpen) {
  //       setIsAddNoteOpen(true);
  //       reset({ content: editNote?.content ?? "" });
  //       setExistingImages(editNote?.images ?? []);
  //       setFileError("");
  //       setRejectedFiles([]);
  //       setUploadProgress({});
  //     } else {
  //       setIsAddNoteOpen(false);
  //       objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
  //       objectUrlsRef.current = [];
  //       setNewImageItems([]);
  //       setRejectedFiles([]);
  //       setUploadProgress({});
  //       if (uploadTimerRef.current) {
  //         window.clearInterval(uploadTimerRef.current);
  //         uploadTimerRef.current = null;
  //       }
  //     }
  //   }, [editNote, isOpen, reset]);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      if (uploadTimerRef.current) {
        window.clearInterval(uploadTimerRef.current);
      }
    };
  }, []);

  const addFiles = (files: File[]) => {
    const nextRejected: RejectedFile[] = [];
    const accepted: Array<{ file: File; url: string }> = [];

    const remainingSlots =
      MAX_FILES - existingImages.length - newImageItems.length;
    let usedSlots = 0;

    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        nextRejected.push({
          name: file.name,
          size: file.size,
          reason: intl.formatMessage({
            id: "client.details.notes.fileSizeLimit",
          }),
        });
        continue;
      }

      if (usedSlots >= remainingSlots) {
        nextRejected.push({
          name: file.name,
          size: file.size,
          reason: intl.formatMessage({
            id: "client.details.notes.filesCountLimit",
          }),
        });
        continue;
      }

      const url = URL.createObjectURL(file);
      objectUrlsRef.current.push(url);
      accepted.push({ file, url });
      usedSlots += 1;
    }

    setFileError(nextRejected.length ? "Some files were rejected." : "");
    setRejectedFiles((prev) => [...prev, ...nextRejected]);
    setNewImageItems((prev) => [...prev, ...accepted]);
    if (accepted.length > 0) {
      const initialProgress: UploadProgressMap = {};
      accepted.forEach((item) => {
        initialProgress[item.url] = 10;
      });
      setUploadProgress((prev) => ({ ...prev, ...initialProgress }));
      startUploadSimulation();
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const removeExistingImage = (id: string) => {
    setExistingImages((prev) => prev.filter((img) => img.id !== id));
    setFileError("");
  };

  const removeRejectedFile = (index: number) => {
    setRejectedFiles((prev) => prev.filter((_, i) => i !== index));
    setFileError("");
  };

  const removeNewImage = (index: number) => {
    setNewImageItems((prev) => {
      const url = prev[index].url;
      URL.revokeObjectURL(url);
      objectUrlsRef.current = objectUrlsRef.current.filter((u) => u !== url);
      return prev.filter((_, i) => i !== index);
    });
    setUploadProgress((prev) => {
      const next = { ...prev };
      const url = newImageItems[index]?.url;
      if (url) delete next[url];
      return next;
    });
    setFileError("");
  };

  const handleSave = handleSubmit((data) => {
    objectUrlsRef.current = [];
    onSave(
      { content: data.content.trim(), newImageItems, existingImages },
      editNote?.id,
    );
  });

  const hasImages =
    existingImages.length > 0 ||
    newImageItems.length > 0 ||
    rejectedFiles.length > 0;

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const handleClearUploads = () => {
    newImageItems.forEach((item) => URL.revokeObjectURL(item.url));
    objectUrlsRef.current = [];
    setNewImageItems([]);
    setRejectedFiles([]);
    setFileError("");
    setUploadProgress({});
    if (uploadTimerRef.current) {
      window.clearInterval(uploadTimerRef.current);
      uploadTimerRef.current = null;
    }
  };

  const startUploadSimulation = () => {
    if (uploadTimerRef.current) return;
    uploadTimerRef.current = window.setInterval(() => {
      let allDone = true;
      setUploadProgress((prev) => {
        const next: UploadProgressMap = { ...prev };
        Object.keys(next).forEach((key) => {
          const current = next[key] ?? 0;
          const updated = Math.min(100, current + 10);
          next[key] = updated;
          if (updated < 100) allDone = false;
        });
        return next;
      });
      if (allDone && uploadTimerRef.current) {
        window.clearInterval(uploadTimerRef.current);
        uploadTimerRef.current = null;
      }
    }, 300);
  };

  const handleUpload = () => {
    if (newImageItems.length === 0) return;
    startUploadSimulation();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        editNote
          ? intl.formatMessage({ id: "client.details.notes.editTitle" })
          : intl.formatMessage({ id: "client.details.notes.addTitle" })
      }
      maxWidth="520px"
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: intl.formatMessage({ id: "client.details.notes.cancel" }),
          },
        },
        {
          click: handleSave,
          buttonModel: {
            isPrimary: true,
            content: intl.formatMessage({ id: "client.details.notes.save" }),
          },
        },
      ]}
    >
      {!isAddNoteOpen && notes.length === 0 && (
        <div className="flex flex-col gap-4 justify-center items-center">
          <HiOutlineDocumentPlus className="w-6 h-6" />
          <p>Visit the property to assess the job before you do the work</p>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsAddNoteOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB]"
          >
            Add Note
          </button>
        </div>
      )}

      {!isAddNoteOpen && notes.length > 0 && (
        <div className="flex flex-col gap-4">
          {notes.map((note) => (
            <div key={note.id}>
              <p>{note.content}</p>
              {note.images && note.images.length > 0 && (
                <div className="flex gap-2 mt-3 flex-wrap">
                  {note.images.map((img) => (
                    <img
                      key={img.id}
                      src={img.url}
                      alt={img.name}
                      className="w-10 h-10 rounded-md object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsAddNoteOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB]"
          >
            <HiMiniPlus className="w-4 h-4" /> Add New Note
          </button>
        </div>
      )}

      {isAddNoteOpen && (
        <form className="flex flex-col gap-4" onSubmit={handleSave}>
          <Controller
            name="content"
            control={control}
            rules={{
              required: intl.formatMessage({
                id: "client.details.notes.required",
              }),
            }}
            render={({ field }) => (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  Leave a note
                </label>
                <textarea
                  {...field}
                  maxLength={500}
                  rows={5}
                  placeholder={intl.formatMessage({
                    id: "client.details.notes.placeholder",
                  })}
                  className={`w-full px-3 py-2 text-sm border rounded-md outline-none resize-y text-[#111827] placeholder:text-[#9CA3AF] transition-colors ${
                    errors.content
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#D1D5DB] focus:border-[#6B7280]"
                  }`}
                />
                <ErrorMessage
                  errors={errors}
                  name="content"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>
            )}
          />

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700">
                Share images of the work to be done
              </label>
              <span className="text-xs text-gray-400">
                {existingImages.length + newImageItems.length}/{MAX_FILES}
              </span>
            </div>

            <div
              className="mt-2 border border-dashed rounded-lg px-4 py-5 text-center border-[#D1D5DB] bg-[#F9FAFB] transition-colors"
              onDragOver={(e: DragEvent) => {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.classList.add(
                  "border-[#4F46E5]",
                  "bg-indigo-50/50",
                );
              }}
              onDragLeave={(e: DragEvent) => {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.classList.remove(
                  "border-[#4F46E5]",
                  "bg-indigo-50/50",
                );
              }}
              onDrop={(e: DragEvent) => {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.classList.remove(
                  "border-[#4F46E5]",
                  "bg-indigo-50/50",
                );
                if (e.dataTransfer.files?.length) {
                  addFiles(Array.from(e.dataTransfer.files));
                }
              }}
            >
              <label className="text-xs font-medium text-[#4F46E5] border border-[#4F46E5] rounded-sm px-3 py-0.5 hover:bg-indigo-50 transition-colors cursor-pointer">
                Browse...
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx,.txt"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
              <span className="ml-2 text-xs text-gray-400">
                or drop files here
              </span>
            </div>

            {fileError && (
              <p className="text-xs text-red-500 mt-1">{fileError}</p>
            )}

            {hasImages && (
              <div className="mt-3 rounded-md border border-gray-100 bg-white">
                {existingImages.map((img) => (
                  <div
                    key={img.id}
                    className="flex items-start justify-between px-3 py-2 border-b border-gray-100 last:border-b-0"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={img.url}
                        alt={img.name}
                        className="h-10 w-10 rounded-md object-cover border border-gray-200"
                      />
                      <div>
                        <div className="text-xs font-medium text-gray-800">
                          {img.name}
                        </div>
                        <div className="text-[11px] text-green-600">
                          Successfully Uploaded
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeExistingImage(img.id)}
                      className="text-xs text-gray-400 hover:text-gray-600"
                    >
                      x
                    </button>
                  </div>
                ))}
                {rejectedFiles.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="flex items-start justify-between px-3 py-2 border-b border-gray-100 last:border-b-0"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-md border border-gray-200 bg-gray-50" />
                      <div>
                        <div className="text-xs font-medium text-gray-800">
                          {file.name}
                        </div>
                        <div className="text-[11px] text-gray-500">
                          {formatFileSize(file.size)}
                        </div>
                        <div className="text-[11px] text-red-600">
                          {file.reason}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <button type="button" className="hover:text-gray-600">
                        retry
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRejectedFile(index)}
                        className="hover:text-gray-600"
                      >
                        x
                      </button>
                    </div>
                  </div>
                ))}
                {newImageItems.map((item, i) => {
                  const progress = uploadProgress[item.url] ?? 0;
                  const isImage = item.file.type.startsWith("image/");
                  return (
                    <div
                      key={item.url}
                      className="border-b border-gray-100 last:border-b-0"
                    >
                      <div className="flex items-start justify-between px-3 py-2">
                        <div className="flex items-start gap-3">
                          {isImage ? (
                            <img
                              src={item.url}
                              alt={item.file.name}
                              className="h-10 w-10 rounded-md object-cover border border-gray-200 flex-shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-md border border-gray-200 bg-gray-50 flex items-center justify-center flex-shrink-0">
                              <HiOutlineDocument className="w-5 h-5 text-gray-500" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium text-gray-800 truncate">
                              {item.file.name}
                            </div>
                            <div className="text-[11px] text-gray-500">
                              {formatFileSize(item.file.size)}
                            </div>
                            {progress === 100 && (
                              <div className="text-[11px] text-green-600">
                                File(s) Successfully Uploaded
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeNewImage(i)}
                          className="text-xs text-gray-400 hover:text-gray-600 flex-shrink-0"
                        >
                          x
                        </button>
                      </div>
                      <div className="px-3 pb-3 pt-1">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 w-full rounded-full bg-gray-200 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#4F46E5] transition-[width] duration-300 min-w-0"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-gray-600 tabular-nums min-w-[2.5rem] text-right">
                            {progress}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {hasImages && (
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  className="rounded-md border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600"
                  onClick={handleClearUploads}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="rounded-md bg-black px-3 py-1 text-xs font-medium text-white"
                  onClick={handleUpload}
                >
                  Upload
                </button>
              </div>
            )}
          </div>

          <div className="pt-2">
            <label className="text-xs font-semibold text-gray-700">
              Link to related
            </label>
            <div className="mt-2 flex items-center gap-6 text-xs text-gray-600">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" className="h-3.5 w-3.5" />
                Quotes
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" className="h-3.5 w-3.5" />
                Jobs
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" className="h-3.5 w-3.5" />
                Invoices
              </label>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
