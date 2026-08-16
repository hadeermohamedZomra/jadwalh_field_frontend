import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import {
  FiArrowLeft,
  FiMonitor,
  FiSmartphone,
  FiLayout,
  FiPlus,
  FiArrowRight,
} from "react-icons/fi";
import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove as sortableArrayMove } from "@dnd-kit/sortable";
import { DeleteConfirmationModal, SyncfusionButton, Modal } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import {
  useGetForms,
  useUpdateFormStructure,
  type FormDetail,
  type FormType,
  type FormStructurePayload,
  type FormStructureQuestionOptionPayload,
  type FormStructureQuestionPayload,
  type FormStructureSectionPayload,
} from "@/services/forms-service";
import {
  buildEfficientSchedulingPayload,
  normalizeBookingIntervalMinutes,
  normalizeDriveTimeMinutes,
  normalizeEarliestBusinessDays,
  normalizeFixedBufferMinutes,
  resolveEfficientSchedulingMode,
  type FormBuilderSettingsValues,
} from "./form-builder-settings";
import { extractFormUuidFromShareUrl } from "./form-share-links";
import {
  collectDisabledActionTypes,
  findPaletteItem,
  isBookingActionType,
  type FormQuestionCategory,
} from "./form-builder-catalog";
import {
  FormQuestionType,
  isAlwaysRequiredQuestionType,
  normalizeFormQuestionType,
  resolveFormQuestionCategory,
} from "./form-question-type-enum";
import { FormBuilderManagePanel } from "./FormBuilderManagePanel";
import {
  ServiceAreaMapEditor,
  SERVICE_AREA_DEFAULT_CENTER,
  type ServiceAreaCenter,
} from "./ServiceAreaMapEditor";
import {
  FormBuilderCanvas,
  type FormBuilderCanvasSection,
} from "./FormBuilderCanvas";
import { FormBuilderCanvasSkeleton } from "./FormBuilderCanvasSkeleton";
import { FormBuilderPublicPreview } from "./FormBuilderPublicPreview";
import { PaletteDragPreview } from "./FormBuilderPaletteItemRow";
import {
  getBackendErrorMessage,
  getBackendValidationErrors,
} from "@/utils/form-errors";
import {
  createDefaultQuestionOptions,
  questionTypeUsesOptions,
  type FormQuestionOption,
} from "./form-builder-question-options";
import {
  defaultFormConfirmationMessageConfig,
  isConfirmationMessageQuestionType,
  isValidConfirmationRedirectUrl,
  resolveHydratedConfirmationMessageConfig,
  type FormConfirmationMessageConfig,
} from "./form-builder-confirmation";
import {
  canDeleteStandardizedQuestion,
  collectUsedStandardizedTypes,
  isStandardizedTypeAvailable,
} from "./form-builder-standardized-rules";
import {
  ADD_SECTION_DRAG_ID,
  FORM_CANVAS_DROP_ID,
  formBuilderCollisionDetection,
  parsePaletteDragId,
  parseSectionDropId,
  parseSectionSortId,
  parseQuestionSortId,
  parseSectionGapId,
  parseQuestionGapId,
  isQuestionDropLockedSection,
  resetFormBuilderDndCollisionState,
  type FormBuilderAddQuestionPayload,
} from "./form-builder-dnd";
import { hydrateFormFromDetail } from "./form-builder-hydrate";
import { validateFormStructure } from "./form-builder-structure-validation";
import {
  defaultQuestionSettingsForType,
  serializeQuestionSettingsForPayload,
} from "./form-builder-question-settings";
import {
  getBuilderSectionTitle,
  resolveHydratedSectionTitle,
} from "./form-builder-section-titles";
import {
  getDefaultBuilderQuestionTitle,
  resolveHydratedQuestionTitle,
} from "./form-builder-question-titles";
import {
  normalizeBuilderBookableUser,
  normalizeBuilderProduct,
  type FormBuilderBookableUser,
} from "./form-builder-action-question-shared";
import type { ProductServiceItem } from "@/modules/requests/components/types";

type ViewMode = "desktop" | "mobile";
type BuilderSurface = "edit" | "preview";

interface FormQuestion {
  id: string;
  category: FormQuestionCategory;
  type: string;
  label: string;
  questionTitle: string;
  required: boolean;
  isDeletable: boolean;
  settings?: unknown;
  products: ProductServiceItem[];
  bookableUsers: FormBuilderBookableUser[];
  options: FormQuestionOption[];
  /** Checkbox: false = question beside checkbox until user adds options below. */
  checkboxStackedOptions?: boolean;
  /** When true, canvas renders this question in focus-in (edit) mode. */
  isEditing?: boolean;
}

interface FormSection {
  id: string;
  key?: string;
  sectionType?: string;
  title: string;
  isDeletable: boolean;
  settings?: Record<string, unknown> | null;
  questions: FormQuestion[];
}

interface FormBuilderPageProps {
  form: FormDetail;
  formTitle: string;
  onCancel: () => void;
}

