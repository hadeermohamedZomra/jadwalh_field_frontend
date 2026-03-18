import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useLayout } from "@/contexts/LayoutContext";
import type { UploadedFile } from "@/components/shared";
import NoteModal from "./note/NoteModal";
import type { NoteFormData, RequestNote } from "./note/NoteModal";
import type { ProductServiceItem, ProductAttachment, AddServiceProductSavePayload } from "./types";
import { AddServiceProductModal } from "./productService/AddServiceProductModal";
import {
  useGetClients,
  useGetPropertyAddressesInfinite,
  useAddPropertyAddress,
  clientService,
} from "@/services/client-service";
import {
  useCreateServiceRequest,
  useUpdateServiceRequest,
  useServiceRequestShow,
  type CreateServiceRequestPayload,
} from "@/services/request-service";
import type { ServiceRequestViewApi } from "@/services/types";
import { setFormErrorsFromBackend, getBackendErrorMessage } from "@/utils/form-errors";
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
import { useHasPermission } from "@/hooks/usePermission";

export type { AddRequestFormData };

export function AddRequestForm() {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const navigate = useNavigate();
  const { requestId } = useParams<{ requestId: string }>();
  const isEditMode = !!requestId;
  const hasStore = useHasPermission("clients.service_requests.store");
  const hasUpdate = useHasPermission("clients.service_requests.update");
  const { setHideSidebar } = useLayout();
  const noteObjectUrlsRef = useRef<string[]>([]);
  const overviewFilesRef = useRef<UploadedFile[]>([]);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editNote, setEditNote] = useState<RequestNote | null>(null);
  const [notes, setNotes] = useState<RequestNote[]>([]);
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
  const updateRequestMutation = useUpdateServiceRequest();
  const isSaving = createRequestMutation.isPending || updateRequestMutation.isPending;
  const { data: showData, isLoading: isShowLoading } = useServiceRequestShow(
    isEditMode ? requestId : undefined,
  );

  useEffect(() => {
    const allowed = isEditMode ? hasUpdate : hasStore;
    if (!allowed) {
      navigate("/requests", { replace: true });
    }
  }, [isEditMode, hasStore, hasUpdate, navigate]);

  const dummyTeamMembers = [
    { id: "1", name: "Ahmed Hassan" },
    { id: "2", name: "Sara Mohamed" },
    { id: "3", name: "Omar Ali" },
  ];
  const {
    control,
    handleSubmit,
    setValue,
    setError,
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
    if (!isEditMode) {
      setValue("registered_at", formatRegisteredDate());
    }
  }, [isEditMode, setValue]);

  /** Map API reminder number to form team_reminder value */
  const mapApiReminderToForm = (n: number): string => {
    const map: Record<number, string> = {
      0: "none",
      1: "at_start",
      2: "30_min",
      3: "1_hr",
      4: "2_hr",
      5: "5_hr",
      6: "24_hr",
    };
    return map[n] ?? "none";
  };

  useEffect(() => {
    if (!isEditMode || !requestId || !showData) return;
    const d = showData as ServiceRequestViewApi;
    setValue("title", d.title ?? "");
    setValue("client_id", d.client?.id != null ? String(d.client.id) : "");
    setValue("property_id", d.address?.id != null ? String(d.address.id) : "");
    setValue(
      "registered_at",
      d.created_at
        ? new Date(d.created_at).toLocaleDateString("en-CA", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })
        : formatRegisteredDate(),
    );
    setValue("service_details", d.overview_details ?? "");
    setValue("onsite_assessment_instructions", d.assessments?.instructions ?? "");
    setValue("schedule_start_date", d.assessments?.start_date ?? "");
    setValue("schedule_start_time", d.assessments?.start_time ?? "");
    setValue("schedule_end_date", d.assessments?.end_date ?? "");
    setValue("schedule_end_time", d.assessments?.end_time ?? "");
    setValue("schedule_later", !!d.assessments?.is_schedule_later);
    setValue("schedule_anytime", !!d.assessments?.is_any_time);
    setValue(
      "assigned_team_member_ids",
      (d.assessments?.user_ids ?? []).map(String),
    );
    setValue(
      "email_team_when_assigned",
      !!d.assessments?.is_send_email_for_users,
    );
    setValue(
      "team_reminder",
      mapApiReminderToForm(Number(d.assessments?.reminder) ?? 0),
    );
    setSelectedClientName(d.client?.name ?? null);
    setSelectedPropertyText(
      d.address?.short_address ??
        (d.address
          ? [d.address.city, d.address.province].filter(Boolean).join(", ") ||
            d.address.title
          : null),
    );
    setNotes(
      (d.notes ?? []).map((n) => ({
        id: String(n.id),
        content: n.details ?? "",
        images: n.images?.map((img) => ({
          id: String(img.id ?? img.url),
          url: img.url ?? "",
          name: img.name ?? "",
        })),
      })),
    );
    const products = (d.products ?? []) as Array<{
      product_id?: number;
      quantity?: number;
      unit_price?: number;
      description?: string;
      attachments?: string[] | ProductAttachment[];
    }>;
    setServiceItems(
      products.map((p, i) => {
        const rawAttachments = p.attachments ?? [];
        const attachments: ProductAttachment[] = rawAttachments.map((a) =>
          typeof a === "string" ? { url: a, name: a.split("/").pop() ?? "file" } : a,
        );
        return {
          id: String(p.product_id ?? i),
          title: "",
          description: p.description ?? "",
          qty: Number(p.quantity) || 0,
          unitPrice: Number(p.unit_price) || 0,
          attachments,
        };
      }),
    );
    setOverviewFiles(
      (d.attachments ?? []).map((a) => ({
        id: String(a.id),
        url: a.url,
        name: a.name,
        size: a.size ?? 0,
      })),
    );
  }, [
    isEditMode,
    requestId,
    showData,
    setValue,
    setSelectedClientName,
    setSelectedPropertyText,
    setNotes,
    setServiceItems,
    setOverviewFiles,
  ]);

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
    const imageUrls: RequestNote["images"] = [
      ...data.existingImages.map((img) => ({ id: img.id, url: img.url, name: img.name ?? "" })),
      ...data.newImageItems.map((item, i) => {
        const url = URL.createObjectURL(item.file);
        noteObjectUrlsRef.current.push(url);
        return { id: `new-${noteId ?? "add"}-${i}`, url, name: item.file.name, file: item.file };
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
      attachments: overviewFiles
        .map((f) => f.url)
        .filter((url): url is string => typeof url === "string" && url.length > 0),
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
        attachments: (n.images ?? []).map((img) => img.url).filter((url): url is string => typeof url === "string" && url.length > 0),
      })),
      products: serviceItems.map((item) => {
        const qty = Number(item.qty) || 0;
        const unitPrice = Number(item.unitPrice) || 0;
        const unitCost = 0;
        const markUp = 0;
        const serviceRequestId = isEditMode && requestId ? parseInt(requestId, 10) : 0;
        const attachmentUrls = (item.attachments ?? []).map((a) => (typeof a === "string" ? a : a.url));
        return {
          service_request_id: Number.isFinite(serviceRequestId) ? serviceRequestId : 0,
          product_id: 1,
          quantity: qty,
          unit_cost: unitCost,
          mark_up: markUp,
          unit_price: unitPrice,
          total: qty * unitPrice,
          description: item.description?.trim() ?? "",
          attachments: attachmentUrls,
        };
      }),
    };
  };

  /** Build FormData for submit so overview attachments are sent as actual File objects (backend expects files, not blob URLs). */
  const buildSubmitFormData = (data: AddRequestFormData): FormData => {
    const payload = buildSubmitPayload(data);
    const formData = new FormData();

    formData.append("title", payload.title);
    formData.append("client_id", String(payload.client_id));
    formData.append("address_id", String(payload.address_id));
    formData.append("overview_details", payload.overview_details);
    formData.append("status", String(payload.status));
    formData.append("instructions", payload.instructions);
    formData.append("start_date", payload.start_date);
    formData.append("start_time", payload.start_time);
    formData.append("end_date", payload.end_date);
    formData.append("end_time", payload.end_time);
    formData.append("is_schedule_later", String(payload.is_schedule_later));
    formData.append("is_any_time", String(payload.is_any_time));
    formData.append("is_send_email_for_users", String(payload.is_send_email_for_users));
    formData.append("reminder", String(payload.reminder));
    payload.user_ids.forEach((id, i) => formData.append(`user_ids[${i}]`, String(id)));

    notes.forEach((note, i) => {
      formData.append(`notes[${i}][details]`, note.content?.trim() ?? "");
      (note.images ?? [])
        .filter((img): img is typeof img & { file: File } => img.file != null)
        .forEach((img, j) => {
          formData.append(`notes[${i}][attachments][${j}]`, img.file, img.name || img.file.name);
        });
    });

    serviceItems.forEach((item, i) => {
      const serviceRequestId = isEditMode && requestId ? parseInt(requestId, 10) : 0;
      const qty = Number(item.qty) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      formData.append(`products[${i}][service_request_id]`, String(Number.isFinite(serviceRequestId) ? serviceRequestId : 0));
      formData.append(`products[${i}][product_id]`, "1");
      formData.append(`products[${i}][quantity]`, String(qty));
      formData.append(`products[${i}][unit_cost]`, "0");
      formData.append(`products[${i}][mark_up]`, "0");
      formData.append(`products[${i}][unit_price]`, String(unitPrice));
      formData.append(`products[${i}][total]`, String(qty * unitPrice));
      formData.append(`products[${i}][description]`, item.description?.trim() ?? "");
      (item.attachments ?? []).forEach((attachment, j) => {
        if (attachment.file != null) {
          formData.append(
            `products[${i}][attachments][${j}]`,
            attachment.file,
            attachment.name || attachment.file.name,
          );
          return;
        }
        if (attachment.url) {
          formData.append(`products[${i}][attachments][${j}]`, attachment.url);
        }
      });
    });

    overviewFiles.forEach((f, index) => {
      if (f.file != null) {
        formData.append(`attachments[${index}]`, f.file, f.name || f.file.name);
      }
    });

    return formData;
  };

  const scrollToFirstError = () => {
    setTimeout(() => {
      document
        .querySelector(
          ".syncfusion-input-has-error, .syncfusion-select-has-error, [data-error], [aria-invalid='true']",
        )
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const handleApiFieldErrors = (error: unknown) => {
    const applied = setFormErrorsFromBackend<AddRequestFormData>({
      error,
      setError,
      skipUnmappedFields: true,
      fieldMap: {
        title: "title",
        client_id: "client_id",
        address_id: "property_id",
        property_id: "property_id",
        overview_details: "service_details",
        instructions: "onsite_assessment_instructions",
        service_details: "service_details",
        start_date: "schedule_start_date",
        start_time: "schedule_start_time",
        end_date: "schedule_end_date",
        end_time: "schedule_end_time",
      },
    });
    if (applied) scrollToFirstError();
    if (!applied) {
      const message = getBackendErrorMessage(error);
      toast.error(message || formatMessage({ id: "addRequest.saveFailed" }));
    }
  };

  const onSubmit = (data: AddRequestFormData) => {
    const hasOverviewFiles = overviewFiles.some((f) => f.file != null);
    const hasNoteFiles = notes.some((n) => (n.images ?? []).some((img) => img.file != null));
    const hasProductFiles = serviceItems.some((p) =>
      (p.attachments ?? []).some((a) => typeof a !== "string" && a.file != null),
    );
    const useFormData = hasOverviewFiles || hasNoteFiles || hasProductFiles;
    const payload = useFormData ? buildSubmitFormData(data) : buildSubmitPayload(data);

    if (isEditMode && requestId) {
      updateRequestMutation.mutate(
        { requestId, payload },
        {
          onSuccess: () => {
            toast.success(formatMessage({ id: "addRequest.savedSuccessfully" }));
            navigate("/requests");
          },
          onError: handleApiFieldErrors,
        },
      );
    } else {
      createRequestMutation.mutate(payload, {
        onSuccess: () => {
          toast.success(formatMessage({ id: "addRequest.savedSuccessfully" }));
          navigate("/requests");
        },
        onError: handleApiFieldErrors,
      });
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
    const attachments: ProductAttachment[] = payload.attachments ?? [];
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
                attachments,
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
        attachments,
      };
      setServiceItems((prev) => [...prev, item]);
    }
    setIsAddServiceModalOpen(false);
  };

  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  if (isEditMode && isShowLoading) {
    return (
      <div className="min-h-screen bg-[#EEEEEE] flex items-center justify-center">
        <p className="text-sm text-[#6B7280]">
          {formatMessage({ id: "addRequest.loadingRequest" })}
        </p>
      </div>
    );
  }

  if (isEditMode && !isShowLoading && !showData) {
    return (
      <div className="min-h-screen bg-[#EEEEEE] flex items-center justify-center">
        <p className="text-sm text-[#6B7280]">
          {formatMessage({ id: "requests.details.notFound" })}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-[#EEEEEE] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="w-full flex flex-col items-center">
        <AddRequestFormHeader
          isRTL={isRTL}
          containerWidth={containerWidth}
          isMobile={isMobile}
          onBack={handleBack}
          onSave={handleSaveClick}
          isSaving={isSaving}
          titleKey={isEditMode ? "addRequest.editTitle" : undefined}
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
