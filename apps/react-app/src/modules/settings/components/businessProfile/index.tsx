import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useMediaQuery } from "usehooks-ts";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { getPermissions } from "@/store/profile.slice";
import {
  FieldErrorMessage,
  SyncfusionButton,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { FileUpload, type UploadedFile } from "@/components/shared/FileUpload";
import {
  useSetBusinessProfileBrand,
  useSetBusinessProfileEssential,
  useSetBusinessProfileSocial,
  useGetBusinessProfile,
} from "@/services/settings-service";
import {
  getBackendErrorMessage,
  setFormErrorsFromBackend,
} from "@/utils/form-errors";
import type { BusinessProfileApiResponse } from "@/services/types";
import { BusinessProfileSkeleton } from "./BusinessProfileSkeleton";

const LOGO_PATH_LIKE =
  /^(https?:\/\/|\/\/|\/|data:image|\.\/)/i;
const LOGO_FILE_EXT = /\.(jpe?g|png|gif|webp|svg|bmp)(\?|#|$)/i;

function looksLikeStoredLogoString(s: string): boolean {
  const t = s.trim();
  if (t.length < 2) return false;
  return LOGO_PATH_LIKE.test(t) || LOGO_FILE_EXT.test(t);
}

/**
 * Recursively find a logo URL in API payloads (backend field names differ).
 */
function findLogoUrlInUnknown(value: unknown, depth = 0): string {
  if (depth > 8 || value == null) return "";
  if (typeof value === "string") {
    return looksLikeStoredLogoString(value) ? value.trim() : "";
  }
  if (Array.isArray(value)) {
    for (const x of value) {
      const s = findLogoUrlInUnknown(x, depth + 1);
      if (s) return s;
    }
    return "";
  }
  if (typeof value === "object") {
    const o = value as Record<string, unknown>;
    for (const key of Object.keys(o)) {
      const k = key.toLowerCase();
      if (
        k.includes("logo") ||
        k.includes("image") ||
        k === "url" ||
        k === "path" ||
        k === "src"
      ) {
        const s = findLogoUrlInUnknown(o[key], depth + 1);
        if (s) return s;
      }
    }
    for (const v of Object.values(o)) {
      const s = findLogoUrlInUnknown(v, depth + 1);
      if (s) return s;
    }
  }
  return "";
}

/** Normalize logo URL from GET `brand_assets` (string, nested, or alt keys). */
function getBrandLogoUrl(
  brand: BusinessProfileApiResponse["brand_assets"] | undefined,
): string {
  if (!brand) return "";
  const b = brand as Record<string, unknown>;
  const direct =
    b.logo ??
    b.image_url ??
    b.image ??
    b.logo_url ??
    (typeof b.url === "string" ? b.url : undefined);
  if (typeof direct === "string") {
    const t = direct.trim();
    if (t) return t;
  }
  if (direct && typeof direct === "object" && "url" in (direct as object)) {
    const u = String((direct as { url?: string }).url ?? "").trim();
    if (u) return u;
  }
  return findLogoUrlInUnknown(brand) || "";
}

/**
 * Suggested filename for preview (FileUpload only shows an <img> when `name` looks
 * like an image — not e.g. "logo" with no extension).
 */
function fileNameFromLogoUrl(url: string): string {
  try {
    const path = new URL(url).pathname;
    const seg = path.split("/").pop() || "";
    if (/\.(jpe?g|png|gif|webp|bmp|svg)/i.test(seg)) return seg;
  } catch {
    /* relative or invalid */
  }
  return "";
}

/**
 * Build a FileUpload row for the server-stored logo (string URL or `{ url, name, size }`).
 */
function getServerLogoUploadItem(
  brand: BusinessProfileApiResponse["brand_assets"] | undefined,
): Pick<UploadedFile, "id" | "url" | "name" | "size"> | null {
  if (!brand) return null;
  const b = brand as Record<string, unknown>;
  const raw = b.logo;

  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const o = raw as Record<string, unknown>;
    const url = typeof o.url === "string" ? o.url.trim() : "";
    if (!url) return null;
    const nameFromApi =
      (typeof o.name === "string" && o.name.trim()) || fileNameFromLogoUrl(url);
    const name = nameFromApi || "image.png";
    const size =
      typeof o.size === "string" || typeof o.size === "number" ? o.size : 0;
    return { id: "server-logo", url, name, size };
  }
  if (typeof raw === "string") {
    const t = raw.trim();
    if (!t) return null;
    const name = fileNameFromLogoUrl(t) || "image.png";
    return { id: "server-logo", url: t, name, size: 0 };
  }

  const url = getBrandLogoUrl(brand);
  if (!url) return null;
  return {
    id: "server-logo",
    url,
    name: fileNameFromLogoUrl(url) || "image.png",
    size: 0,
  };
}

function getRouteScrollContainer(element: HTMLElement): HTMLElement | null {
  return element.closest<HTMLElement>(
    ".route-bounded-scroll-root, [data-route-scroll-container]",
  );
}

function clampScrollContainer(container: HTMLElement) {
  const maxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight);
  if (container.scrollTop > maxScrollTop) {
    container.scrollTop = maxScrollTop;
  }
}