export function FormBuilderPage({
  form,
  formTitle,
  onCancel,
}: FormBuilderPageProps) {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const formId = form.id;
  const { data: formsList = [] } = useGetForms();
  const formShareUrl = useMemo(() => {
    const fromShow = form.share_url?.trim();
    if (fromShow) return fromShow;
    // Fallback to list payload (same source as ShareFormOptionsModal).
    return (
      formsList.find((item) => item.id === formId)?.share_url?.trim() || ""
    );
  }, [form.share_url, formId, formsList]);
  const formShareUuid = useMemo(
    () =>
      form.uuid?.trim() ||
      extractFormUuidFromShareUrl(formShareUrl) ||
      formsList.find((item) => item.id === formId)?.uuid?.trim() ||
      "",
    [form.uuid, formId, formShareUrl, formsList],
  );

  const [viewMode, setViewMode] = useState<ViewMode>("desktop");
  const [builderSurface, setBuilderSurface] = useState<BuilderSurface>("edit");
  const updateFormStructure = useUpdateFormStructure();
  const [settings, setSettings] = useState<FormBuilderSettingsValues>(() => ({
    title: form.title ?? formTitle,
    description: form.description ?? "",
    formPagesEnabled: form.form_pages_enabled ?? true,
    isDefault: form.is_default === true,
    requireAssessmentApproval: form.require_assessment_approval ?? true,
    serviceAreaEnabled: form.service_area?.is_enabled ?? form.service_area_enabled ?? false,
    earliestBusinessDays: normalizeEarliestBusinessDays(
      form.earliest_availability_days,
    ),
    bookingIntervalMinutes: normalizeBookingIntervalMinutes(
      form.booking_interval_minutes,
    ),
    efficientSchedulingMode: resolveEfficientSchedulingMode(form.efficient_scheduling),
    driveTimeMinutes: normalizeDriveTimeMinutes(
      form.efficient_scheduling?.drive_time_minutes,
    ),
    fixedBufferMinutes: normalizeFixedBufferMinutes(
      form.efficient_scheduling?.buffer_minutes,
    ),
  }));

  useEffect(() => {
    setSettings((prev) => ({
      ...prev,
      title: form.title ?? formTitle,
      description: form.description ?? "",
      formPagesEnabled: form.form_pages_enabled ?? prev.formPagesEnabled,
      isDefault: form.is_default === true,
      requireAssessmentApproval:
        form.require_assessment_approval ?? prev.requireAssessmentApproval,
      serviceAreaEnabled:
        form.service_area?.is_enabled ??
        form.service_area_enabled ??
        prev.serviceAreaEnabled,
      earliestBusinessDays: normalizeEarliestBusinessDays(
        form.earliest_availability_days,
        prev.earliestBusinessDays,
      ),
      bookingIntervalMinutes: normalizeBookingIntervalMinutes(
        form.booking_interval_minutes,
        prev.bookingIntervalMinutes,
      ),
      efficientSchedulingMode: resolveEfficientSchedulingMode(
        form.efficient_scheduling,
      ),
      driveTimeMinutes: normalizeDriveTimeMinutes(
        form.efficient_scheduling?.drive_time_minutes,
        prev.driveTimeMinutes,
      ),
      fixedBufferMinutes: normalizeFixedBufferMinutes(
        form.efficient_scheduling?.buffer_minutes,
        prev.fixedBufferMinutes,
      ),
    }));
  }, [form, formTitle]);

  const handleSettingsChange = useCallback(
    (patch: Partial<FormBuilderSettingsValues>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
    },
    [],
  );
  const [serviceAreaCenter, setServiceAreaCenter] =
    useState<ServiceAreaCenter>(SERVICE_AREA_DEFAULT_CENTER);
  const [serviceAreaRadiusKm, setServiceAreaRadiusKm] = useState(5);
  const [showServiceAreaPopup, setShowServiceAreaPopup] = useState(false);
  const [searchLocation, setSearchLocation] = useState("");
  const [zoneRadius, setZoneRadius] = useState(5);
  const [zoneCenter, setZoneCenter] =
    useState<ServiceAreaCenter>(SERVICE_AREA_DEFAULT_CENTER);

  useEffect(() => {
    const sa = form?.service_area;
    if (sa == null) {
      setSettings((prev) => ({
        ...prev,
        serviceAreaEnabled: form?.service_area_enabled ?? prev.serviceAreaEnabled,
      }));
      return;
    }
    setSettings((prev) => ({
      ...prev,
      serviceAreaEnabled:
        sa.is_enabled ?? form?.service_area_enabled ?? prev.serviceAreaEnabled,
    }));
    if (sa.latitude != null && sa.longitude != null) {
      setServiceAreaCenter({ lat: sa.latitude, lng: sa.longitude });
    }
    if (sa.diameter_km != null) {
      setServiceAreaRadiusKm(sa.diameter_km);
    }
  }, [form?.service_area, form?.service_area_enabled]);

  const openServiceAreaPopup = useCallback(() => {
    setSettings((prev) =>
      prev.serviceAreaEnabled ? prev : { ...prev, serviceAreaEnabled: true },
    );
    setZoneRadius(serviceAreaRadiusKm);
    setZoneCenter(serviceAreaCenter);
    setSearchLocation("");
    setShowServiceAreaPopup(true);
  }, [serviceAreaCenter, serviceAreaRadiusKm]);

  const resetServiceAreaDraft = useCallback(() => {
    setZoneCenter(SERVICE_AREA_DEFAULT_CENTER);
    setZoneRadius(5);
    setSearchLocation("");
  }, []);

  const [sections, setSections] = useState<FormSection[]>([]);
  const [hydratedFormId, setHydratedFormId] = useState<number | null>(null);
  const [activeDrag, setActiveDrag] =
    useState<FormBuilderAddQuestionPayload | null>(null);
  const [activeSectionDrag, setActiveSectionDrag] = useState<string | null>(
    null,
  );
  const [activeQuestionDrag, setActiveQuestionDrag] = useState<string | null>(
    null,
  );
  const [isDraggingAddSection, setIsDraggingAddSection] = useState(false);
  const [focusedQuestion, setFocusedQuestion] = useState<{
    sectionId: string;
    questionId: string;
    mode: "in" | "out";
  } | null>(null);
  const [focusedSection, setFocusedSection] = useState<{
    sectionId: string;
    mode: "in" | "out";
  } | null>(null);
  const [pendingSectionTitleEditId, setPendingSectionTitleEditId] = useState<
    string | null
  >(null);
  const [pendingQuestionTitleSelect, setPendingQuestionTitleSelect] = useState<{
    questionId: string;
    token: number;
  } | null>(null);
  /** While set, canvas always renders this question in focus-in (edit) mode. */
  const [forceQuestionEdit, setForceQuestionEdit] = useState<{
    sectionId: string;
    questionId: string;
  } | null>(null);
  const requestQuestionTitleSelect = useCallback((questionId: string) => {
    setPendingQuestionTitleSelect((prev) => ({
      questionId,
      token: (prev?.token ?? 0) + 1,
    }));
  }, []);
  const consumePendingQuestionTitleSelect = useCallback(() => {
    setPendingQuestionTitleSelect(null);
  }, []);
  /** Ignore canvas background clicks after drop so focus-in is not demoted to focus-out. */
  const suppressCanvasBlurUntilRef = useRef(0);
  const titleSelectTimeoutsRef = useRef<number[]>([]);
  const focusQuestionInAndSelectTitle = useCallback(
    (sectionId: string, questionId: string) => {
      suppressCanvasBlurUntilRef.current = Date.now() + 2500;
      setForceQuestionEdit({ sectionId, questionId });
      setFocusedSection(null);
      setFocusedQuestion({ sectionId, questionId, mode: "in" });
      // Persist edit mode on the question so drop races cannot leave it in view mode.
      setSections((prev) =>
        prev.map((section) => ({
          ...section,
          questions: section.questions.map((question) => ({
            ...question,
            isEditing: question.id === questionId,
          })),
        })),
      );
      requestQuestionTitleSelect(questionId);

      titleSelectTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
      titleSelectTimeoutsRef.current = [];

      const trySelect = () => {
        const input = document.querySelector<HTMLInputElement>(
          `[data-question-id="${CSS.escape(questionId)}"] [data-question-title-input]`,
        );
        if (!input) return false;
        input.focus({ preventScroll: true });
        input.select();
        try {
          input.setSelectionRange(0, input.value.length);
        } catch {
          // ignore
        }
        return document.activeElement === input;
      };

      // Block the drag's trailing mouseup/pointerup from clearing the selection.
      const preserveSelection = (event: Event) => {
        event.preventDefault();
        trySelect();
      };
      document.addEventListener("mouseup", preserveSelection, true);
      document.addEventListener("pointerup", preserveSelection, true);
      titleSelectTimeoutsRef.current.push(
        window.setTimeout(() => {
          document.removeEventListener("mouseup", preserveSelection, true);
          document.removeEventListener("pointerup", preserveSelection, true);
        }, 500),
      );

      for (const ms of [0, 30, 80, 160, 280, 450, 700]) {
        titleSelectTimeoutsRef.current.push(
          window.setTimeout(() => {
            trySelect();
          }, ms),
        );
      }
    },
    [requestQuestionTitleSelect],
  );
  useEffect(() => {
    return () => {
      titleSelectTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const canvasFocusedQuestion = useMemo(() => {
    if (forceQuestionEdit) {
      return {
        sectionId: forceQuestionEdit.sectionId,
        questionId: forceQuestionEdit.questionId,
        mode: "in" as const,
      };
    }
    return focusedQuestion;
  }, [forceQuestionEdit, focusedQuestion]);

  const clearQuestionEditing = useCallback(() => {
    setForceQuestionEdit(null);
    setSections((prev) => {
      let changed = false;
      const next = prev.map((section) => ({
        ...section,
        questions: section.questions.map((question) => {
          if (!question.isEditing) return question;
          changed = true;
          return { ...question, isEditing: false };
        }),
      }));
      return changed ? next : prev;
    });
  }, []);

  const [pendingSelectServiceDelete, setPendingSelectServiceDelete] = useState<{
    sectionId: string;
    questionId?: string;
  } | null>(null);
  const [showDefaultSelectServiceDeleteWarning, setShowDefaultSelectServiceDeleteWarning] =
    useState(false);
  const [pendingAddressDelete, setPendingAddressDelete] = useState<{
    sectionId: string;
    questionId: string;
    formKind: "job" | "assessment";
  } | null>(null);
  const [showDefaultAddressDeleteWarning, setShowDefaultAddressDeleteWarning] =
    useState(false);
  const [showDefaultBookingDeleteWarning, setShowDefaultBookingDeleteWarning] =
    useState(false);
  const [managePanelTab, setManagePanelTab] = useState<
    "addQuestions" | "settings"
  >("addQuestions");

  const [confirmationMessage, setConfirmationMessage] =
    useState<FormConfirmationMessageConfig>(() =>
      defaultFormConfirmationMessageConfig(),
    );

  const [confirmationSectionId, setConfirmationSectionId] = useState<
    string | null
  >(null);

  const [sectionErrors, setSectionErrors] = useState<Record<string, string[]>>(
    {},
  );
  const [confirmationErrors, setConfirmationErrors] = useState<string[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 160, tolerance: 8 },
    }),
  );

  useEffect(() => {
    if (!form) return;
    if (hydratedFormId === form.id) return;
    const hydrated = hydrateFormFromDetail(form, intl);
    setSections(
      hydrated.sections.map((section) => ({
        ...section,
        questions: section.questions.map((question) => ({
          ...question,
          products: question.products
            .map(normalizeBuilderProduct)
            .filter(Boolean) as ProductServiceItem[],
          bookableUsers: question.bookableUsers
            .map(normalizeBuilderBookableUser)
            .filter(Boolean) as FormBuilderBookableUser[],
        })),
      })),
    );
    setConfirmationMessage(hydrated.confirmation);
    setConfirmationSectionId(hydrated.confirmationSectionId ?? null);
    setHydratedFormId(form.id);
  }, [form, hydratedFormId, intl]);

  useEffect(() => {
    setSections((prev) =>
      prev.map((section) => ({
        ...section,
        title: resolveHydratedSectionTitle(intl, {
          rawTitle: section.title,
          key: section.key,
          sectionType: section.sectionType,
          questionTypes: section.questions.map((question) => question.type),
        }),
        questions: section.questions.map((question) => {
          const paletteItem = findPaletteItem(question.category, question.type);
          const localizedLabel = paletteItem
            ? intl.formatMessage({ id: paletteItem.labelKey })
            : question.type;

          const normalizedType = normalizeFormQuestionType(question.type);
          const keepRawBackendTitle =
            normalizedType === FormQuestionType.Address ||
            normalizedType === FormQuestionType.Email ||
            normalizedType === FormQuestionType.Phone;
          return {
            ...question,
            label: localizedLabel,
            // Address / email / phone keep the stored API title across locale switches.
            questionTitle: keepRawBackendTitle
              ? question.questionTitle.trim() || localizedLabel
              : resolveHydratedQuestionTitle(intl, {
                  rawTitle: question.questionTitle,
                  type: question.type,
                  fallbackLabel: localizedLabel,
                }),
          };
        }),
      })),
    );
    setConfirmationMessage((prev) =>
      resolveHydratedConfirmationMessageConfig(intl, prev),
    );
  }, [intl]);

  useEffect(() => {
    if (!updateFormStructure.isError) return;
    const apiErrors = getBackendValidationErrors(updateFormStructure.error);
    const bySection: Record<string, string[]> = {};
    let confirmationMessages: string[] = [];
    let hasSectionError = false;
    if (apiErrors && typeof apiErrors === "object") {
      for (const [key, value] of Object.entries(apiErrors)) {
        const match = key.match(/^sections\.(\d+)/);
        if (!match) continue;
        const index = parseInt(match[1], 10);
        if (!Number.isFinite(index)) continue;
        const messages = (Array.isArray(value) ? value : [value]).filter(
          (m): m is string => typeof m === "string" && m.trim().length > 0,
        );
        if (messages.length === 0) continue;
        if (index >= sections.length) {
          confirmationMessages = [...confirmationMessages, ...messages];
        } else {
          const section = sections[index];
          if (!section) continue;
          hasSectionError = true;
          bySection[section.id] = [
            ...(bySection[section.id] ?? []),
            ...messages,
          ];
        }
      }
    }
    setSectionErrors(bySection);
    setConfirmationErrors(confirmationMessages);
    if (!hasSectionError && confirmationMessages.length === 0) {
      toast.error(
        getBackendErrorMessage(updateFormStructure.error) ||
          intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    }
  }, [intl, sections, updateFormStructure.error, updateFormStructure.isError]);

  const hasNavigatedAfterSave = useRef(false);

  useEffect(() => {
    if (!updateFormStructure.isSuccess) return;
    if (hasNavigatedAfterSave.current) return;
    hasNavigatedAfterSave.current = true;
    onCancel();
  }, [onCancel, updateFormStructure.isSuccess]);

  const usedStandardizedTypes = useMemo(
    () => collectUsedStandardizedTypes(sections),
    [sections],
  );

  const disabledActionTypes = useMemo(
    () => collectDisabledActionTypes(sections),
    [sections],
  );

  const canDeleteQuestion = useCallback(
    (sectionId: string, questionId: string) => {
      for (const section of sections) {
        if (section.id !== sectionId) continue;
        const question = section.questions.find((q) => q.id === questionId);
        if (!question) return true;
        if (!question.isDeletable) return false;
        return canDeleteStandardizedQuestion(question.type, sections);
      }
      return true;
    },
    [sections],
  );

  const openBuilderPreview = useCallback(() => {
    const redirect = confirmationMessage.redirectUrl.trim();
    if (
      redirect &&
      !isValidConfirmationRedirectUrl(confirmationMessage.redirectUrl)
    ) {
      toast.error(
        intl.formatMessage({
          id: "settings.requestsBookings.confirmation.redirectUrlInvalid",
        }),
      );
      return;
    }
    setBuilderSurface("preview");
  }, [confirmationMessage.redirectUrl, intl]);

  const buildQuestion = useCallback(
    ({ category, type }: FormBuilderAddQuestionPayload): FormQuestion => {
      const questionType = normalizeFormQuestionType(type);
      const questionCategory = resolveFormQuestionCategory(questionType);
      const paletteItem = findPaletteItem(
        category ?? questionCategory,
        questionType,
      );
      const label = paletteItem
        ? intl.formatMessage({ id: paletteItem.labelKey })
        : questionType;
      return {
        id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        category: category ?? questionCategory,
        type: questionType,
        label,
        questionTitle:
          questionCategory === "standardized"
            ? label
            : questionCategory === "action"
              ? getDefaultBuilderQuestionTitle(intl, questionType)
              : intl.formatMessage({
                  id: "settings.requestsBookings.defaultQuestionTitle",
                }),
        required: questionType === FormQuestionType.ProductsServices,
        isDeletable: true,
        settings: defaultQuestionSettingsForType(questionType),
        products: [],
        bookableUsers: [],
        options: questionTypeUsesOptions(questionType)
          ? createDefaultQuestionOptions(intl, questionType)
          : [],
        checkboxStackedOptions:
          questionType === FormQuestionType.Checkbox ? false : undefined,
        isEditing: false,
      };
    },
    [intl],
  );

  const addQuestionToSection = useCallback(
    (
      sectionId: string | null,
      payload: FormBuilderAddQuestionPayload,
      insertIndex?: number,
    ) => {
      const normalizedType = normalizeFormQuestionType(payload.type);
      if (isConfirmationMessageQuestionType(normalizedType)) {
        return;
      }
      if (disabledActionTypes.has(normalizedType)) {
        return;
      }
      const question = {
        ...buildQuestion(payload),
        isEditing: true,
      };
      setFocusedSection(null);
      const focusTarget: {
        sectionId: string;
        questionId: string;
        ready: boolean;
      } = {
        sectionId: "",
        questionId: "",
        ready: false,
      };
      setSections((prev) => {
        const used = collectUsedStandardizedTypes(prev);
        if (!isStandardizedTypeAvailable(normalizedType, used)) {
          return prev;
        }

        let next: FormSection[];

        if (isBookingActionType(normalizedType)) {
          // Booking questions always live alone in a new section at the end
          // of the form; the drop target is ignored.
          next = prev;
          if (normalizedType === FormQuestionType.JobBooking) {
            const hasProductsQuestion = prev.some((s) =>
              s.questions.some(
                (q) =>
                  normalizeFormQuestionType(q.type) ===
                  FormQuestionType.ProductsServices,
              ),
            );
            if (!hasProductsQuestion) {
              const productsQuestion = buildQuestion({
                category: "action",
                type: FormQuestionType.ProductsServices,
              });
              const selectServiceSection: FormSection = {
                id: `section_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                key: "select_service",
                title: getBuilderSectionTitle(intl, {
                  key: "select_service",
                  questionTypes: [FormQuestionType.ProductsServices],
                }),
                isDeletable: true,
                settings: null,
                questions: [productsQuestion],
              };
              next = [...prev];
              next.splice(0, 0, selectServiceSection);
            }
          }
          const hasAddressQuestion = next.some((s) =>
            s.questions.some(
              (q) =>
                normalizeFormQuestionType(q.type) ===
                FormQuestionType.Address,
            ),
          );
          if (!hasAddressQuestion) {
            const addressQuestion = buildQuestion({
              category: "standardized",
              type: FormQuestionType.Address,
            });
            const contactIndex = next.findIndex(
              (s) =>
                s.key === "contact" ||
                s.questions.some(
                  (q) =>
                    normalizeFormQuestionType(q.type) ===
                    FormQuestionType.FirstName,
                ),
            );
            if (contactIndex >= 0) {
              next = next.map((s, i) =>
                i === contactIndex
                  ? { ...s, questions: [...s.questions, addressQuestion] }
                  : s,
              );
            } else {
              let lastContentIndex = -1;
              for (let i = next.length - 1; i >= 0; i -= 1) {
                if (next[i].sectionType !== "booking") {
                  lastContentIndex = i;
                  break;
                }
              }
              if (lastContentIndex === -1) {
                next = [
                  ...next,
                  {
                    id: `section_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                    title: getBuilderSectionTitle(intl, {
                      questionTypes: [FormQuestionType.Address],
                    }),
                    isDeletable: true,
                    settings: null,
                    questions: [addressQuestion],
                  },
                ];
              } else {
                next = next.map((s, i) =>
                  i === lastContentIndex
                    ? { ...s, questions: [...s.questions, addressQuestion] }
                    : s,
                );
              }
            }
          }
          next = [
            ...next,
            {
              id: `section_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              key:
                normalizedType === FormQuestionType.AssessmentBooking
                  ? "schedule_assessment"
                  : "schedule_job",
              sectionType: "booking",
              title: getBuilderSectionTitle(intl, {
                key:
                  normalizedType === FormQuestionType.AssessmentBooking
                    ? "schedule_assessment"
                    : "schedule_job",
                sectionType: "booking",
                questionTypes: [normalizedType],
              }),
              isDeletable: true,
              settings: null,
              questions: [question],
            },
          ];
        } else {
          // Non-booking questions never land inside a locked section
          // (booking or confirmation); a locked-section drop target falls
          // back to the last unlocked content section.
          let targetIndex = -1;
          if (sectionId) {
            const idx = prev.findIndex((s) => s.id === sectionId);
            if (idx >= 0 && !isQuestionDropLockedSection(prev[idx])) {
              targetIndex = idx;
            }
          }
          if (targetIndex === -1) {
            for (let i = prev.length - 1; i >= 0; i -= 1) {
              if (!isQuestionDropLockedSection(prev[i])) {
                targetIndex = i;
                break;
              }
            }
          }
          if (targetIndex === -1) {
            const newSection: FormSection = {
              id: `section_${Date.now()}`,
              title: intl.formatMessage({
                id: "settings.requestsBookings.defaultSectionTitle",
              }),
              isDeletable: true,
              settings: null,
              questions: [question],
            };
            const firstBookingIndex = prev.findIndex(
              (s) => s.sectionType === "booking",
            );
            next = [...prev];
            next.splice(
              firstBookingIndex === -1 ? next.length : firstBookingIndex,
              0,
              newSection,
            );
          } else {
            next = prev.map((s, i) => {
              if (i !== targetIndex) return s;
              const questions = [...s.questions];
              if (insertIndex !== undefined && insertIndex >= 0) {
                questions.splice(insertIndex, 0, question);
              } else {
                questions.push(question);
              }
              return { ...s, questions };
            });
          }
        }

        const targetSection = next.find((s) =>
          s.questions.some((q) => q.id === question.id),
        );
        if (targetSection) {
          focusTarget.sectionId = targetSection.id;
          focusTarget.questionId = question.id;
          focusTarget.ready = true;
        }
        // Ensure only the dropped question is in edit mode on first paint.
        return next.map((section) => ({
          ...section,
          questions: section.questions.map((q) => ({
            ...q,
            isEditing: q.id === question.id,
          })),
        }));
      });
      if (focusTarget.ready) {
        focusQuestionInAndSelectTitle(
          focusTarget.sectionId,
          focusTarget.questionId,
        );
      }
    },
    [buildQuestion, disabledActionTypes, focusQuestionInAndSelectTitle, intl],
  );

  const addSection = useCallback(
    (insertIndex?: number) => {
      const newSection: FormSection = {
        id: `section_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: intl.formatMessage({
          id: "settings.requestsBookings.defaultSectionTitle",
        }),
        isDeletable: true,
        settings: null,
        questions: [],
      };
      setPendingSectionTitleEditId(newSection.id);
      setFocusedSection({ sectionId: newSection.id, mode: "in" });
      clearQuestionEditing();
      setFocusedQuestion(null);
      setSections((prev) => {
        const bookingSectionIndex = prev.findIndex(
          (section) => section.sectionType === "booking",
        );
        if (
          insertIndex !== undefined &&
          insertIndex >= 0 &&
          insertIndex <= prev.length
        ) {
          const copy = [...prev];
          copy.splice(
            bookingSectionIndex === -1
              ? insertIndex
              : Math.min(insertIndex, bookingSectionIndex),
            0,
            newSection,
          );
          return copy;
        }
        if (bookingSectionIndex === -1) {
          return [...prev, newSection];
        }
        const copy = [...prev];
        copy.splice(bookingSectionIndex, 0, newSection);
        return copy;
      });
    },
    [clearQuestionEditing, intl],
  );

  const isSelectServiceSection = useCallback((section: FormSection) => {
    return (
      section.key === "select_service" ||
      section.questions.some(
        (q) =>
          normalizeFormQuestionType(q.type) ===
          FormQuestionType.ProductsServices,
      )
    );
  }, []);

  const hasJobBookingQuestion = useCallback((items: FormSection[]) => {
    return items.some((section) =>
      section.questions.some(
        (question) =>
          normalizeFormQuestionType(question.type) ===
          FormQuestionType.JobBooking,
      ),
    );
  }, []);

  const isAssessmentBookingForm = form?.type === "assessment_booking";
  const isJobBookingForm = form?.type === "job_booking";

  const isBookingActionQuestionType = useCallback((type: string) => {
    const normalized = normalizeFormQuestionType(type);
    return (
      normalized === FormQuestionType.JobBooking ||
      normalized === FormQuestionType.AssessmentBooking
    );
  }, []);

  const isJobBookingQuestionType = useCallback((type: string) => {
    return normalizeFormQuestionType(type) === FormQuestionType.JobBooking;
  }, []);

  const isAssessmentBookingQuestionType = useCallback((type: string) => {
    return (
      normalizeFormQuestionType(type) === FormQuestionType.AssessmentBooking
    );
  }, []);

  const hasBookingQuestion = useMemo(
    () =>
      sections.some((section) =>
        section.questions.some((question) =>
          isBookingActionQuestionType(question.type),
        ),
      ),
    [isBookingActionQuestionType, sections],
  );

  const hasAssessmentBookingQuestion = useMemo(
    () =>
      sections.some((section) =>
        section.questions.some((question) =>
          isAssessmentBookingQuestionType(question.type),
        ),
      ),
    [isAssessmentBookingQuestionType, sections],
  );

  const hydrated = hydratedFormId === form.id;
  const effectiveIsBookingForm = hydrated && hasBookingQuestion;
  const effectiveIsAssessmentForm = hydrated && hasAssessmentBookingQuestion;

  useEffect(() => {
    if (hydratedFormId !== form.id) return;
    if (!effectiveIsBookingForm) return;
    setSettings((prev) =>
      prev.formPagesEnabled ? prev : { ...prev, formPagesEnabled: true },
    );
  }, [effectiveIsBookingForm, form.id, hydratedFormId]);

  useEffect(() => {
    if (hydratedFormId !== form.id) return;
    if (effectiveIsAssessmentForm) return;
    setSettings((prev) =>
      prev.requireAssessmentApproval
        ? { ...prev, requireAssessmentApproval: false }
        : prev,
    );
  }, [effectiveIsAssessmentForm, form.id, hydratedFormId]);

  const resolvePersistedFormType = useCallback((): FormType => {
    if (hasAssessmentBookingQuestion) return "assessment_booking";
    if (hasJobBookingQuestion(sections)) return "job_booking";
    // Removing address or the booking/schedule section drops booking questions
    // and converts former job/assessment forms to a request form.
    return "request";
  }, [hasAssessmentBookingQuestion, hasJobBookingQuestion, sections]);

  const removeSelectServiceAndDependentBooking = useCallback(
    (target: { sectionId: string; questionId?: string }) => {
      setSections(
        (prev) =>
          prev
            .map((section) => {
              const nextQuestions = section.questions.filter((q) => {
                if (isBookingActionQuestionType(q.type)) {
                  return false;
                }
                if (section.id === target.sectionId && target.questionId) {
                  return q.id !== target.questionId;
                }
                return true;
              });
              if (section.id === target.sectionId && !target.questionId) {
                return null;
              }
              if (
                section.sectionType === "booking" &&
                nextQuestions.length === 0
              ) {
                return null;
              }
              return {
                ...section,
                questions: nextQuestions,
              };
            })
            .filter(Boolean) as FormSection[],
      );
      setFocusedQuestion(null);
      setForceQuestionEdit(null);
      setFocusedSection(null);
    },
    [isBookingActionQuestionType],
  );

  const removeAddressAndDependentBooking = useCallback(
    (target: {
      sectionId: string;
      questionId: string;
      formKind: "job" | "assessment";
    }) => {
      // Job booking → remove "Schedule an Appointment"; assessment → remove
      // "Assessment Booking". Prefer the formKind match, but always clear any
      // booking-action leftovers so the form can become a request form.
      const isPrimaryDependent =
        target.formKind === "job"
          ? isJobBookingQuestionType
          : isAssessmentBookingQuestionType;
      setSections((prev) => {
        const next = prev
          .map((section) => {
            const hasPrimaryDependent = section.questions.some((q) =>
              isPrimaryDependent(q.type),
            );
            const hasAnyBooking = section.questions.some((q) =>
              isBookingActionQuestionType(q.type),
            );

            // Drop the locked booking section entirely (schedule / assessment).
            if (
              section.sectionType === "booking" &&
              (hasPrimaryDependent || hasAnyBooking)
            ) {
              return null;
            }

            const nextQuestions = section.questions.filter((q) => {
              if (
                section.id === target.sectionId &&
                q.id === target.questionId
              ) {
                return false;
              }
              if (isPrimaryDependent(q.type) || isBookingActionQuestionType(q.type)) {
                return false;
              }
              return true;
            });

            // Keep the address parent section even if address was its only
            // question. Only drop emptied sections that held booking questions.
            if (
              nextQuestions.length === 0 &&
              section.id !== target.sectionId &&
              (hasPrimaryDependent || hasAnyBooking)
            ) {
              return null;
            }

            return {
              ...section,
              questions: nextQuestions,
            };
          })
          .filter(Boolean) as FormSection[];
        setFocusedQuestion((focused) => {
          if (!focused) return null;
          const stillExists = next.some((section) =>
            section.questions.some((q) => q.id === focused.questionId),
          );
          return stillExists ? focused : null;
        });
        setForceQuestionEdit((forced) => {
          if (!forced) return null;
          const stillExists = next.some((section) =>
            section.questions.some((q) => q.id === forced.questionId),
          );
          return stillExists ? forced : null;
        });
        setFocusedSection((focused) => {
          if (!focused) return null;
          return next.some((section) => section.id === focused.sectionId)
            ? focused
            : null;
        });
        return next;
      });
    },
    [
      isAssessmentBookingQuestionType,
      isBookingActionQuestionType,
      isJobBookingQuestionType,
    ],
  );

  const deleteSection = useCallback(
    (sectionId: string) => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section || !section.isDeletable) return;
      if (isSelectServiceSection(section) && hasJobBookingQuestion(sections)) {
        if (settings.isDefault) {
          setShowDefaultSelectServiceDeleteWarning(true);
          return;
        }
        setPendingSelectServiceDelete({ sectionId });
        return;
      }
      if (section.sectionType === "booking" && settings.isDefault) {
        setShowDefaultBookingDeleteWarning(true);
        return;
      }
      // Removing Schedule an Appointment / Assessment Booking converts the form
      // to a request form on save (no booking questions left).
      setSections((prev) => prev.filter((s) => s.id !== sectionId));
      setFocusedSection((prev) =>
        prev?.sectionId === sectionId ? null : prev,
      );
      setFocusedQuestion((prev) => {
        if (!prev) return null;
        return prev.sectionId === sectionId ? null : prev;
      });
      setForceQuestionEdit((prev) => {
        if (!prev) return null;
        return prev.sectionId === sectionId ? null : prev;
      });
    },
    [hasJobBookingQuestion, isSelectServiceSection, sections, settings.isDefault],
  );

  const updateSectionTitle = useCallback((sectionId: string, title: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, title } : s)),
    );
  }, []);

  const deleteQuestion = useCallback(
    (sectionId: string, questionId: string) => {
      setSections((prev) => {
        const section = prev.find((s) => s.id === sectionId);
        const question = section?.questions.find((q) => q.id === questionId);
        if (
          section &&
          question &&
          hasJobBookingQuestion(prev) &&
          normalizeFormQuestionType(question.type) ===
            FormQuestionType.ProductsServices
        ) {
          if (settings.isDefault) {
            setShowDefaultSelectServiceDeleteWarning(true);
            return prev;
          }
          setPendingSelectServiceDelete({ sectionId, questionId });
          return prev;
        }
        if (
          question &&
          normalizeFormQuestionType(question.type) === FormQuestionType.Address
        ) {
          const hasAssessment = prev.some((s) =>
            s.questions.some((q) => isAssessmentBookingQuestionType(q.type)),
          );
          const hasJob = hasJobBookingQuestion(prev);
          const isBookingForm =
            isAssessmentBookingForm ||
            isJobBookingForm ||
            hasAssessment ||
            hasJob;

          if (settings.isDefault && isBookingForm) {
            setShowDefaultAddressDeleteWarning(true);
            return prev;
          }

          // Deleting address on a booking form also removes the dependent
          // Assessment Booking or Schedule an Appointment section.
          if (hasAssessment || isAssessmentBookingForm) {
            setPendingAddressDelete({
              sectionId,
              questionId,
              formKind: "assessment",
            });
            return prev;
          }
          if (hasJob || isJobBookingForm) {
            setPendingAddressDelete({
              sectionId,
              questionId,
              formKind: "job",
            });
            return prev;
          }
        }
        if (question && !question.isDeletable) {
          return prev;
        }
        if (question && !canDeleteStandardizedQuestion(question.type, prev)) {
          return prev;
        }
        // Removing Schedule / Assessment Booking section → request form on save.
        if (question && isBookingActionType(question.type)) {
          if (settings.isDefault) {
            setShowDefaultBookingDeleteWarning(true);
            return prev;
          }
          return prev.filter(
            (s) => s.id !== sectionId && s.sectionType !== "booking",
          );
        }
        return prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.filter((q) => q.id !== questionId),
              }
            : s,
        );
      });
      setFocusedQuestion((prev) =>
        prev?.questionId === questionId ? null : prev,
      );
      setForceQuestionEdit((prev) =>
        prev?.questionId === questionId ? null : prev,
      );
    },
    [
      hasJobBookingQuestion,
      isAssessmentBookingForm,
      isAssessmentBookingQuestionType,
      isJobBookingForm,
      settings.isDefault,
    ],
  );

  const handleQuestionFocusIn = useCallback(
    (sectionId: string, questionId: string) => {
      focusQuestionInAndSelectTitle(sectionId, questionId);
    },
    [focusQuestionInAndSelectTitle],
  );

  const handleSectionFocusIn = useCallback(
    (sectionId: string) => {
      clearQuestionEditing();
      setFocusedQuestion(null);
      setFocusedSection({ sectionId, mode: "in" });
    },
    [clearQuestionEditing],
  );

  const handleSectionTitleCommit = useCallback((sectionId: string) => {
    setFocusedSection({ sectionId, mode: "out" });
  }, []);

  const shouldSuppressCanvasBackgroundClick = useCallback(
    () => Date.now() < suppressCanvasBlurUntilRef.current,
    [],
  );

  const handleCanvasBackgroundClick = useCallback(() => {
    if (Date.now() < suppressCanvasBlurUntilRef.current) return;
    clearQuestionEditing();
    setFocusedQuestion((prev) => {
      if (!prev) return null;
      if (prev.mode === "in") {
        return { ...prev, mode: "out" };
      }
      return null;
    });
    setFocusedSection((prev) => {
      if (!prev) return null;
      if (prev.mode === "in") {
        return { ...prev, mode: "out" };
      }
      return null;
    });
  }, [clearQuestionEditing]);

  const handleConfirmationMessageChange = useCallback(
    (patch: Partial<FormConfirmationMessageConfig>) => {
      setConfirmationMessage((prev) => ({ ...prev, ...patch }));
    },
    [],
  );

  const toggleQuestionRequired = useCallback(
    (sectionId: string, questionId: string, required: boolean) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) =>
                  q.id === questionId
                    ? {
                        ...q,
                        required: isAlwaysRequiredQuestionType(q.type)
                          ? true
                          : required,
                      }
                    : q,
                ),
              }
            : s,
        ),
      );
    },
    [],
  );

  const updateQuestionTitle = useCallback(
    (sectionId: string, questionId: string, questionTitle: string) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) =>
                  q.id === questionId ? { ...q, questionTitle } : q,
                ),
              }
            : s,
        ),
      );
    },
    [],
  );

  const updateQuestionOptionLabel = useCallback(
    (
      sectionId: string,
      questionId: string,
      optionId: string,
      label: string,
    ) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) =>
                  q.id === questionId
                    ? {
                        ...q,
                        options: q.options.map((o) =>
                          o.id === optionId ? { ...o, label } : o,
                        ),
                      }
                    : q,
                ),
              }
            : s,
        ),
      );
    },
    [],
  );

  const removeQuestionOption = useCallback(
    (sectionId: string, questionId: string, optionId: string) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) => {
                  if (q.id !== questionId) return q;
                  const canRemove =
                    q.type === "checkbox"
                      ? q.options.some((o) => o.id === optionId)
                      : q.options.length > 1;
                  if (!canRemove) return q;
                  return {
                    ...q,
                    options: q.options.filter((o) => o.id !== optionId),
                  };
                }),
              }
            : s,
        ),
      );
    },
    [],
  );

  const addQuestionOption = useCallback(
    (sectionId: string, questionId: string) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) => {
                  if (q.id !== questionId) return q;
                  if (q.type === "checkbox" && !q.checkboxStackedOptions) {
                    return {
                      ...q,
                      checkboxStackedOptions: true,
                      options: [
                        {
                          id: `opt_${Date.now()}_1`,
                          label: intl.formatMessage({
                            id: "settings.requestsBookings.preview.sampleOption",
                          }),
                        },
                      ],
                    };
                  }
                  const n = q.options.length + 1;
                  const newOption: FormQuestionOption = {
                    id: `opt_${Date.now()}_${n}`,
                    label: intl.formatMessage(
                      {
                        id: "settings.requestsBookings.preview.optionNumber",
                      },
                      { number: n },
                    ),
                  };
                  return {
                    ...q,
                    options: [...q.options, newOption],
                  };
                }),
              }
            : s,
        ),
      );
    },
    [intl],
  );

  const updateLeadSourceOptions = useCallback(
    (sectionId: string, questionId: string, options: FormQuestionOption[]) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) =>
                  q.id === questionId ? { ...q, options } : q,
                ),
              }
            : s,
        ),
      );
    },
    [],
  );

  const updateQuestionProducts = useCallback(
    (sectionId: string, questionId: string, products: ProductServiceItem[]) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) =>
                  q.id === questionId ? { ...q, products } : q,
                ),
              }
            : s,
        ),
      );
    },
    [],
  );

  const updateQuestionBookableUsers = useCallback(
    (
      sectionId: string,
      questionId: string,
      bookableUsers: FormBuilderBookableUser[],
    ) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) =>
                  q.id === questionId ? { ...q, bookableUsers } : q,
                ),
              }
            : s,
        ),
      );
    },
    [],
  );

  const updateQuestionSettings = useCallback(
    (sectionId: string, questionId: string, settings: unknown) => {
      setSections((prev) =>
        prev.map((section) =>
          section.id === sectionId
            ? {
                ...section,
                questions: section.questions.map((question) =>
                  question.id === questionId
                    ? { ...question, settings }
                    : question,
                ),
              }
            : section,
        ),
      );
    },
    [],
  );

  const consumePendingSectionTitleEdit = useCallback(() => {
    setPendingSectionTitleEditId(null);
  }, []);

  const handleDragStart = (event: DragStartEvent) => {
    if (event.active.id === ADD_SECTION_DRAG_ID) {
      setIsDraggingAddSection(true);
      return;
    }
    const palettePayload = parsePaletteDragId(event.active.id);
    if (palettePayload) {
      setActiveDrag(palettePayload);
      return;
    }
    const sectionId = parseSectionSortId(event.active.id);
    if (sectionId) {
      setActiveSectionDrag(sectionId);
      return;
    }
    const questionInfo = parseQuestionSortId(event.active.id);
    if (questionInfo) {
      setActiveQuestionDrag(questionInfo.questionId);
    }
  };

  const moveSectionToGap = useCallback(
    (draggedSectionId: string, gapIndex: number) => {
      setSections((prev) => {
        const oldIdx = prev.findIndex((s) => s.id === draggedSectionId);
        if (oldIdx === -1) return prev;
        let newIdx = Math.min(Math.max(gapIndex, 0), prev.length);
        if (oldIdx < newIdx) newIdx -= 1;
        if (oldIdx === newIdx) return prev;
        const copy = [...prev];
        const [item] = copy.splice(oldIdx, 1);
        copy.splice(newIdx, 0, item);
        return copy;
      });
    },
    [],
  );

  const moveSection = useCallback((sectionId: string, direction: -1 | 1) => {
    setSections((prev) => {
      const oldIdx = prev.findIndex((s) => s.id === sectionId);
      if (oldIdx === -1) return prev;
      if (prev[oldIdx]?.sectionType === "booking") return prev;
      const newIdx = oldIdx + direction;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      if (prev[newIdx]?.sectionType === "booking") return prev;
      const copy = [...prev];
      const [item] = copy.splice(oldIdx, 1);
      copy.splice(newIdx, 0, item);
      return copy;
    });
  }, []);

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDrag(null);
    setActiveSectionDrag(null);
    setActiveQuestionDrag(null);
    setIsDraggingAddSection(false);
    resetFormBuilderDndCollisionState();

    if (String(event.active.id) === ADD_SECTION_DRAG_ID) {
      if (!event.over) return;
      const overId = String(event.over.id);
      const gapIndex = parseSectionGapId(overId);
      if (gapIndex !== null) {
        addSection(gapIndex);
        return;
      }
      if (overId === FORM_CANVAS_DROP_ID) {
        addSection();
      }
      return;
    }
    const palettePayload = parsePaletteDragId(event.active.id);
    if (palettePayload) {
      if (!event.over) return;
      const overId = String(event.over.id);

      // Job / assessment create a locked booking section at the end of the form.
      // They use section-gap targets (like Add section), never question gaps.
      if (isBookingActionType(palettePayload.type)) {
        const gapIndex = parseSectionGapId(overId);
        if (gapIndex !== null || overId === FORM_CANVAS_DROP_ID) {
          addQuestionToSection(null, palettePayload);
        }
        return;
      }

      const questionGap = parseQuestionGapId(overId);
      if (questionGap) {
        addQuestionToSection(
          questionGap.sectionId,
          palettePayload,
          questionGap.index,
        );
        return;
      }
      if (overId === FORM_CANVAS_DROP_ID) {
        addQuestionToSection(null, palettePayload);
        return;
      }
      const dropSectionId = parseSectionDropId(overId);
      if (dropSectionId) {
        addQuestionToSection(dropSectionId, palettePayload);
        return;
      }
      const sortSectionId = parseSectionSortId(overId);
      if (sortSectionId) {
        addQuestionToSection(sortSectionId, palettePayload);
        return;
      }
      return;
    }

    const draggedSectionId = parseSectionSortId(event.active.id);
    if (draggedSectionId) {
      if (!event.over) return;
      // The booking section is locked as the last section of the form.
      const draggedSection = sections.find((s) => s.id === draggedSectionId);
      if (draggedSection?.sectionType === "booking") return;
      const bookingSectionIndex = sections.findIndex(
        (s) => s.sectionType === "booking",
      );
      const overId = String(event.over.id);
      const gapIndex = parseSectionGapId(overId);
      if (gapIndex !== null) {
        if (bookingSectionIndex !== -1 && gapIndex > bookingSectionIndex) {
          return;
        }
        moveSectionToGap(draggedSectionId, gapIndex);
        return;
      }
      const overSectionId =
        parseSectionSortId(overId) ??
        parseSectionDropId(overId) ??
        parseQuestionSortId(overId)?.sectionId ??
        parseQuestionGapId(overId)?.sectionId;
      if (!overSectionId || overSectionId === draggedSectionId) return;
      const overSection = sections.find((s) => s.id === overSectionId);
      if (overSection?.sectionType === "booking") return;

      setSections((prev) => {
        const oldIdx = prev.findIndex((s) => s.id === draggedSectionId);
        const newIdx = prev.findIndex((s) => s.id === overSectionId);
        if (oldIdx === -1 || newIdx === -1) return prev;
        return sortableArrayMove(prev, oldIdx, newIdx);
      });
      return;
    }

    const draggedQuestion = parseQuestionSortId(event.active.id);
    if (!draggedQuestion || !event.over) return;

    const overStr = String(event.over.id);
    const overQuestion = parseQuestionSortId(overStr);
    const overSectionPalette = parseSectionDropId(overStr);
    const overQuestionGap = parseQuestionGapId(overStr);

    // Booking questions are locked in their end-of-form section: they cannot
    // be dragged out, and nothing else can be dragged in.
    const dragSourceSection = sections.find(
      (s) => s.id === draggedQuestion.sectionId,
    );
    const draggedQuestionData = dragSourceSection?.questions.find(
      (q) => q.id === draggedQuestion.questionId,
    );
    if (draggedQuestionData && isBookingActionType(draggedQuestionData.type)) {
      return;
    }
    const questionTargetSectionId =
      overQuestionGap?.sectionId ??
      overQuestion?.sectionId ??
      overSectionPalette;
    if (questionTargetSectionId) {
      const targetSection = sections.find(
        (s) => s.id === questionTargetSectionId,
      );
      if (targetSection?.sectionType === "booking") return;
    }

    const focusSectionId =
      questionTargetSectionId ?? draggedQuestion.sectionId;
    focusQuestionInAndSelectTitle(
      focusSectionId,
      draggedQuestion.questionId,
    );

    setSections((prev) => {
      const sourceSection = prev.find(
        (s) => s.id === draggedQuestion.sectionId,
      );
      if (!sourceSection) return prev;
      const qIdx = sourceSection.questions.findIndex(
        (q) => q.id === draggedQuestion.questionId,
      );
      if (qIdx === -1) return prev;

      const draggedType = normalizeFormQuestionType(
        sourceSection.questions[qIdx].type,
      );
      const nextInSource = sourceSection.questions[qIdx + 1];
      const isPairBlock =
        draggedType === FormQuestionType.FirstName &&
        nextInSource != null &&
        normalizeFormQuestionType(nextInSource.type) ===
          FormQuestionType.LastName;
      const blockLength = isPairBlock ? 2 : 1;

      const movedBlock = sourceSection.questions.splice(qIdx, blockLength);

      const insertAtGap = (
        targetSectionId: string,
        index: number,
      ): FormSection[] => {
        const targetSection = prev.find((s) => s.id === targetSectionId);
        if (!targetSection || isQuestionDropLockedSection(targetSection)) {
          sourceSection.questions.splice(qIdx, 0, ...movedBlock);
          return [...prev];
        }
        let insertAt = index;
        if (draggedQuestion.sectionId === targetSectionId && qIdx < insertAt) {
          insertAt -= blockLength;
        }
        insertAt = Math.max(
          0,
          Math.min(insertAt, targetSection.questions.length),
        );
        targetSection.questions.splice(insertAt, 0, ...movedBlock);
        return prev.map((s) => {
          if (s.id === sourceSection!.id) return { ...sourceSection! };
          if (s.id === targetSection.id) return { ...targetSection };
          return s;
        });
      };

      if (overQuestionGap) {
        return insertAtGap(overQuestionGap.sectionId, overQuestionGap.index);
      }

      if (overQuestion) {
        if (overQuestion.questionId === draggedQuestion.questionId) {
          sourceSection.questions.splice(qIdx, 0, ...movedBlock);
          return [...prev];
        }
        if (overQuestion.sectionId === draggedQuestion.sectionId) {
          const newQIdx = sourceSection.questions.findIndex(
            (q) => q.id === overQuestion.questionId,
          );
          if (newQIdx !== -1) {
            sourceSection.questions.splice(newQIdx, 0, ...movedBlock);
          } else {
            sourceSection.questions.push(...movedBlock);
          }
          return prev.map((s) =>
            s.id === sourceSection!.id ? { ...sourceSection! } : s,
          );
        }

        const targetSection = prev.find((s) => s.id === overQuestion.sectionId);
        if (targetSection && !isQuestionDropLockedSection(targetSection)) {
          const newQIdx = targetSection.questions.findIndex(
            (q) => q.id === overQuestion.questionId,
          );
          if (newQIdx !== -1) {
            targetSection.questions.splice(newQIdx, 0, ...movedBlock);
          } else {
            targetSection.questions.push(...movedBlock);
          }
          return prev.map((s) => {
            if (s.id === sourceSection!.id) return { ...sourceSection! };
            if (s.id === targetSection.id) return { ...targetSection };
            return s;
          });
        }
      }

      if (overSectionPalette) {
        const targetSection = prev.find((s) => s.id === overSectionPalette);
        if (targetSection && !isQuestionDropLockedSection(targetSection)) {
          targetSection.questions.push(...movedBlock);
          return prev.map((s) => {
            if (s.id === sourceSection!.id) return { ...sourceSection! };
            if (s.id === targetSection.id) return { ...targetSection };
            return s;
          });
        }
      }

      sourceSection.questions.splice(qIdx, 0, ...movedBlock);
      return [...prev];
    });
  };

  const handleDragCancel = () => {
    setActiveDrag(null);
    setActiveSectionDrag(null);
    setActiveQuestionDrag(null);
    setIsDraggingAddSection(false);
    resetFormBuilderDndCollisionState();
  };

  const numericId = (
    value: string | number | undefined,
  ): number | undefined => {
    if (value == null || value === "") return undefined;
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };

  const buildStructurePayload = useCallback((): FormStructurePayload => {
    const contentSections: FormStructureSectionPayload[] = sections.map(
      (s, sectionIndex) => ({
        ...(numericId(s.id) !== undefined ? { id: numericId(s.id) } : {}),
        key: s.key ?? null,
        title: s.title,
        section_type: s.sectionType ?? "content",
        sort_order: sectionIndex,
        is_deletable: s.isDeletable,
        settings: s.settings ?? null,
        questions: s.questions
          .filter((q) => !isConfirmationMessageQuestionType(q.type))
          .map((q, questionIndex) => {
            const question: FormStructureQuestionPayload = {
              ...(numericId(q.id) !== undefined ? { id: numericId(q.id) } : {}),
              type: q.type,
              title: q.questionTitle,
              sort_order: questionIndex,
              is_required: q.required,
              is_deletable: q.isDeletable,
              settings: serializeQuestionSettingsForPayload(q.settings, q.type),
            };
            const normalizedType = normalizeFormQuestionType(q.type);
            if (normalizedType === FormQuestionType.LeadSource) {
              question.options = q.options
                .map((o) => {
                  const isNewClientOption =
                    typeof o.id === "string" && o.id.startsWith("new-ls-");
                  const persistedOptionId = isNewClientOption
                    ? null
                    : (numericId(o.id) ?? null);

                  const leadSourceIdFromField =
                    o.lead_source_id != null &&
                    Number.isFinite(Number(o.lead_source_id)) &&
                    Number(o.lead_source_id) > 0
                      ? Number(o.lead_source_id)
                      : undefined;
                  const leadSourceIdFromNewId = isNewClientOption
                    ? numericId(o.id.slice("new-ls-".length))
                    : undefined;
                  const leadSourceId =
                    leadSourceIdFromField ?? leadSourceIdFromNewId;
                  if (leadSourceId == null) return null;

                  return {
                    id: persistedOptionId,
                    label: o.label,
                    lead_source_id: leadSourceId,
                  };
                })
                .filter(
                  (o): o is NonNullable<typeof o> => o != null,
                )
                .map((o, optionIndex) => ({
                  ...o,
                  sort_order: optionIndex,
                }));
            } else if (questionTypeUsesOptions(normalizedType)) {
              question.options = q.options.map((o, optionIndex) => {
                const option: FormStructureQuestionOptionPayload = {
                  ...(numericId(o.id) !== undefined
                    ? { id: numericId(o.id) }
                    : {}),
                  label: o.label,
                  sort_order: optionIndex,
                };
                return option;
              });
            } else {
              question.options = [];
            }
            const productIds = q.products
              .map((p) =>
                p.productId != null ? Number(p.productId) : Number(p.id),
              )
              .filter((n) => Number.isFinite(n) && n > 0);
            question.product_ids = productIds;
            const bookableUserIds = q.bookableUsers
              .map((u) => Number(u.id))
              .filter((n) => Number.isFinite(n) && n > 0);
            question.bookable_user_ids = bookableUserIds;
            return question;
          }),
      }),
    );

    contentSections.push({
      ...(numericId(confirmationSectionId ?? undefined) !== undefined
        ? { id: numericId(confirmationSectionId ?? undefined) }
        : {}),
      key: "confirmation",
      title: getBuilderSectionTitle(intl, {
        key: "confirmation",
        sectionType: "confirmation",
      }),
      section_type: "confirmation",
      sort_order: contentSections.length,
      is_deletable: false,
      settings: {
        message_title: confirmationMessage.messageTitle,
        message_description: confirmationMessage.messageDescription,
        custom_page_url: confirmationMessage.redirectUrl.trim() || null,
      },
      questions: [],
    });

    const persistedType = resolvePersistedFormType();
    const isRequestForm = persistedType === "request";
    const formPagesEnabled = isRequestForm ? settings.formPagesEnabled : true;
    const requireApproval =
      persistedType === "assessment_booking"
        ? settings.requireAssessmentApproval
        : false;

    return {
      title: settings.title.trim().slice(0, 100),
      description: settings.description.trim().slice(0, 500) || null,
      form_pages_enabled: formPagesEnabled,
      is_default: settings.isDefault,
      require_assessment_approval:
        persistedType === "assessment_booking" ? requireApproval : null,
      earliest_availability_days: isRequestForm
        ? null
        : settings.earliestBusinessDays,
      booking_interval_minutes: isRequestForm
        ? null
        : settings.bookingIntervalMinutes,
      service_area: {
        is_enabled: settings.serviceAreaEnabled,
        latitude: settings.serviceAreaEnabled ? serviceAreaCenter.lat : null,
        longitude: settings.serviceAreaEnabled ? serviceAreaCenter.lng : null,
        diameter_km: settings.serviceAreaEnabled ? serviceAreaRadiusKm : null,
      },
      efficient_scheduling: isRequestForm
        ? {
            is_enabled: null,
            mode: null,
            drive_time_minutes: null,
            buffer_minutes: null,
          }
        : buildEfficientSchedulingPayload(settings),
      sections: contentSections,
    };
  }, [
    confirmationMessage,
    confirmationSectionId,
    intl,
    resolvePersistedFormType,
    sections,
    serviceAreaCenter,
    serviceAreaRadiusKm,
    settings,
  ]);

  const handleSave = useCallback(() => {
    setSectionErrors({});
    setConfirmationErrors([]);

    const trimmedTitle = settings.title.trim();
    if (!trimmedTitle) {
      toast.error(
        intl.formatMessage({
          id: "settings.requestsBookings.formTitleRequired",
        }),
      );
      setManagePanelTab("settings");
      return;
    }

    const structureValidation = validateFormStructure(
      sections.map((s) => ({
        id: s.id,
        key: s.key,
        sectionType: s.sectionType,
        questions: s.questions
          .filter((q) => !isConfirmationMessageQuestionType(q.type))
          .map((q) => ({
            id: q.id,
            type: q.type,
            required: q.required,
            title: q.questionTitle,
            products: q.products,
          })),
      })),
      intl,
    );

    const confirmationErrors: string[] = [
      ...structureValidation.confirmationErrors,
    ];
    if (hydratedFormId != null && !confirmationSectionId) {
      confirmationErrors.push(
        intl.formatMessage({
          id: "settings.requestsBookings.structureValidation.confirmationRequired",
        }),
      );
    }

    const hasStructureErrors =
      !structureValidation.valid || confirmationErrors.length > 0;

    if (hasStructureErrors) {
      setSectionErrors(structureValidation.sectionErrors);
      setConfirmationErrors(confirmationErrors);
      const firstMessage =
        structureValidation.formErrors[0] ??
        confirmationErrors[0] ??
        Object.values(structureValidation.sectionErrors)[0]?.[0];
      if (firstMessage) {
        toast.error(firstMessage);
      }
      return;
    }

    const redirect = confirmationMessage.redirectUrl.trim();
    if (
      redirect &&
      !isValidConfirmationRedirectUrl(confirmationMessage.redirectUrl)
    ) {
      toast.error(
        intl.formatMessage({
          id: "settings.requestsBookings.confirmation.redirectUrlInvalid",
        }),
      );
      return;
    }

    updateFormStructure.mutate({ id: formId, ...buildStructurePayload() });
  }, [
    buildStructurePayload,
    confirmationMessage.redirectUrl,
    confirmationSectionId,
    formId,
    hydratedFormId,
    intl,
    sections,
    settings.title,
    updateFormStructure,
  ]);

  const canvasSections: FormBuilderCanvasSection[] = sections.map((s) => ({
    id: s.id,
    key: s.key,
    sectionType: s.sectionType,
    title: s.title,
    isDeletable: s.isDeletable,
    errors: sectionErrors[s.id],
    questions: s.questions
      .filter((q) => !isConfirmationMessageQuestionType(q.type))
      .map((q) => ({
        id: q.id,
        label: q.label,
        questionTitle: q.questionTitle,
        category: q.category,
        type: q.type,
        required: q.required,
        isDeletable: q.isDeletable,
        settings: q.settings,
        products: q.products,
        bookableUsers: q.bookableUsers,
        options: q.options,
        checkboxStackedOptions: q.checkboxStackedOptions,
        isEditing: q.isEditing === true,
      })),
  }));

  const overlayItem = activeDrag
    ? findPaletteItem(activeDrag.category, activeDrag.type)
    : null;

  const questionSortIdsBySection = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const s of sections) {
      const qs = s.questions.filter(
        (q) => !isConfirmationMessageQuestionType(q.type),
      );
      const ids: string[] = [];
      qs.forEach((q, i) => {
        const prevQ = qs[i - 1];
        const isLastNameInPair =
          prevQ != null &&
          normalizeFormQuestionType(prevQ.type) ===
            FormQuestionType.FirstName &&
          normalizeFormQuestionType(q.type) === FormQuestionType.LastName;
        if (isLastNameInPair) return;
        ids.push(`ques:${s.id}:${q.id}`);
      });
      map[s.id] = ids;
    }
    return map;
  }, [sections]);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#F9FAFB] px-2 sm:px-4 lg:px-6">
      <div className="relative flex shrink-0 flex-col gap-2 border-b border-[#E5E7EB] bg-white px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex shrink-0 items-center gap-1 text-sm text-[#111827] hover:text-[#111827] cursor-pointer bg-transparent border-0"
            aria-label={intl.formatMessage({
              id: "settings.requestsBookings.cancel",
            })}
          >
            {isRTL ? <FiArrowRight size={16} /> : <FiArrowLeft size={16} />}
          </button>
          <span className="min-w-0 truncate text-md font-medium text-[#111827]">
            {settings.title.trim() || formTitle}
          </span>
        </div>

        <div className="flex justify-center lg:absolute lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2">
          <div className="flex w-full max-w-md items-center rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] p-0.5 sm:w-auto">
            <button
              type="button"
              onClick={openBuilderPreview}
              className={`flex-1 px-4 py-1.5 text-sm font-medium rounded-md cursor-pointer transition-colors border-0 sm:flex-none sm:px-8 lg:px-12 ${
                builderSurface === "preview"
                  ? "bg-[#111827] text-white shadow-sm"
                  : "bg-transparent text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              {intl.formatMessage({
                id: "settings.requestsBookings.builderPreview",
              })}
            </button>
            <button
              type="button"
              onClick={() => setBuilderSurface("edit")}
              className={`flex-1 px-4 py-1.5 text-sm font-medium rounded-md cursor-pointer transition-colors border-0 sm:flex-none sm:px-8 lg:px-12 ${
                builderSurface === "edit"
                  ? "bg-[#111827] text-white shadow-sm"
                  : "bg-transparent text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              {intl.formatMessage({ id: "settings.requestsBookings.edit" })}
            </button>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2 lg:flex-1">
          <div className="flex items-center overflow-hidden rounded-lg border border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setViewMode("desktop")}
              className={`flex items-center gap-1 px-2.5 py-1.5 text-sm cursor-pointer transition-colors sm:px-3 ${
                viewMode === "desktop"
                  ? "bg-[#111827] text-white"
                  : "bg-white text-[#6B7280] hover:text-[#111827]"
              }`}
              aria-label={intl.formatMessage({
                id: "settings.requestsBookings.desktopView",
              })}
              title={intl.formatMessage({
                id: "settings.requestsBookings.desktopView",
              })}
            >
              <FiMonitor size={14} />
              <span className="hidden md:inline">
                {intl.formatMessage({
                  id: "settings.requestsBookings.desktopView",
                })}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("mobile")}
              className={`flex items-center gap-1 px-2.5 py-1.5 text-sm cursor-pointer transition-colors sm:px-3 ${
                viewMode === "mobile"
                  ? "bg-[#111827] text-white"
                  : "bg-white text-[#6B7280] hover:text-[#111827]"
              }`}
              aria-label={intl.formatMessage({
                id: "settings.requestsBookings.mobileView",
              })}
              title={intl.formatMessage({
                id: "settings.requestsBookings.mobileView",
              })}
            >
              <FiSmartphone size={14} />
              <span className="hidden md:inline">
                {intl.formatMessage({
                  id: "settings.requestsBookings.mobileView",
                })}
              </span>
            </button>
          </div>

          <SyncfusionButton
            variant="outline"
            className="rounded-lg"
            style={{ boxShadow: "none" }}
            onClick={onCancel}
          >
            {intl.formatMessage({ id: "settings.requestsBookings.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="primary"
            className="rounded-lg"
            style={{ boxShadow: "none" }}
            disabled={updateFormStructure.isPending}
            onClick={handleSave}
          >
            {intl.formatMessage({ id: "settings.requestsBookings.save" })}
          </SyncfusionButton>
        </div>
      </div>

      {builderSurface === "edit" ? (
        <DndContext
          sensors={sensors}
          collisionDetection={formBuilderCollisionDetection}
          measuring={{
            droppable: { strategy: MeasuringStrategy.Always },
          }}
          autoScroll={{
            threshold: { x: 0.12, y: 0.12 },
            acceleration: 12,
          }}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
            <div
              className={`flex min-h-0 min-w-0 flex-1 items-start overflow-y-auto ${
                viewMode === "mobile" ? "justify-center p-3 sm:p-6" : "p-0"
              } bg-[#f1f3f4]`}
            >
              {hydratedFormId !== form.id ? (
                <FormBuilderCanvasSkeleton viewMode={viewMode} />
              ) : (
                <FormBuilderCanvas
                  viewMode={viewMode}
                  sections={canvasSections}
                  questionSortIdsBySection={questionSortIdsBySection}
                  onDeleteSection={deleteSection}
                  onUpdateSectionTitle={updateSectionTitle}
                  onMoveSection={moveSection}
                  onDeleteQuestion={deleteQuestion}
                  onAddSection={addSection}
                  focusedQuestion={canvasFocusedQuestion}
                  focusedSection={focusedSection}
                  onSectionFocusIn={handleSectionFocusIn}
                  onSectionTitleCommit={handleSectionTitleCommit}
                  onQuestionFocusIn={handleQuestionFocusIn}
                  onToggleQuestionRequired={toggleQuestionRequired}
                  onUpdateQuestionTitle={updateQuestionTitle}
                  onUpdateQuestionOptionLabel={updateQuestionOptionLabel}
                  onRemoveQuestionOption={removeQuestionOption}
                  onAddQuestionOption={addQuestionOption}
                  onProductsChange={updateQuestionProducts}
                  onBookableUsersChange={updateQuestionBookableUsers}
                  onQuestionSettingsChange={updateQuestionSettings}
                  onCanvasBackgroundClick={handleCanvasBackgroundClick}
                  shouldSuppressCanvasBackgroundClick={
                    shouldSuppressCanvasBackgroundClick
                  }
                  canDeleteQuestion={canDeleteQuestion}
                  onLeadSourceOptionsChange={updateLeadSourceOptions}
                  pendingSectionTitleEditId={pendingSectionTitleEditId}
                  onPendingSectionTitleEditConsumed={
                    consumePendingSectionTitleEdit
                  }
                  pendingQuestionTitleSelect={pendingQuestionTitleSelect}
                  onPendingQuestionTitleSelectConsumed={
                    consumePendingQuestionTitleSelect
                  }
                  confirmationMessage={confirmationMessage}
                  onConfirmationMessageChange={handleConfirmationMessageChange}
                  confirmationErrors={confirmationErrors}
                />
              )}
            </div>

            <FormBuilderManagePanel
              usedStandardizedTypes={usedStandardizedTypes}
              disabledActionTypes={disabledActionTypes}
              onAddSection={() => addSection()}
              onAddQuestion={(payload) => addQuestionToSection(null, payload)}
              settings={settings}
              onSettingsChange={handleSettingsChange}
              isBookingForm={effectiveIsBookingForm}
              isAssessmentForm={effectiveIsAssessmentForm}
              hasBookingQuestion={hasBookingQuestion}
              isDefaultLocked={form.is_default === true}
              onEditServiceArea={openServiceAreaPopup}
              formUuid={formShareUuid || null}
              publicUrl={formShareUrl || null}
              formId={formId}
              activeTab={managePanelTab}
              onActiveTabChange={setManagePanelTab}
            />
          </div>

          <DragOverlay dropAnimation={null} style={{ cursor: "grabbing" }}>
            {isDraggingAddSection ? (
              <div className="flex w-[280px] items-center gap-3 rounded-lg border border-[#15803D] bg-white px-3 py-2.5 shadow-lg text-sm font-medium text-[#374151] scale-[1.02]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]">
                  <FiLayout size={16} />
                </span>
                <span className="flex items-center gap-1.5">
                  <FiPlus size={14} className="text-[#15803D]" />
                  {intl.formatMessage({
                    id: "settings.requestsBookings.addSection",
                  })}
                </span>
              </div>
            ) : overlayItem ? (
              <div className="scale-[1.02] shadow-lg rounded-lg">
                <PaletteDragPreview item={overlayItem} />
              </div>
            ) : activeSectionDrag ? (
              <div className="rounded-lg border border-[#15803D] bg-white px-4 py-2.5 shadow-lg text-sm font-semibold text-[#111827] scale-[1.02]">
                {sections.find((s) => s.id === activeSectionDrag)?.title ?? ""}
              </div>
            ) : activeQuestionDrag ? (
              <div className="rounded-lg border border-[#15803D] bg-white px-3 py-2 shadow-lg text-sm text-[#374151] scale-[1.02]">
                {(() => {
                  const allQuestions = sections.flatMap((s) => s.questions);
                  const qIndex = allQuestions.findIndex(
                    (q) => q.id === activeQuestionDrag,
                  );
                  const question = allQuestions[qIndex];
                  if (!question) return "";
                  const next = allQuestions[qIndex + 1];
                  const isPair =
                    normalizeFormQuestionType(question.type) ===
                      FormQuestionType.FirstName &&
                    next != null &&
                    normalizeFormQuestionType(next.type) ===
                      FormQuestionType.LastName;
                  if (isPair) {
                    return `${question.questionTitle} / ${next.questionTitle}`;
                  }
                  return question.questionTitle;
                })()}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <div
            className={`flex min-h-0 min-w-0 flex-1 items-start justify-center overflow-y-auto bg-[#F9FAFB] ${
              viewMode === "mobile" ? "p-3 sm:p-6" : "p-4 sm:p-6 md:p-10"
            }`}
          >
            <FormBuilderPublicPreview
              key={
                effectiveIsBookingForm || settings.formPagesEnabled
                  ? "pages-on"
                  : "pages-off"
              }
              formTitle={settings.title.trim() || formTitle}
              sections={canvasSections}
              formPagesEnabled={
                effectiveIsBookingForm ? true : settings.formPagesEnabled
              }
              viewMode={viewMode}
              confirmationMessage={confirmationMessage}
              showPostalCodeIntro={false}
            />
          </div>
        </div>
      )}
      <DeleteConfirmationModal
        isOpen={!!pendingSelectServiceDelete}
        title={intl.formatMessage({
          id: "settings.requestsBookings.deleteSelectServices.title",
        })}
        onConfirm={() => {
          if (pendingSelectServiceDelete) {
            removeSelectServiceAndDependentBooking(pendingSelectServiceDelete);
          }
          setPendingSelectServiceDelete(null);
        }}
        onClose={() => setPendingSelectServiceDelete(null)}
        cancelLabel={intl.formatMessage({
          id: "settings.requestsBookings.deleteSelectServices.cancel",
        })}
        confirmLabel={intl.formatMessage({
          id: "settings.requestsBookings.deleteSelectServices.confirm",
        })}
      >
        <div className="flex flex-col gap-3 text-sm text-[#374151]">
          <p>
            {intl.formatMessage({
              id: "settings.requestsBookings.deleteSelectServices.message",
            })}
          </p>
          <ul className="m-0 list-disc ps-5">
            <li>
              {intl.formatMessage({
                id: "settings.requestsBookings.deleteSelectServices.dependentDateTime",
              })}
            </li>
          </ul>
        </div>
      </DeleteConfirmationModal>
      <DeleteConfirmationModal
        isOpen={!!pendingAddressDelete}
        title={intl.formatMessage({
          id: "settings.requestsBookings.deleteAddress.title",
        })}
        maxWidth="480px"
        onConfirm={() => {
          if (pendingAddressDelete) {
            removeAddressAndDependentBooking(pendingAddressDelete);
          }
          setPendingAddressDelete(null);
        }}
        onClose={() => setPendingAddressDelete(null)}
        cancelLabel={intl.formatMessage({
          id: "settings.requestsBookings.deleteAddress.cancel",
        })}
        confirmLabel={intl.formatMessage({
          id: "settings.requestsBookings.deleteAddress.confirm",
        })}
      >
        <div className="flex flex-col gap-3 text-sm text-[#374151]">
          <p>
            {intl.formatMessage({
              id: "settings.requestsBookings.deleteAddress.dependentIntro",
            })}
          </p>
          <ul className="m-0 list-disc ps-5">
            <li>
              {intl.formatMessage({
                id: "settings.requestsBookings.deleteAddress.dependentDateTime",
              })}
            </li>
          </ul>
        </div>
      </DeleteConfirmationModal>
      <Modal
        isOpen={showDefaultAddressDeleteWarning}
        onClose={() => setShowDefaultAddressDeleteWarning(false)}
        title={intl.formatMessage({
          id: "settings.requestsBookings.deleteAddress.title",
        })}
        maxWidth="400px"
        closeButtonLabel={intl.formatMessage({
          id: "settings.requestsBookings.close",
        })}
        buttons={[
          {
            click: () => setShowDefaultAddressDeleteWarning(false),
            buttonModel: {
              isPrimary: true,
              content: intl.formatMessage({
                id: "settings.requestsBookings.close",
              }),
            },
          },
        ]}
      >
        <p className="m-0 text-sm text-[#374151]">
          {intl.formatMessage({
            id: "settings.requestsBookings.deleteAddress.defaultWarning",
          })}
        </p>
      </Modal>
      <Modal
        isOpen={showDefaultSelectServiceDeleteWarning}
        onClose={() => setShowDefaultSelectServiceDeleteWarning(false)}
        title={intl.formatMessage({
          id: "settings.requestsBookings.deleteSelectServices.title",
        })}
        maxWidth="400px"
        closeButtonLabel={intl.formatMessage({
          id: "settings.requestsBookings.close",
        })}
        buttons={[
          {
            click: () => setShowDefaultSelectServiceDeleteWarning(false),
            buttonModel: {
              isPrimary: true,
              content: intl.formatMessage({
                id: "settings.requestsBookings.close",
              }),
            },
          },
        ]}
      >
        <p className="m-0 text-sm text-[#374151]">
          {intl.formatMessage({
            id: "settings.requestsBookings.deleteSelectServices.defaultWarning",
          })}
        </p>
      </Modal>
      <Modal
        isOpen={showDefaultBookingDeleteWarning}
        onClose={() => setShowDefaultBookingDeleteWarning(false)}
        title={intl.formatMessage({
          id: "settings.requestsBookings.deleteBooking.title",
        })}
        maxWidth="400px"
        closeButtonLabel={intl.formatMessage({
          id: "settings.requestsBookings.close",
        })}
        buttons={[
          {
            click: () => setShowDefaultBookingDeleteWarning(false),
            buttonModel: {
              isPrimary: true,
              content: intl.formatMessage({
                id: "settings.requestsBookings.close",
              }),
            },
          },
        ]}
      >
        <p className="m-0 text-sm text-[#374151]">
          {intl.formatMessage({
            id: "settings.requestsBookings.deleteBooking.defaultWarning",
          })}
        </p>
      </Modal>
      <Modal
        isOpen={showServiceAreaPopup}
        onClose={() => setShowServiceAreaPopup(false)}
        title={intl.formatMessage({
          id: "settings.requestsBookings.serviceAreaPopupTitle",
        })}
        className="add-product-service-settings-modal"
        maxWidth="600px"
        closeButtonLabel={intl.formatMessage({
          id: "settings.requestsBookings.close",
        })}
        buttons={[
          {
            click: () => {
              setServiceAreaRadiusKm(zoneRadius);
              setServiceAreaCenter(zoneCenter);
              setShowServiceAreaPopup(false);
            },
            buttonModel: {
              isPrimary: true,
              content: intl.formatMessage({
                id: "settings.requestsBookings.save",
              }),
            },
          },
        ]}
      >
        <ServiceAreaMapEditor
          active={showServiceAreaPopup}
          searchText={searchLocation}
          onSearchTextChange={setSearchLocation}
          center={zoneCenter}
          onCenterChange={setZoneCenter}
          radiusKm={zoneRadius}
          onRadiusKmChange={setZoneRadius}
          onReset={resetServiceAreaDraft}
        />
      </Modal>
    </div>
  );
}
