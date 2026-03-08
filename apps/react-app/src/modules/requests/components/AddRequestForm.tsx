import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { useQueryClient } from "@tanstack/react-query";
import {
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlineEllipsisVertical,
  HiOutlineEye,
  HiOutlinePencil,
  HiArrowPath,
  HiMapPin,
} from "react-icons/hi2";
import { FiCalendar, FiFileText } from "react-icons/fi";
import {
  SyncfusionButton,
  SyncfusionInput,
  SearchableSelect,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import NoteModal from "./note/NoteModal";
import { ErrorMessage } from "@hookform/error-message";
import { useLayout } from "@/contexts/LayoutContext";
import type { NoteFormData, RequestNote } from "./note/NoteModal";
import {
  useGetClients,
  useGetPropertyAddressesInfinite,
  useAddPropertyAddress,
  clientService,
} from "@/services/client-service";
import { AddClientModal } from "./AddClientModal";
import { AddPropertyModal } from "@/modules/clients/components/addProperty/AddProperty";
import type { PropertyAddress } from "@/modules/clients/types";

const MAX_IMAGES = 3;
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export interface AddRequestFormData {
  title: string;
  client_id: string;
  property_id: string;
  registered_at: string;
  service_details: string;
}

const DEFAULT_VALUES: AddRequestFormData = {
  title: "",
  client_id: "",
  property_id: "",
  registered_at: "",
  service_details: "",
};

function formatRegisteredDate(): string {
  return new Date().toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AddRequestForm() {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const navigate = useNavigate();
  const { setHideSidebar } = useLayout();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const noteObjectUrlsRef = useRef<string[]>([]);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editNote, setEditNote] = useState<RequestNote | null>(null);
  const [notes, setNotes] = useState<RequestNote[]>([]);
  const [openNoteMenuId, setOpenNoteMenuId] = useState<string | null>(null);
  const [imageFiles, setImageFiles] = useState<Array<{ file: File; url: string }>>([]);
  const [fileError, setFileError] = useState("");
  const objectUrlsRef = useRef<string[]>([]);
  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
  const [isAddPropertyModalOpen, setIsAddPropertyModalOpen] = useState(false);
  const [clientSettingsMenuOpen, setClientSettingsMenuOpen] = useState(false);
  const [selectedClientName, setSelectedClientName] = useState<string | null>(null);
  const [selectedPropertyText, setSelectedPropertyText] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AddRequestFormData>({
    defaultValues: {
      ...DEFAULT_VALUES,
      registered_at: formatRegisteredDate(),
    },
  });

  const registeredAt = watch("registered_at");
  const clientId = watch("client_id");
  const propertyId = watch("property_id");

  const selectedClientIdNum =
    clientId && /^\d+$/.test(clientId) ? Number(clientId) : null;
  const { data: clientsResponse } = useGetClients();
  const { data: propertyPages } = useGetPropertyAddressesInfinite(
    selectedClientIdNum,
    undefined,
  );
  const addPropertyMutation = useAddPropertyAddress();

  const clientOptions = (clientsResponse?.data ?? []).map((c) => ({
    value: String(c.id),
    text:
      [c.first_name, c.last_name].filter(Boolean).join(" ").trim() ||
      c.company_name ||
      String(c.id),
  }));
  const propertyOptions = (propertyPages?.pages ?? []).flatMap(
    (p: { data?: { id: number; short_address?: string; city: string; province: string; title: string }[] }) => p.data ?? [],
  ).map((a) => ({
    value: String(a.id),
    text:
      a.short_address ||
      (a.city && a.province ? `${a.city}, ${a.province}` : "") ||
      a.title ||
      String(a.id),
  }));

  useEffect(() => {
    if (!clientId) {
      setValue("property_id", "");
      setSelectedPropertyText(null);
    }
  }, [clientId, setValue]);

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  useEffect(() => {
    setValue("registered_at", formatRegisteredDate());
  }, [setValue]);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      noteObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleNoteSave = (data: NoteFormData, noteId?: string) => {
    const imageUrls: { id: string; url: string; name: string }[] = [
      ...data.existingImages,
      ...data.newImageItems.map((item, i) => {
        const url = URL.createObjectURL(item.file);
        noteObjectUrlsRef.current.push(url);
        return { id: `new-${noteId ?? "add"}-${i}`, url, name: item.file.name };
      }),
    ];
    const note: RequestNote = {
      id: noteId ?? crypto.randomUUID(),
      content: data.content.trim(),
      images: imageUrls.length > 0 ? imageUrls : undefined,
    };
    if (noteId) {
      setNotes((prev) => prev.map((n) => (n.id === noteId ? note : n)));
    } else {
      setNotes((prev) => [...prev, note]);
    }
    setEditNote(null);
    setIsNoteModalOpen(false);
  };

  const handleNoteEdit = (note: RequestNote) => {
    setEditNote(note);
    setIsNoteModalOpen(true);
  };

  const handleNoteDelete = (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (note?.images) {
      note.images.forEach((img) => {
        if (img.url.startsWith("blob:")) {
          URL.revokeObjectURL(img.url);
          noteObjectUrlsRef.current = noteObjectUrlsRef.current.filter((u) => u !== img.url);
        }
      });
    }
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const addFiles = (files: File[]) => {
    const imageFilesList = files.filter((f) => f.type.startsWith("image/"));
    const totalCount = imageFiles.length + imageFilesList.length;
    if (totalCount > MAX_IMAGES) {
      setFileError(formatMessage({ id: "addRequest.imagesMaxCount" }));
      return;
    }
    for (const file of imageFilesList) {
      if (file.size > MAX_FILE_SIZE) {
        setFileError(formatMessage({ id: "addRequest.imageMaxSize" }));
        return;
      }
    }
    setFileError("");
    const items = imageFilesList.map((file) => {
      const url = URL.createObjectURL(file);
      objectUrlsRef.current.push(url);
      return { file, url };
    });
    setImageFiles((prev) => [...prev, ...items].slice(0, MAX_IMAGES));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const removeImage = (index: number) => {
    setImageFiles((prev) => {
      const item = prev[index];
      if (item) {
        URL.revokeObjectURL(item.url);
        objectUrlsRef.current = objectUrlsRef.current.filter((u) => u !== item.url);
      }
      return prev.filter((_, i) => i !== index);
    });
    setFileError("");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) addFiles(Array.from(e.dataTransfer.files));
  };

  const handleDragOver = (e: React.DragEvent) => e.preventDefault();

  const handleBack = () => navigate("/requests");

  const onSubmit = (data: AddRequestFormData) => {
    // TODO: submit via API (include imageFiles)
    console.log("Save request", data, imageFiles);
    navigate("/requests");
  };

  const hasClientAndProperty = Boolean(clientId && propertyId);

  const handleAddClientSuccess = (result: {
    clientId: number;
    clientName: string;
    propertyId?: number;
    propertyDisplayText?: string;
  }) => {
    setValue("client_id", String(result.clientId));
    setSelectedClientName(result.clientName);
    if (result.propertyId != null) {
      setValue("property_id", String(result.propertyId));
      setSelectedPropertyText(result.propertyDisplayText ?? null);
    } else {
      clientService
        .getPropertyAddresses(result.clientId, { page: 1, limit: 10 })
        .then((res) => {
          const first = res?.data?.[0];
          if (first) {
            setValue("property_id", String(first.id));
            setSelectedPropertyText(
              first.short_address ||
                (first.city && first.province
                  ? `${first.city}, ${first.province}`
                  : "") ||
                first.title ||
                null,
            );
          }
        })
        .catch(() => {});
    }
    queryClient.invalidateQueries({ queryKey: ["clients"] });
  };

  const handleAddPropertySave = (data: PropertyAddress) => {
    if (selectedClientIdNum == null) return;
    addPropertyMutation.mutate(
      { clientId: selectedClientIdNum, dto: data },
      {
        onSuccess: (created: unknown) => {
          const raw = created as { id?: number; data?: { id?: number } };
          const id = raw?.data?.id ?? raw?.id;
          if (id != null) {
            setValue("property_id", String(id));
            setSelectedPropertyText(
              data.short_address ||
                (data.city && data.province
                  ? `${data.city}, ${data.province}`
                  : "") ||
                data.title ||
                null,
            );
          }
          setIsAddPropertyModalOpen(false);
        },
      },
    );
  };

  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  return (
    <div
      className={`min-h-screen bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="w-full flex flex-col items-center">
        {/* Header: layout main has p-6 (24px). We want 16px from top → -mt-2 so header top is 16px from main top. */}
        <div className="w-full flex items-center justify-center -mt-2 mb-7">
          <div
            className={`flex items-center justify-between ${isMobile ? "w-full" : "w-[960px]"}`}
          >
            <button
              type="button"
              className="flex gap-2 items-center cursor-pointer bg-transparent border-none text-inherit"
              onClick={handleBack}
              aria-label={formatMessage({ id: "addRequest.back" })}
            >
              {isRTL ? (
                <HiMiniArrowRight className="w-4 h-4 text-[#111827]" />
              ) : (
                <HiMiniArrowLeft className="w-4 h-4 text-[#111827]" />
              )}
              <p className="text-[18px] leading-[28px] text-[#111827] font-semibold">
                {formatMessage({ id: "addRequest.title" })}
              </p>
            </button>
            <div className="flex gap-2">
              <SyncfusionButton variant="outline" onClick={handleBack}>
                {formatMessage({ id: "settings.cancel" })}
              </SyncfusionButton>
              <SyncfusionButton
                variant="primary"
                onClick={(e: unknown) => handleSubmit(onSubmit)(e as React.BaseSyntheticEvent)}
              >
                {formatMessage({ id: "addRequest.saveRequest" })}
              </SyncfusionButton>
            </div>  
          </div>
        </div>

        <form className="flex flex-col gap-5 pb-10" onSubmit={handleSubmit(onSubmit)}>
          {/* Request details */}
          <div
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
          >
            <div className="flex items-center px-4 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
              <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
                {formatMessage({ id: "addRequest.requestDetails" })}
              </h2>
            </div>
            <div className="p-4 flex flex-col gap-5">
              <div className="flex flex-col md:flex-row gap-4 md:gap-4 w-full">
                <div className="w-full md:flex-1">
                  <Controller
                    name="title"
                    control={control}
                    rules={{
                      required: formatMessage({
                        id: "addRequest.validation.titleRequired",
                      }),
                    }}
                    render={({ field }) => (
                      <SyncfusionInput
                        id="request-title"
                        label={formatMessage({ id: "addRequest.titleLabel" })}
                        placeholder={formatMessage({
                          id: "addRequest.titlePlaceholder",
                        })}
                        value={field.value}
                        change={(e: { value?: string }) =>
                          field.onChange((e as { value?: string })?.value ?? "")
                        }
                        error={!!errors.title}
                      />
                    )}
                  />
                  <ErrorMessage
                    errors={errors}
                    name="title"
                    render={({ message }) => (
                      <FieldErrorMessage message={message} className="mt-1" />
                    )}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-4 w-full">
                <div className="flex flex-col md:flex-row gap-4 md:gap-4 w-full">
                  {hasClientAndProperty ? (
                    <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#111827]">
                          {selectedClientName ?? clientOptions.find((o) => o.value === clientId)?.text ?? clientId}
                        </p>
                        <p className="truncate text-sm text-[#6B7280]">
                          {selectedPropertyText ?? propertyOptions.find((o) => o.value === propertyId)?.text ?? propertyId}
                        </p>
                      </div>
                      <div className="relative flex-shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setClientSettingsMenuOpen((prev) => !prev)
                          }
                          className="rounded p-1.5 text-[#6B7280] hover:bg-[#F3F4F6]"
                          aria-label={formatMessage({
                            id: "addRequest.clientSettings",
                          })}
                        >
                          <HiOutlineEllipsisVertical className="h-5 w-5" />
                        </button>
                        {clientSettingsMenuOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setClientSettingsMenuOpen(false)}
                              aria-hidden="true"
                            />
                            <div
                              className="absolute end-0 top-full z-20 mt-1 min-w-[200px] rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
                              role="menu"
                            >
                              <p className="px-3 py-2 text-xs font-medium text-[#9CA3AF]">
                                {formatMessage({
                                  id: "addRequest.clientSettings",
                                })}
                              </p>
                              <button
                                type="button"
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
                                onClick={() => {
                                  if (clientId) {
                                    window.open(
                                      `${window.location.origin}/clients/${clientId}`,
                                      "_blank",
                                      "noopener,noreferrer",
                                    );
                                  }
                                  setClientSettingsMenuOpen(false);
                                }}
                              >
                                <HiOutlineEye className="h-4 w-4" />
                                {formatMessage({
                                  id: "addRequest.viewProfile",
                                })}
                              </button>
                              <button
                                type="button"
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
                                onClick={() => {
                                  if (clientId) {
                                    navigate(
                                      `/clients/${clientId}/edit`,
                                    );
                                  }
                                  setClientSettingsMenuOpen(false);
                                }}
                              >
                                <HiOutlinePencil className="h-4 w-4" />
                                {formatMessage({
                                  id: "addRequest.editClientDetails",
                                })}
                              </button>
                              <button
                                type="button"
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
                                onClick={() => {
                                  setValue("client_id", "");
                                  setValue("property_id", "");
                                  setSelectedClientName(null);
                                  setSelectedPropertyText(null);
                                  setClientSettingsMenuOpen(false);
                                }}
                              >
                                <HiArrowPath className="h-4 w-4" />
                                {formatMessage({
                                  id: "addRequest.changeClient",
                                })}
                              </button>
                              <button
                                type="button"
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#F9FAFB]"
                                onClick={() => {
                                  setValue("property_id", "");
                                  setSelectedPropertyText(null);
                                  setClientSettingsMenuOpen(false);
                                }}
                              >
                                <HiMapPin className="h-4 w-4" />
                                {formatMessage({
                                  id: "addRequest.changeProperty",
                                })}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="w-full md:flex-1">
                        <Controller
                          name="client_id"
                          control={control}
                          render={({ field }) => (
                            <SearchableSelect
                              id="request-client"
                              label={formatMessage({
                                id: "addRequest.clientName",
                              })}
                              placeholder={formatMessage({
                                id: "addRequest.selectClient",
                              })}
                              value={field.value}
                              onChange={(value) => {
                                field.onChange(value);
                                setSelectedClientName(
                                  clientOptions.find((o) => o.value === value)
                                    ?.text ?? null,
                                );
                              }}
                              options={clientOptions}
                              searchPlaceholder={formatMessage({
                                id: "addRequest.searchPlaceholder",
                              })}
                              addNewLabel={formatMessage({
                                id: "addRequest.addNewClient",
                              })}
                              onAddNew={() => setIsAddClientModalOpen(true)}
                              error={!!errors.client_id}
                              getSelectedText={(value) =>
                                value === clientId && selectedClientName
                                  ? selectedClientName
                                  : undefined
                              }
                            />
                          )}
                        />
                      </div>
                      <div className="w-full md:flex-1">
                        <Controller
                          name="property_id"
                          control={control}
                          render={({ field }) => (
                            <SearchableSelect
                              id="request-property"
                              label={formatMessage({
                                id: "addRequest.selectProperty",
                              })}
                              placeholder={formatMessage({
                                id: "addRequest.propertyList",
                              })}
                              value={field.value}
                              disabled={!clientId}
                              onChange={(value) => {
                                field.onChange(value);
                                setSelectedPropertyText(
                                  propertyOptions.find((o) => o.value === value)
                                    ?.text ?? null,
                                );
                              }}
                              options={propertyOptions}
                              searchPlaceholder={formatMessage({
                                id: "addRequest.searchPlaceholder",
                              })}
                              addNewLabel={formatMessage({
                                id: "addRequest.addNewProperty",
                              })}
                              onAddNew={() => {
                                if (selectedClientIdNum != null) {
                                  setIsAddPropertyModalOpen(true);
                                }
                              }}
                              error={!!errors.property_id}
                              getSelectedText={(value) =>
                                value === propertyId && selectedPropertyText
                                  ? selectedPropertyText
                                  : undefined
                              }
                            />
                          )}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
              <div className="w-full md:max-w-[200px]">
                <div
                  id="request-registered-at"
                  className="flex flex-col gap-1 px-3 py-2.5"
                >
                  <span className="text-sm text-[var(--color-text-secondary)]">
                    {formatMessage({ id: "addRequest.registeredAt" })}
                  </span>
                  <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                    {registeredAt}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Overview */}
          <div
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
          >
            <div className="flex items-center px-4 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
              <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
                {formatMessage({ id: "addRequest.overview" })}
              </h2>
            </div>
            <div className="p-4 flex flex-col gap-5">
              <div>
                <h3
                  className="mt-2 mb-6 text-lg font-medium leading-7 tracking-normal text-[#111827]"
                  style={{ fontFamily: "Inter, sans-serif" }}
                >
                  {formatMessage({ id: "addRequest.serviceDetails" })}
                </h3>
                <label
                  htmlFor="request-service-details"
                  className="mb-1 block text-sm text-[var(--color-text-secondary)]"
                >
                  {formatMessage({ id: "addRequest.serviceDetailsHint" })}
                </label>
                <Controller
                  name="service_details"
                  control={control}
                  render={({ field }) => (
                    <textarea
                      id="request-service-details"
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value)}
                      rows={4}
                      className="min-h-[114px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none focus:border-[#060606] focus:bg-[#F9FAFB] focus:ring-0"
                      aria-invalid={!!errors.service_details}
                    />
                  )}
                />
                {errors.service_details && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.service_details.message as string}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
                  {formatMessage({ id: "addRequest.shareImages" })}
                </label>
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className="border border-dashed rounded-lg px-4 py-8 text-center border-[#D1D5DB] bg-[#F9FAFB] min-h-[120px] flex flex-col items-center justify-center gap-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <SyncfusionButton
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {formatMessage({ id: "addRequest.browse" })}
                  </SyncfusionButton>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    {formatMessage({ id: "addRequest.orDropFiles" })}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {imageFiles.length}/{MAX_IMAGES}
                  </p>
                </div>
                {fileError && (
                  <p className="text-xs text-red-500 mt-1">{fileError}</p>
                )}
                {imageFiles.length > 0 && (
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {imageFiles.map((item, i) => (
                      <div key={i} className="relative">
                        <img
                          src={item.url}
                          alt={item.file.name}
                          className="w-16 h-16 object-cover rounded-md border border-[#E5E7EB]"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(i)}
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-xs flex items-center justify-center cursor-pointer border-none leading-none"
                          aria-label={formatMessage({ id: "addRequest.removeImage" })}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Visits schedule */}
          <div
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
          >
            <div className="flex items-center justify-between px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
              <h2 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
                {formatMessage({ id: "addRequest.visitsSchedule" })}
              </h2>
              <span className="text-sm text-[var(--color-text-secondary)]">
                {formatMessage({ id: "addRequest.visitsCount" }, { count: 0 })}
              </span>
            </div>
            <div className="p-8 flex flex-col items-center justify-center gap-3 min-h-[140px]">
              <FiCalendar className="w-10 h-10 text-[var(--color-text-muted)]" />
              <p className="text-sm text-[var(--color-text-secondary)] text-center max-w-sm">
                {formatMessage({ id: "addRequest.visitsHint" })}
              </p>
              <SyncfusionButton
                type="button"
                variant="primary"
                onClick={() => {
                  setEditNote(null);
                  setIsNoteModalOpen(true);
                }}
              >
                <span className="flex items-center gap-2">
                  <span>+</span>
                  {formatMessage({ id: "addRequest.addVisit" })}
                </span>
              </SyncfusionButton>
            </div>
          </div>

          {/* Notes */}
          <div
            className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
          >
            <div className="flex items-center px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
              <h2 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
                {formatMessage({ id: "addRequest.notes" })}
              </h2>
            </div>
            {notes.length === 0 ? (
              /* State 1: No notes - empty state */
              <div className="p-8 flex flex-col items-center justify-center gap-3 min-h-[140px]">
                <FiFileText className="w-10 h-10 text-[var(--color-text-muted)]" />
                <p className="text-sm text-[var(--color-text-secondary)] text-center max-w-sm">
                  {formatMessage({ id: "addRequest.notesHint" })}
                </p>
                <SyncfusionButton
                  type="button"
                  variant="primary"
                  onClick={() => {
                    setEditNote(null);
                    setIsNoteModalOpen(true);
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span>+</span>
                    {formatMessage({ id: "addRequest.addNote" })}
                  </span>
                </SyncfusionButton>
              </div>
            ) : (
              /* State 2: Notes exist - card layout matching design */
              <div className="p-4 flex flex-col gap-4">
                <ul className="flex flex-col gap-3 list-none m-0 p-0">
                  {notes.map((note) => (
                    <li
                      key={note.id}
                      className="flex items-start justify-between gap-3 p-4 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] shadow-sm"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">
                          {note.content}
                        </p>
                        {note.images && note.images.length > 0 && (
                          <div className="flex gap-2 mt-3 flex-wrap">
                            {note.images.map((img) => (
                              <div
                                key={img.id}
                                className="w-14 h-14 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] overflow-hidden flex-shrink-0"
                              >
                                {img.url.startsWith("blob:") || img.url.startsWith("http") ? (
                                  <img
                                    src={img.url}
                                    alt={img.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <FiFileText className="w-6 h-6 text-[var(--color-text-muted)]" />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="relative flex-shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenNoteMenuId((prev) => (prev === note.id ? null : note.id))
                          }
                          className="p-1.5 rounded hover:bg-[#E5E7EB] text-[var(--color-text-secondary)]"
                          aria-label={formatMessage({ id: "addRequest.addNote" })}
                        >
                          <HiOutlineEllipsisVertical className="w-4 h-4" />
                        </button>
                        {openNoteMenuId === note.id && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setOpenNoteMenuId(null)}
                              aria-hidden="true"
                            />
                            <div
                              className="absolute end-0 top-full mt-1 z-20 min-w-[120px] py-1 rounded-md border border-[#E5E7EB] bg-white shadow-lg"
                              role="menu"
                            >
                              <button
                                type="button"
                                className="w-full px-3 py-2 text-left text-sm text-[var(--color-text-primary)] hover:bg-[#F9FAFB]"
                                onClick={() => {
                                  handleNoteEdit(note);
                                  setOpenNoteMenuId(null);
                                }}
                              >
                                {formatMessage({ id: "client.details.notes.edit" })}
                              </button>
                              <button
                                type="button"
                                className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                                onClick={() => {
                                  handleNoteDelete(note.id);
                                  setOpenNoteMenuId(null);
                                }}
                              >
                                {formatMessage({ id: "client.details.notes.delete" })}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    setEditNote(null);
                    setIsNoteModalOpen(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] text-sm font-medium text-[var(--color-text-primary)] hover:bg-[#E5E7EB] transition-colors"
                >
                  <span className="text-base leading-none">+</span>
                  {formatMessage({ id: "addRequest.addNewNote" })}
                </button>
              </div>
            )}
          </div>
        </form>
      </div>
      <AddClientModal
        isOpen={isAddClientModalOpen}
        onClose={() => setIsAddClientModalOpen(false)}
        onSuccess={handleAddClientSuccess}
      />

      {selectedClientIdNum != null && (
        <AddPropertyModal
          isOpen={isAddPropertyModalOpen}
          onClose={() => setIsAddPropertyModalOpen(false)}
          onSave={handleAddPropertySave}
        />
      )}

      <NoteModal
        isOpen={isNoteModalOpen}
        editNote={editNote}
        onClose={() => {
          setEditNote(null);
          setIsNoteModalOpen(false);
        }}
        onSave={handleNoteSave}
      />
    </div>
  );
}