function scrollFocusedFieldNearViewportTop(section: HTMLElement | null) {
  const activeElement = document.activeElement;
  if (!(section instanceof HTMLElement) || !(activeElement instanceof HTMLElement)) {
    return;
  }
  if (!section.contains(activeElement)) return;

  const scrollContainer = getRouteScrollContainer(activeElement);
  if (!scrollContainer) return;

  const containerRect = scrollContainer.getBoundingClientRect();
  const activeRect = activeElement.getBoundingClientRect();
  const viewport = window.visualViewport;
  const viewportBottom = Math.min(
    Math.round((viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight)),
    Math.round(window.innerHeight * 0.68),
  );
  const targetTop = Math.max(
    containerRect.top + 96,
    viewportBottom - activeRect.height - 80,
  );
  const nextScrollTop = Math.min(
    Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight),
    Math.max(0, scrollContainer.scrollTop + activeRect.top - targetTop),
  );

  if (Math.abs(nextScrollTop - scrollContainer.scrollTop) > 2) {
    scrollContainer.scrollTop = nextScrollTop;
  }
}

type BusinessProfileFormValues = {
  about: string;
  policies: string;
  services: string;
  primary_color: string;
  accent_color: string;
  facebook_url: string;
  instagram_url: string;
  linkedin_url: string;
  x_url: string;
  google_url: string;
  youtube_url: string;
  /** Server validation only (logo file is `logoFiles` in state) */
  logo: string;
};

const DEFAULTS: BusinessProfileFormValues = {
  about: "",
  policies: "",
  services: "",
  primary_color: "#fd323b",
  accent_color: "#15803d",
  facebook_url: "",
  instagram_url: "",
  linkedin_url: "",
  x_url: "",
  google_url: "",
  youtube_url: "",
  logo: "",
};
const MAX_ESSENTIAL_TEXT_LENGTH = 1000;

function parseHexColor(raw: string): string | null {
  const t = raw.trim();
  if (t.length === 0) return null;
  if (/^#[0-9A-Fa-f]{6}$/i.test(t)) {
    return `#${t.slice(1).toLowerCase()}`;
  }
  if (/^[0-9A-Fa-f]{6}$/i.test(t)) {
    return `#${t.toLowerCase()}`;
  }
  return null;
}

function logoSignatureFromFiles(files: UploadedFile[]): string {
  const first = files[0];
  if (!first) return "";
  if (first.file) {
    return `file:${first.file.name}:${first.file.size}:${first.file.lastModified}`;
  }
  return `url:${first.url ?? ""}`;
}

