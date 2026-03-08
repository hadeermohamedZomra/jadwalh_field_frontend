import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useLayout } from "@/contexts/LayoutContext";
import NoteModal from "./note/NoteModal";
import type { NoteFormData, RequestNote } from "./note/NoteModal";
import type { ProductServiceItem, AddServiceProductSavePayload } from "./types";
import { AddServiceProductModal } from "./productService/AddServiceProductModal";
import {
  useGetClients,
  useGetPropertyAddressesInfinite,
  useAddPropertyAddress,
  clientService,
} from "@/services/client-service";
import { AddClientModal } from "./AddClientModal";
import { AddPropertyModal } from "@/modules/clients/components/addProperty/AddProperty";
import type { PropertyAddress } from "@/modules/clients/types";
import {
  AddRequestFormHeader,
  RequestDetailsSection,
  OverviewSection,
  OnSiteAssessmentSection,
  ProductServiceSection,
  NotesSection,
  DEFAULT_VALUES,
  formatRegisteredDate,
  formatCurrency,
  MAX_IMAGES,
  type AddRequestFormData,
} from "./addRequest";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export type { AddRequestFormData };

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
  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);
  const [serviceItems, setServiceItems] = useState<ProductServiceItem[]>([]);
  const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
  const [serviceMenuOpenId, setServiceMenuOpenId] = useState<string | null>(null);
  const [editingServiceItem, setEditingServiceItem] = useState<ProductServiceItem | null>(null);
  const serviceMenuRef = useRef<HTMLDivElement>(null);

  const queryClient = useQueryClient();

  const dummyTeamMembers = [
    { id: "1", name: "Ahmed Hassan" },
    { id: "2", name: "Sara Mohamed" },
    { id: "3", name: "Omar Ali" },
  ];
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
  const scheduleLater = watch("schedule_later");
  const scheduleAnytime = watch("schedule_anytime");
  const assignedTeamMemberId = watch("assigned_team_member_id");
  const assignedTeamMemberName = watch("assigned_team_member_name");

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
    if (scheduleLater) {
      setValue("schedule_start_date", "");
      setValue("schedule_start_time", "");
    }
  }, [scheduleLater, setValue]);

  useEffect(() => {
    if (scheduleAnytime) {
      setValue("schedule_end_date", "");
      setValue("schedule_end_time", "");
    }
  }, [scheduleAnytime, setValue]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        serviceMenuRef.current &&
        !serviceMenuRef.current.contains(event.target as Node)
      ) {
        setServiceMenuOpenId(null);
      }
    }
    if (serviceMenuOpenId != null) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [serviceMenuOpenId]);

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

  const handleSaveClick = (e: unknown) =>
    handleSubmit(onSubmit)(e as React.BaseSyntheticEvent);

  const onSubmit = (data: AddRequestFormData) => {
    // TODO: submit via API (include imageFiles, serviceItems)
    console.log("Save request", data, imageFiles, serviceItems);
    toast.success(formatMessage({ id: "addRequest.savedSuccessfully" }));
    navigate("/requests");
  };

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

  const handleAddServiceSave = (payload: AddServiceProductSavePayload) => {
    if (editingServiceItem) {
      setServiceItems((prev) =>
        prev.map((i) =>
          i.id === editingServiceItem.id
            ? {
                ...i,
                title: payload.title,
                description: payload.description,
                qty: payload.qty,
                unitPrice: payload.unitPrice,
              }
            : i
        )
      );
      setEditingServiceItem(null);
    } else {
      const item: ProductServiceItem = {
        id: crypto.randomUUID?.() ?? String(Date.now()),
        title: payload.title,
        description: payload.description,
        qty: payload.qty,
        unitPrice: payload.unitPrice,
      };
      setServiceItems((prev) => [...prev, item]);
    }
    setIsAddServiceModalOpen(false);
  };

  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  return (
    <div
      className={`min-h-screen bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="w-full flex flex-col items-center">
        <AddRequestFormHeader
          isRTL={isRTL}
          containerWidth={containerWidth}
          onBack={handleBack}
          onSave={handleSaveClick}
        />

        <form className="flex flex-col gap-5 pb-10" onSubmit={handleSubmit(onSubmit)}>
          <RequestDetailsSection
            containerWidth={containerWidth}
            control={control}
            errors={errors}
            clientId={clientId}
            propertyId={propertyId}
            clientOptions={clientOptions}
            propertyOptions={propertyOptions}
            selectedClientName={selectedClientName}
            selectedPropertyText={selectedPropertyText}
            setSelectedClientName={setSelectedClientName}
            setSelectedPropertyText={setSelectedPropertyText}
            clientSettingsMenuOpen={clientSettingsMenuOpen}
            setClientSettingsMenuOpen={setClientSettingsMenuOpen}
            setValue={setValue}
            onOpenAddClientModal={() => setIsAddClientModalOpen(true)}
            onOpenAddPropertyModal={() => setIsAddPropertyModalOpen(true)}
            onEditClient={() => {
              if (clientId) navigate(`/clients/${clientId}/edit`);
            }}
            selectedClientIdNum={selectedClientIdNum ?? null}
            registeredAt={registeredAt}
          />

          <OverviewSection
            containerWidth={containerWidth}
            control={control}
            errors={errors}
            imageFiles={imageFiles}
            fileError={fileError}
            fileInputRef={fileInputRef}
            maxImages={MAX_IMAGES}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onFileChange={handleFileChange}
            onRemoveImage={removeImage}
          />

          <OnSiteAssessmentSection
            containerWidth={containerWidth}
            control={control}
            setValue={setValue}
            scheduleLater={scheduleLater}
            scheduleAnytime={scheduleAnytime}
            teamMembers={dummyTeamMembers}
            assignedTeamMemberId={assignedTeamMemberId}
            assignedTeamMemberName={assignedTeamMemberName}
            teamDropdownOpen={teamDropdownOpen}
            setTeamDropdownOpen={setTeamDropdownOpen}
          />

          <ProductServiceSection
            containerWidth={containerWidth}
            serviceItems={serviceItems}
            setServiceItems={setServiceItems}
            editingServiceItem={editingServiceItem}
            setEditingServiceItem={setEditingServiceItem}
            isAddServiceModalOpen={isAddServiceModalOpen}
            setIsAddServiceModalOpen={setIsAddServiceModalOpen}
            serviceMenuOpenId={serviceMenuOpenId}
            setServiceMenuOpenId={setServiceMenuOpenId}
            serviceMenuRef={serviceMenuRef}
            formatCurrency={formatCurrency}
          />

          <NotesSection
            containerWidth={containerWidth}
            notes={notes}
            openNoteMenuId={openNoteMenuId}
            setOpenNoteMenuId={setOpenNoteMenuId}
            onAddNote={() => {
              setEditNote(null);
              setIsNoteModalOpen(true);
            }}
            onEditNote={handleNoteEdit}
            onDeleteNote={handleNoteDelete}
          />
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

      <AddServiceProductModal
        isOpen={isAddServiceModalOpen}
        onClose={() => {
          setIsAddServiceModalOpen(false);
          setEditingServiceItem(null);
        }}
        onSave={handleAddServiceSave}
        initialData={editingServiceItem}
      />
    </div>
  );
}
