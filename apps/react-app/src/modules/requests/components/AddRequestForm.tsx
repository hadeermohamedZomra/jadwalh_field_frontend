import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useLayout } from "@/contexts/LayoutContext";
import type { UploadedFile } from "@/components/shared";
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
import {
  useCreateServiceRequest,
  type CreateServiceRequestPayload,
} from "@/services/request-service";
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

export type { AddRequestFormData };

export function AddRequestForm() {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const navigate = useNavigate();
  const { setHideSidebar } = useLayout();
  const noteObjectUrlsRef = useRef<string[]>([]);
  const overviewFilesRef = useRef<UploadedFile[]>([]);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editNote, setEditNote] = useState<RequestNote | null>(null);
  const [notes, setNotes] = useState<RequestNote[]>([
    {
      id: "dummy-1",
      content:
        "Organize a meeting to discuss milestones and next steps for the project. Organize a meeting to discuss milestones and next steps for the project.",
      images: [
        { id: "img-1", url: "", name: "placeholder" },
        { id: "img-2", url: "", name: "placeholder" },
      ],
    },
    {
      id: "dummy-2",
      content:
        "Organize a meeting to discuss milestones and next steps for the project. Organize a meeting to discuss milestones and next steps for the project.",
    },
  ]);
  const [overviewFiles, setOverviewFiles] = useState<UploadedFile[]>([]);
  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
  const [isAddPropertyModalOpen, setIsAddPropertyModalOpen] = useState(false);
  const [clientSettingsMenuOpen, setClientSettingsMenuOpen] = useState(false);
  const [forceShowClientPropertySelects, setForceShowClientPropertySelects] = useState(false);
  const [selectedClientName, setSelectedClientName] = useState<string | null>(null);
  const [selectedPropertyText, setSelectedPropertyText] = useState<string | null>(null);
  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);
  const [serviceItems, setServiceItems] = useState<ProductServiceItem[]>([]);
  const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
  const [editingServiceItem, setEditingServiceItem] = useState<ProductServiceItem | null>(null);

  const queryClient = useQueryClient();
  const createRequestMutation = useCreateServiceRequest();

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
  const assignedTeamMemberIds = watch("assigned_team_member_ids") ?? [];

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
    if (clientId && propertyId && forceShowClientPropertySelects) {
      setForceShowClientPropertySelects(false);
    }
  }, [clientId, propertyId, forceShowClientPropertySelects]);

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
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  useEffect(() => {
    setValue("registered_at", formatRegisteredDate());
  }, [setValue]);

  useEffect(() => {
    overviewFilesRef.current = overviewFiles;
  }, [overviewFiles]);

  useEffect(() => {
    return () => {
      overviewFilesRef.current.forEach((item) => {
        if (item.file != null && item.url?.startsWith?.("blob:")) {
          URL.revokeObjectURL(item.url);
        }
      });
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

  const handleBack = () => navigate("/requests");

  const handleSaveClick = (e: unknown) =>
    handleSubmit(onSubmit)(e as React.BaseSyntheticEvent);

  /** Map team_reminder form value to API reminder number (0 = none, 1+ = option) */
  const mapReminderToApi = (value: string): number => {
    const map: Record<string, number> = {
      none: 0,
      at_start: 1,
      "30_min": 2,
      "1_hr": 3,
      "2_hr": 4,
      "5_hr": 5,
      "24_hr": 6,
    };
    return map[value] ?? 0;
  };

  const formatDateForApi = (val: string | Date | undefined): string => {
    if (val == null || val === "") return "";
    if (typeof val === "string") return val;
    if (val instanceof Date) return val.toISOString().slice(0, 10);
    return "";
  };

  const formatTimeForApi = (val: string | Date | undefined): string => {
    if (val == null || val === "") return "";
    if (typeof val === "string") return val;
    if (val instanceof Date) {
      const h = val.getHours().toString().padStart(2, "0");
      const m = val.getMinutes().toString().padStart(2, "0");
      return `${h}:${m}`;
    }
    return "";
  };

  const buildSubmitPayload = (data: AddRequestFormData): CreateServiceRequestPayload => {
    const clientIdNum = selectedClientIdNum ?? 0;
    const addressIdNum = propertyId ? parseInt(propertyId, 10) : 0;
    const userIds = (data.assigned_team_member_ids ?? [])
      .map((id) => Number(id))
      .filter((n) => !Number.isNaN(n));

    return {
      title: data.title.trim(),
      client_id: clientIdNum,
      address_id: addressIdNum,
      overview_details: data.service_details?.trim() ?? "",
      attachments: [], // TODO: upload overview files and pass URLs/IDs when API supports it
      status: 1,
      instructions: data.onsite_assessment_instructions?.trim() ?? "",
      start_date: formatDateForApi(data.schedule_start_date),
      start_time: formatTimeForApi(data.schedule_start_time),
      end_date: formatDateForApi(data.schedule_end_date),
      end_time: formatTimeForApi(data.schedule_end_time),
      is_schedule_later: data.schedule_later ? 1 : 0,
      is_any_time: data.schedule_anytime ? 1 : 0,
      is_send_email_for_users: data.email_team_when_assigned ? 1 : 0,
      user_ids: userIds,
      reminder: mapReminderToApi(data.team_reminder ?? "none"),
      notes: notes.map((n) => ({
        details: n.content?.trim() ?? "",
        attachments: [], // TODO: note image upload when API supports it
      })),
      products: serviceItems.map((item) => {
        const qty = Number(item.qty) || 0;
        const unitPrice = Number(item.unitPrice) || 0;
        const unitCost = 0;
        const markUp = 0;
        return {
          service_request_id: 0,
          product_id: 1,
          quantity: qty,
          unit_cost: unitCost,
          mark_up: markUp,
          unit_price: unitPrice,
          total: qty * unitPrice,
          description: item.description?.trim() ?? "",
        };
      }),
    };
  };

  const onSubmit = async (data: AddRequestFormData) => {
    const payload = buildSubmitPayload(data);
    try {
      await createRequestMutation.mutateAsync(payload);
      toast.success(formatMessage({ id: "addRequest.savedSuccessfully" }));
      navigate("/requests");
    } catch (err) {
      toast.error(formatMessage({ id: "addRequest.saveFailed" }));
    }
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
          isSaving={createRequestMutation.isPending}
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
            forceShowClientPropertySelects={forceShowClientPropertySelects}
            setForceShowClientPropertySelects={setForceShowClientPropertySelects}
            setValue={setValue}
            onOpenAddClientModal={() => setIsAddClientModalOpen(true)}
            onOpenAddPropertyModal={() => setIsAddPropertyModalOpen(true)}
            onViewClientProfile={(id) => navigate(`/clients/${id}`)}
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
            overviewFiles={overviewFiles}
            onOverviewFilesChange={setOverviewFiles}
            maxImages={MAX_IMAGES}
          />

          <OnSiteAssessmentSection
            containerWidth={containerWidth}
            control={control}
            setValue={setValue}
            scheduleLater={scheduleLater}
            scheduleAnytime={scheduleAnytime}
            teamMembers={dummyTeamMembers}
            assignedTeamMemberIds={assignedTeamMemberIds}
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
            formatCurrency={formatCurrency}
          />

          <NotesSection
            containerWidth={containerWidth}
            notes={notes}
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