function SettingsPanelCard({
  title,
  children,
  onSave,
  canUpdate,
  isDisabled,
  isSaving,
}: {
  title: string;
  children: React.ReactNode;
  onSave: () => void;
  canUpdate: boolean;
  isDisabled: boolean;
  isSaving: boolean;
}) {
  const { formatMessage } = useIntl();
  return (
    <div className="w-full bg-white rounded-lg ring-[0.5px] ring-[#3C3C434A]">
      <div className="flex min-h-[52px] items-center justify-between gap-3 rounded-t-lg border-b-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] px-4 py-2 sm:py-0">
        <h2 className="min-w-0 flex-1 py-2.5 text-lg font-medium leading-snug text-[#111827] sm:py-3.5">
          {title}
        </h2>
        {canUpdate ? (
          <SyncfusionButton
            type="button"
            variant="primary"
            disabled={isSaving || isDisabled}
            onClick={onSave}
            className="client-form-header-primary-accent shrink-0"
          >
            {formatMessage({ id: "settings.update" })}
          </SyncfusionButton>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function ProfileTextarea({
  id,
  label,
  description,
  value,
  onChange,
  onBlur,
  name,
  placeholder,
  errorMessage,
  clearErrors,
}: {
  id: string;
  label: string;
  description: string;
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  name: string;
  clearErrors: (names: string | string[]) => void;
  placeholder: string;
  errorMessage?: string;
}) {
  const hasError = Boolean(errorMessage);
  return (
    <div
      className="flex flex-col gap-1"
      data-rhf-field-error={hasError ? "true" : undefined}
    >
      <h3 className="text-sm font-medium text-[#374151]">{label}</h3>
      <p className="text-xs leading-relaxed text-[#374151]">{description}</p>
      <div
        className={`h-[80px] overflow-hidden rounded-lg bg-white shadow-sm focus-within:border-[#060606] ${
          hasError
            ? "border border-red-400 focus-within:border-red-500"
            : "border border-[#D1D5DB] focus-within:border-[#060606]"
        }`}
      >
        <textarea
          id={id}
          name={name}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            clearErrors(name);
          }}
          onBlur={onBlur}
          rows={1}
          style={{ resize: "none" }}
          autoComplete="off"
          placeholder={placeholder}
          aria-invalid={hasError}
          className="box-border h-full min-h-0 w-full resize-none overflow-y-auto border-0 bg-[#F9FAFB] px-3 py-2.5 text-sm text-[#111827] outline-none focus:ring-0"
        />
      </div>
      {errorMessage ? (
        <FieldErrorMessage message={errorMessage} className="mt-1" />
      ) : null}
    </div>
  );
}

function BrandColorField({
  value,
  onChange,
  label,
  idPrefix,
  errorMessage,
}: {
  value: string;
  onChange: (hex: string) => void;
  label: string;
  idPrefix: string;
  errorMessage?: string;
}) {
  const { formatMessage } = useIntl();
  const [hexText, setHexText] = useState(value);
  const hexInputId = useId();
  const colorInputId = `${idPrefix}-picker`;
  const safeValue = parseHexColor(value) ?? "#000000";
  const hasError = Boolean(errorMessage);

  useEffect(() => {
    setHexText(safeValue.toUpperCase());
  }, [safeValue]);

  return (
    <div
      className="flex flex-col gap-1"
      data-rhf-field-error={hasError ? "true" : undefined}
    >
      <div
        className={`flex h-[56px] w-full overflow-hidden rounded-lg bg-white [color-scheme:light] ${
          hasError ? "border border-red-400" : "border border-[#E2E8F0]"
        }`}
      >
        {/* Left: solid color strip (opens native picker) — only outer card corners are rounded; right edge of strip is straight */}
        <div
          className="relative w-20 shrink-0 self-stretch [color-scheme:light]"
          style={{ backgroundColor: safeValue }}
        >
          <input
            id={colorInputId}
            type="color"
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none border-0 p-0 opacity-0 [color-scheme:light] [&::-webkit-color-swatch-wrapper]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
            value={safeValue}
            onChange={(e) => onChange(e.target.value.toLowerCase())}
            aria-label={formatMessage(
              { id: "settings.businessProfile.pickColor" },
              { label },
            )}
          />
        </div>
        {/* Right: bold hex, then label — 12px vertical, 12–16px horizontal like design */}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-2 px-3 [color-scheme:light]">
          <label
            className="sr-only text-sm font-normal text-[#000000]"
            htmlFor={hexInputId}
          >
            {formatMessage(
              { id: "settings.businessProfile.hexFor" },
              { label },
            )}
          </label>
          <input
            id={hexInputId}
            type="text"
            spellCheck={false}
            autoComplete="off"
            value={hexText}
            onChange={(e) => setHexText(e.target.value)}
            onBlur={() => {
              const p = parseHexColor(hexText);
              if (p) {
                onChange(p);
                setHexText(p.toUpperCase());
              } else {
                setHexText(safeValue.toUpperCase());
              }
            }}
            className="w-full min-w-0 border-0 bg-transparent p-0 font-mono text-sm font-normal tracking-wide text-[#000000] shadow-none outline-none focus:ring-0"
          />
          <p className="text-xs leading-tight text-[#374151]">{label}</p>
        </div>
      </div>
      {errorMessage ? (
        <FieldErrorMessage message={errorMessage} className="mt-1" />
      ) : null}
    </div>
  );
}

export default function BusinessProfile() {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const permissions = useSelector(getPermissions);
  const [logoFiles, setLogoFiles] = useState<UploadedFile[]>([]);
  const [socialKeyboardSpacerActive, setSocialKeyboardSpacerActive] =
    useState(false);
  const socialSectionRef = useRef<HTMLDivElement>(null);
  const initialEssentialRef = useRef({
    about: DEFAULTS.about,
    policies: DEFAULTS.policies,
    services: DEFAULTS.services,
  });
  const initialBrandRef = useRef({
    primary_color: DEFAULTS.primary_color,
    accent_color: DEFAULTS.accent_color,
    logoSignature: "",
  });
  const initialSocialRef = useRef({
    facebook_url: DEFAULTS.facebook_url,
    instagram_url: DEFAULTS.instagram_url,
    linkedin_url: DEFAULTS.linkedin_url,
    x_url: DEFAULTS.x_url,
    google_url: DEFAULTS.google_url,
    youtube_url: DEFAULTS.youtube_url,
  });
  /** Last known server logo URL (from API) */
  const serverLogoUrlRef = useRef<string | null>(null);
  /**
   * True after the user removes the server-hydrated logo from FileUpload, until save succeeds
   * or the API no longer has a logo. Stops the profile sync effect from re-injecting the image.
   */
  const userRemovedServerLogoRef = useRef(false);
  /** Set to 1 when the user removes a server-backed image; read on Save, cleared after success or when API has no logo. */
  const removeLogoOnSaveRef = useRef<0 | 1>(0);
  const logoFilesRef = useRef<UploadedFile[]>([]);
  const { data: businessProfileData, isPending: isBusinessProfileLoading } =
    useGetBusinessProfile();

  /** Bumped after a section save updates `initial*Ref` so `useMemo` recomputes (refs are not reactive). */
  const [essentialBaselineTick, setEssentialBaselineTick] = useState(0);
  const [brandBaselineTick, setBrandBaselineTick] = useState(0);
  const [socialBaselineTick, setSocialBaselineTick] = useState(0);

  useLayoutEffect(() => {
    logoFilesRef.current = logoFiles;
  }, [logoFiles]);

  const {
    control,
    getValues,
    setError,
    clearErrors,
    formState: { errors },
    setValue,
    trigger,
  } = useForm<BusinessProfileFormValues>({
    defaultValues: DEFAULTS,
  });
  const [aboutValue = "", policiesValue = "", servicesValue = ""] = useWatch({
    control,
    name: ["about", "policies", "services"],
  });
  const [primaryColorValue = "", accentColorValue = ""] = useWatch({
    control,
    name: ["primary_color", "accent_color"],
  });
  const [
    facebookUrlValue = "",
    instagramUrlValue = "",
    linkedinUrlValue = "",
    xUrlValue = "",
    googleUrlValue = "",
    youtubeUrlValue = "",
  ] = useWatch({
    control,
    name: [
      "facebook_url",
      "instagram_url",
      "linkedin_url",
      "x_url",
      "google_url",
      "youtube_url",
    ],
  });

  useEffect(() => {
    if (businessProfileData) {
      setValue("about", businessProfileData.essential_info?.about || "");
      setValue(
        "policies",
        businessProfileData.essential_info?.privacy_policy || "",
      );
      setValue(
        "services",
        businessProfileData.essential_info?.terms_of_service || "",
      );
      setValue(
        "primary_color",
        businessProfileData.brand_assets?.primary_color || "#FD323B",
      );
      setValue(
        "accent_color",
        businessProfileData.brand_assets?.accent_color || "#15803D",
      );
      const serverLogoItem = getServerLogoUploadItem(
        businessProfileData.brand_assets,
      );
      const logoUrl = serverLogoItem?.url ?? "";
      serverLogoUrlRef.current = logoUrl || null;
      if (!logoUrl) {
        userRemovedServerLogoRef.current = false;
        removeLogoOnSaveRef.current = 0;
        setValue("logo", "");
      } else if (userRemovedServerLogoRef.current) {
        setValue("logo", "", { shouldDirty: true });
      } else {
        setValue("logo", logoUrl);
        /* Do not clear `removeLogoOnSaveRef` here: React Query can re-run this effect
         * on every `businessProfileData` reference change and would wipe `remove_logo`
         * intent after the user picks a replace file. Reset only on `!logoUrl` or after save. */
      }
      setLogoFiles((prev) => {
        if (prev[0]?.file) return prev;
        if (userRemovedServerLogoRef.current && logoUrl) {
          return prev;
        }
        if (serverLogoItem) {
          return [serverLogoItem];
        }
        return [];
      });
      setValue(
        "facebook_url",
        businessProfileData.social_networks?.facebook_url || "",
      );
      setValue(
        "instagram_url",
        businessProfileData.social_networks?.instagram_url || "",
      );
      setValue(
        "linkedin_url",
        businessProfileData.social_networks?.linkedin_url || "",
      );
      setValue("x_url", businessProfileData.social_networks?.x_url || "");
      setValue(
        "google_url",
        businessProfileData.social_networks?.google_url || "",
      );
      setValue(
        "youtube_url",
        businessProfileData.social_networks?.youtube_url || "",
      );
      initialEssentialRef.current = {
        about: businessProfileData.essential_info?.about || "",
        policies: businessProfileData.essential_info?.privacy_policy || "",
        services: businessProfileData.essential_info?.terms_of_service || "",
      };
      initialSocialRef.current = {
        facebook_url: businessProfileData.social_networks?.facebook_url || "",
        instagram_url: businessProfileData.social_networks?.instagram_url || "",
        linkedin_url: businessProfileData.social_networks?.linkedin_url || "",
        x_url: businessProfileData.social_networks?.x_url || "",
        google_url: businessProfileData.social_networks?.google_url || "",
        youtube_url: businessProfileData.social_networks?.youtube_url || "",
      };
      if (!logoFilesRef.current[0]?.file) {
        initialBrandRef.current = {
          primary_color:
            businessProfileData.brand_assets?.primary_color ||
            DEFAULTS.primary_color,
          accent_color:
            businessProfileData.brand_assets?.accent_color || DEFAULTS.accent_color,
          logoSignature: logoUrl ? `url:${logoUrl}` : "",
        };
      }
    }
  }, [businessProfileData, setValue]);

  // `*BaselineTick` is bumped after a successful save updates `initial*Ref`. Refs
  // are not reactive — the tick is an intentional extra dep so this recomputes and
  // the Update button disables (no full query refetch needed).
  const essentialSectionChanged = useMemo(() => {
    return (
      aboutValue !== initialEssentialRef.current.about ||
      policiesValue !== initialEssentialRef.current.policies ||
      servicesValue !== initialEssentialRef.current.services
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- essentialBaselineTick invalidates when baseline ref is updated
  }, [aboutValue, policiesValue, servicesValue, essentialBaselineTick]);

  const brandSectionChanged = useMemo(() => {
    const currentSignature = logoSignatureFromFiles(logoFiles);
    return (
      primaryColorValue !== initialBrandRef.current.primary_color ||
      accentColorValue !== initialBrandRef.current.accent_color ||
      currentSignature !== initialBrandRef.current.logoSignature
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- brandBaselineTick invalidates when baseline ref is updated
  }, [accentColorValue, logoFiles, primaryColorValue, brandBaselineTick]);

  const socialSectionChanged = useMemo(() => {
    return (
      facebookUrlValue !== initialSocialRef.current.facebook_url ||
      instagramUrlValue !== initialSocialRef.current.instagram_url ||
      linkedinUrlValue !== initialSocialRef.current.linkedin_url ||
      xUrlValue !== initialSocialRef.current.x_url ||
      googleUrlValue !== initialSocialRef.current.google_url ||
      youtubeUrlValue !== initialSocialRef.current.youtube_url
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- socialBaselineTick invalidates when baseline ref is updated
  }, [
    facebookUrlValue,
    instagramUrlValue,
    linkedinUrlValue,
    xUrlValue,
    googleUrlValue,
    youtubeUrlValue,
    socialBaselineTick,
  ]);

  const scrollToFirstFieldError = useCallback(() => {
    setTimeout(() => {
      document
        .querySelector("[data-rhf-field-error], .syncfusion-input-has-error")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  }, []);

  const handleSocialFieldFocus = useCallback(() => {
    if (!isMobile) return;
    setSocialKeyboardSpacerActive(true);

    /**
     * Position the focused field once. Avoid scheduling extra scrolls — they
     * re-run while the user is typing (Safari fires visualViewport scroll on
     * each keystroke), and that causes the focused field to jump to the top.
     */
    window.requestAnimationFrame(() => {
      scrollFocusedFieldNearViewportTop(socialSectionRef.current);
    });
    window.setTimeout(() => {
      scrollFocusedFieldNearViewportTop(socialSectionRef.current);
    }, 220);
  }, [isMobile]);

  const handleSocialFieldBlur = useCallback(() => {
    if (!isMobile) return;

    window.setTimeout(() => {
      const section = socialSectionRef.current;
      const activeElement = document.activeElement;
      if (section?.contains(activeElement)) return;

      setSocialKeyboardSpacerActive(false);
      const scrollContainer = section ? getRouteScrollContainer(section) : null;
      if (!scrollContainer) return;

      window.requestAnimationFrame(() => clampScrollContainer(scrollContainer));
      window.setTimeout(() => clampScrollContainer(scrollContainer), 160);
    }, 80);
  }, [isMobile]);

  /**
   * Once the focused social input is positioned, lock the scroll container
   * so Safari's native typing auto-scroll (and any third-party scrollIntoView)
   * cannot push the focused field to the very top of the viewport. The lock is
   * released as soon as the section loses focus.
   */
  useEffect(() => {
    if (!isMobile || !socialKeyboardSpacerActive) return;
    const section = socialSectionRef.current;
    if (!section) return;
    const scrollContainer = getRouteScrollContainer(section);
    if (!scrollContainer) return;

    let lockedScrollTop: number | null = null;
    let lastUserInteraction = 0;
    let restoreFrame: number | null = null;

    const captureLock = () => {
      lockedScrollTop = scrollContainer.scrollTop;
    };
    const captureTimers: Array<ReturnType<typeof setTimeout>> = [
      setTimeout(captureLock, 260),
      setTimeout(captureLock, 540),
    ];

    const markUserInteraction = () => {
      lastUserInteraction = performance.now();
      captureLock();
    };

    const onScroll = () => {
      if (lockedScrollTop === null) return;
      if (performance.now() - lastUserInteraction < 250) {
        captureLock();
        return;
      }
      const drift = scrollContainer.scrollTop - lockedScrollTop;
      if (Math.abs(drift) < 4) return;
      if (restoreFrame !== null) cancelAnimationFrame(restoreFrame);
      restoreFrame = requestAnimationFrame(() => {
        if (lockedScrollTop !== null) {
          scrollContainer.scrollTop = lockedScrollTop;
        }
        restoreFrame = null;
      });
    };

    scrollContainer.addEventListener("scroll", onScroll, { passive: true });
    scrollContainer.addEventListener("touchstart", markUserInteraction, {
      passive: true,
    });
    scrollContainer.addEventListener("wheel", markUserInteraction, {
      passive: true,
    });

    return () => {
      captureTimers.forEach((t) => clearTimeout(t));
      if (restoreFrame !== null) cancelAnimationFrame(restoreFrame);
      scrollContainer.removeEventListener("scroll", onScroll);
      scrollContainer.removeEventListener("touchstart", markUserInteraction);
      scrollContainer.removeEventListener("wheel", markUserInteraction);
    };
  }, [isMobile, socialKeyboardSpacerActive]);

  const onEssentialMutationError = useCallback(
    (error: unknown) => {
      const hasFieldErrors =
        setFormErrorsFromBackend<BusinessProfileFormValues>({
          error,
          setError,
          keyPrefixesToStrip: [],
          fieldMap: {},
        });
      if (hasFieldErrors) {
        scrollToFirstFieldError();
        return;
      }
      const fallbackMessage = getBackendErrorMessage(error);
      if (fallbackMessage) {
        toast.error(fallbackMessage);
        return;
      }
      toast.error(formatMessage({ id: "auth.errorGeneric" }));
    },
    [setError, formatMessage, scrollToFirstFieldError],
  );

  const onBrandMutationError = useCallback(
    (error: unknown) => {
      const hasFieldErrors =
        setFormErrorsFromBackend<BusinessProfileFormValues>({
          error,
          setError,
          keyPrefixesToStrip: [],
          fieldMap: { image: "logo" },
        });
      if (hasFieldErrors) {
        scrollToFirstFieldError();
        return;
      }
      const fallbackMessage = getBackendErrorMessage(error);
      if (fallbackMessage) {
        toast.error(fallbackMessage);
        return;
      }
      toast.error(formatMessage({ id: "auth.errorGeneric" }));
    },
    [setError, formatMessage, scrollToFirstFieldError],
  );

  const onSocialMutationError = useCallback(
    (error: unknown) => {
      const hasFieldErrors =
        setFormErrorsFromBackend<BusinessProfileFormValues>({
          error,
          setError,
          keyPrefixesToStrip: [],
          fieldMap: {},
        });
      if (hasFieldErrors) {
        scrollToFirstFieldError();
        return;
      }
      const fallbackMessage = getBackendErrorMessage(error);
      if (fallbackMessage) {
        toast.error(fallbackMessage);
        return;
      }
      toast.error(formatMessage({ id: "auth.errorGeneric" }));
    },
    [setError, formatMessage, scrollToFirstFieldError],
  );

  const essentialMutation = useSetBusinessProfileEssential(
    onEssentialMutationError,
  );
  const brandMutation = useSetBusinessProfileBrand(onBrandMutationError);
  const socialMutation = useSetBusinessProfileSocial(onSocialMutationError);

  const canUpdate =
    Array.isArray(permissions) && permissions.includes("settings.update");

  // if (
  //   !Array.isArray(permissions) ||
  //   !permissions.includes("settings.show")
  // ) {
  //   return null;
  // }

  if (isBusinessProfileLoading) {
    return <BusinessProfileSkeleton />;
  }

  return (
    <div
      className={`flex flex-col gap-5 ${isMobile ? "w-full" : "w-[630px] max-w-[630px]"}`}
    >
      <SettingsPanelCard
        title={formatMessage({ id: "settings.businessProfile.essentialInfo" })}
        canUpdate={canUpdate}
        isDisabled={!essentialSectionChanged || isBusinessProfileLoading}
        isSaving={essentialMutation.isPending}
        onSave={() => {
          void (async () => {
            clearErrors(["about", "policies", "services"]);
            const isValid = await trigger(["about", "policies", "services"]);
            if (!isValid) {
              scrollToFirstFieldError();
              return;
            }
            const v = getValues();
            await essentialMutation.mutateAsync({
              about: v.about,
              policies: v.policies,
              services: v.services,
            });
            initialEssentialRef.current = {
              about: v.about,
              policies: v.policies,
              services: v.services,
            };
            setEssentialBaselineTick((n) => n + 1);
          })();
        }}
      >
        <div className="flex flex-col gap-5 p-4">
          <p className="text-xs leading-relaxed text-[#374151]">
            {formatMessage({
              id: "settings.businessProfile.essentialInfoDescription",
            })}
          </p>
          <Controller
            name="about"
            control={control}
            rules={{
              maxLength: {
                value: MAX_ESSENTIAL_TEXT_LENGTH,
                message: formatMessage(
                  { id: "validation.maxLength1000" },
                ),
              },
            }}
            render={({ field, fieldState }) => (
              <ProfileTextarea
                id="business-profile-about"
                label={formatMessage({ id: "settings.businessProfile.about" })}
                description={formatMessage({
                  id: "settings.businessProfile.aboutDescription",
                })}
                placeholder=""
                value={field.value}
                onChange={field.onChange}
                clearErrors={() => clearErrors("about")}
                onBlur={field.onBlur}
                name={field.name}
                errorMessage={fieldState.error?.message}
              />
            )}
          />
          <Controller
            name="policies"
            control={control}
            rules={{
              maxLength: {
                value: MAX_ESSENTIAL_TEXT_LENGTH,
                message: formatMessage(
                  { id: "validation.maxLength1000" },
                ),
              },
            }}
            render={({ field, fieldState }) => (
              <ProfileTextarea
                id="business-profile-policies"
                label={formatMessage({
                  id: "settings.businessProfile.policies",
                })}
                description={formatMessage({
                  id: "settings.businessProfile.policiesDescription",
                })}
                placeholder=""
                value={field.value}
                onChange={field.onChange}
                clearErrors={() => clearErrors("policies")}
                onBlur={field.onBlur}
                name={field.name}
                errorMessage={fieldState.error?.message}
              />
            )}
          />
          <Controller
            name="services"
            control={control}
            rules={{
              maxLength: {
                value: MAX_ESSENTIAL_TEXT_LENGTH,
                message: formatMessage(
                  { id: "validation.maxLength1000" },
                ),
              },
            }}
            render={({ field, fieldState }) => (
              <ProfileTextarea
                id="business-profile-services"
                clearErrors={() => clearErrors("services")}
                label={formatMessage({
                  id: "settings.businessProfile.services",
                })}
                description={formatMessage({
                  id: "settings.businessProfile.servicesDescription",
                })}
                placeholder=""
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                errorMessage={fieldState.error?.message}
              />
            )}
          />
        </div>
      </SettingsPanelCard>

      <SettingsPanelCard
        title={formatMessage({ id: "settings.businessProfile.brandAssets" })}
        canUpdate={canUpdate}
        isDisabled={!brandSectionChanged || isBusinessProfileLoading}
        isSaving={brandMutation.isPending}
        onSave={() => {
          clearErrors(["primary_color", "accent_color", "logo"]);
          const v = getValues();
          const lf = logoFilesRef.current;
          const newLogoFile = lf[0]?.file;
          const apiStillHasLogo = Boolean(
            (serverLogoUrlRef.current ?? "").toString().trim(),
          );
          const shouldRemoveLogo =
            removeLogoOnSaveRef.current === 1 ||
            (!newLogoFile && lf.length === 0 && apiStillHasLogo);
          const removeLogo: 0 | 1 = shouldRemoveLogo ? 1 : 0;
          void brandMutation
            .mutateAsync({
              primary_color: v.primary_color,
              accent_color: v.accent_color,
              logo: newLogoFile,
              remove_logo: removeLogo,
            })
            .then(() => {
              initialBrandRef.current = {
                primary_color: v.primary_color,
                accent_color: v.accent_color,
                logoSignature: logoSignatureFromFiles(logoFilesRef.current),
              };
              setBrandBaselineTick((n) => n + 1);
              if (removeLogo === 1) {
                removeLogoOnSaveRef.current = 0;
              }
            })
            .catch(() => {});
        }}
      >
        <div className="flex flex-col gap-6 p-4">
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-[#374151]">
              {formatMessage({ id: "settings.businessProfile.brandColors" })}
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              <Controller
                name="primary_color"
                control={control}
                render={({ field, fieldState }) => (
                  <BrandColorField
                    idPrefix="main-brand"
                    value={field.value}
                    onChange={field.onChange}
                    label={formatMessage({
                      id: "settings.businessProfile.mainBrandColor",
                    })}
                    errorMessage={fieldState.error?.message}
                  />
                )}
              />
              <Controller
                name="accent_color"
                control={control}
                render={({ field, fieldState }) => (
                  <BrandColorField
                    idPrefix="accent"
                    value={field.value}
                    onChange={field.onChange}
                    label={formatMessage({
                      id: "settings.businessProfile.accentColor",
                    })}
                    errorMessage={fieldState.error?.message}
                  />
                )}
              />
            </div>
          </div>
          <div data-rhf-field-error={errors.logo ? "true" : undefined}>
            <FileUpload
              value={logoFiles}
              onChange={(newFiles) => {
                clearErrors("logo");
                setLogoFiles((prev) => {
                  if (newFiles[0]?.file) {
                    /**
                     * If the API still has a stored logo (ref updated from last GET), any new
                     * file upload is a replace: backend must clear the old file — send remove_logo: 1.
                     * Do not depend on `prev` (race with profile sync) or `userRemovedServerLogoRef`.
                     */
                    const apiStillStoresLogo = Boolean(
                      (serverLogoUrlRef.current ?? "").toString().trim(),
                    );
                    removeLogoOnSaveRef.current = apiStillStoresLogo ? 1 : 0;
                    userRemovedServerLogoRef.current = false;
                  } else if (newFiles.length === 0) {
                    const hadServerBackedItem = prev.some(
                      (f) =>
                        f.id === "server-logo" ||
                        (Boolean(f.url) && !f.file),
                    );
                    if (hadServerBackedItem) {
                      userRemovedServerLogoRef.current = true;
                      removeLogoOnSaveRef.current = 1;
                    }
                  }
                  logoFilesRef.current = newFiles;
                  return newFiles;
                });
              }}
              maxFiles={1}
              maxFileSize={2 * 1024 * 1024}
              allowedTypes={["image"]}
              hideBrowseWhenFull
              className="w-full"
              title={formatMessage({ id: "settings.businessProfile.logo" })}
            />
            {errors.logo?.message ? (
              <FieldErrorMessage
                message={errors.logo.message}
                className="mt-1"
              />
            ) : null}
          </div>
        </div>
      </SettingsPanelCard>

      <SettingsPanelCard
        title={formatMessage({ id: "settings.businessProfile.socialNetworks" })}
        canUpdate={canUpdate}
        isDisabled={!socialSectionChanged || isBusinessProfileLoading}
        isSaving={socialMutation.isPending}
        onSave={() => {
          clearErrors([
            "facebook_url",
            "instagram_url",
            "linkedin_url",
            "x_url",
            "google_url",
            "youtube_url",
          ]);
          const v = getValues();
          void socialMutation.mutateAsync({
            facebook_url: v.facebook_url,
            instagram_url: v.instagram_url,
            linkedin_url: v.linkedin_url,
            x_url: v.x_url,
            google_url: v.google_url,
            youtube_url: v.youtube_url,
          }).then(() => {
            initialSocialRef.current = {
              facebook_url: v.facebook_url,
              instagram_url: v.instagram_url,
              linkedin_url: v.linkedin_url,
              x_url: v.x_url,
              google_url: v.google_url,
              youtube_url: v.youtube_url,
            };
            setSocialBaselineTick((n) => n + 1);
          });
        }}
      >
        <div
          ref={socialSectionRef}
          className="flex flex-col gap-5 p-4"
          onFocusCapture={handleSocialFieldFocus}
          onBlurCapture={handleSocialFieldBlur}
        >
          <p className="text-xs leading-relaxed text-[#374151]">
            {formatMessage({
              id: "settings.businessProfile.socialIntro",
            })}
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {(
              [
                "facebook_url",
                "x_url",
                "instagram_url",
                "google_url",
                "linkedin_url",
                "youtube_url",
              ] as const
            ).map((name) => (
              <Controller
                key={name}
                name={name}
                control={control}
                render={({ field, fieldState }) => (
                  <div
                    className="flex flex-col"
                    data-rhf-field-error={fieldState.error ? "true" : undefined}
                  >
                    <SyncfusionInput
                      type="url"
                      error={!!fieldState.error}
                      label={formatMessage({
                        id: `settings.businessProfile.${name}`,
                      })}
                      value={field.value}
                      change={(e: { value?: string | number }) => {
                        field.onChange(e?.value != null ? String(e.value) : "");
                        clearErrors(name);
                      }}
                    />
                    {fieldState.error?.message ? (
                      <FieldErrorMessage
                        message={fieldState.error.message}
                        className="mt-1"
                      />
                    ) : null}
                  </div>
                )}
              />
            ))}
          </div>
          {isMobile && socialKeyboardSpacerActive ? (
            <div aria-hidden="true" className="h-[42vh] shrink-0" />
          ) : null}
        </div>
      </SettingsPanelCard>
    </div>
  );
}
