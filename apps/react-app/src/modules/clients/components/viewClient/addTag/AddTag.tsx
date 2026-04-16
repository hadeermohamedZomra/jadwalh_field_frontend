import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { useIntl } from "react-intl";
import { Modal, SyncfusionInput, FieldErrorMessage } from "@jadwalh-field/ui";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { useTagSearchQuery } from "@/services/tag-service";

interface AddTagFormValues {
  tagTitle: string;
}

interface MenuRect {
  left: number;
  width: number;
  top: number;
  maxHeight: number;
}

export interface AddTagModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    payload: { tagName: string; tagId?: number },
  ) => void | Promise<unknown>;
  isSubmitting?: boolean;
}

export function AddTagModal({
  isOpen,
  onClose,
  onSave,
  isSubmitting = false,
}: AddTagModalProps) {
  const intl = useIntl();
  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const portalDropdownRef = useRef<HTMLDivElement>(null);
  const [selectedTagId, setSelectedTagId] = useState<number | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [menuRect, setMenuRect] = useState<MenuRect | null>(null);
  const [isLocalSubmitting, setIsLocalSubmitting] = useState(false);

  const { control, handleSubmit, reset, formState: { errors } } =
    useForm<AddTagFormValues>({
      defaultValues: { tagTitle: "" },
    });

  const tagTitle = useWatch({ control, name: "tagTitle", defaultValue: "" });

  const closeSuggestionsDropdown = useCallback(() => {
    setDropdownOpen(false);
    setMenuRect(null);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      closeSuggestionsDropdown();
      return;
    }

    reset({ tagTitle: "" });
    setSelectedTagId(null);
    setDebouncedSearch("");
    closeSuggestionsDropdown();
  }, [closeSuggestionsDropdown, isOpen, reset]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      setDebouncedSearch((tagTitle ?? "").trim());
    }, 300);
    return () => window.clearTimeout(t);
  }, [tagTitle, isOpen]);

  const { data: searchResults = [], isFetching } = useTagSearchQuery(
    debouncedSearch,
  );

  const isSavePending = isSubmitting || isLocalSubmitting;
  const dropdownIntent =
    dropdownOpen && debouncedSearch.length >= 1 && !isSavePending;
  /** Only show the portal while loading or when there are matches — hide when there are zero results. */
  const showSuggestionsDropdown =
    isOpen && dropdownIntent && (isFetching || searchResults.length > 0);

  const updateMenuPosition = useCallback(() => {
    if (!showSuggestionsDropdown || !anchorRef.current) {
      setMenuRect(null);
      return;
    }
    const r = anchorRef.current.getBoundingClientRect();
    const gap = 4;
    const spaceBelow = window.innerHeight - r.bottom - gap - 8;
    const cap = 320;
    const maxHeight = Math.min(cap, Math.max(80, spaceBelow));
    setMenuRect({
      left: r.left,
      width: r.width,
      top: r.bottom + gap,
      maxHeight,
    });
  }, [showSuggestionsDropdown]);

  useLayoutEffect(() => {
    updateMenuPosition();
  }, [
    updateMenuPosition,
    showSuggestionsDropdown,
    isFetching,
    searchResults.length,
    debouncedSearch,
  ]);

  useEffect(() => {
    if (!showSuggestionsDropdown || !isOpen) return;
    const onResizeOrScroll = () => updateMenuPosition();
    window.addEventListener("resize", onResizeOrScroll);
    window.addEventListener("scroll", onResizeOrScroll, true);
    return () => {
      window.removeEventListener("resize", onResizeOrScroll);
      window.removeEventListener("scroll", onResizeOrScroll, true);
    };
  }, [showSuggestionsDropdown, isOpen, updateMenuPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (rootRef.current?.contains(t)) return;
      if (portalDropdownRef.current?.contains(t)) return;
      setDropdownOpen(false);
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [isOpen]);

  useEffect(() => {
    if (debouncedSearch.length >= 1) {
      setDropdownOpen(true);
    } else {
      setDropdownOpen(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    if (!isSubmitting) {
      setIsLocalSubmitting(false);
    }
  }, [isSubmitting]);

  const handleSave = handleSubmit(async (data) => {
    if (isSavePending) return;

    setIsLocalSubmitting(true);
    const tagName = data.tagTitle.trim();
    try {
      await onSave({
        tagName,
        tagId: selectedTagId ?? undefined,
      });
    } finally {
      if (!isSubmitting) {
        setIsLocalSubmitting(false);
      }
    }
  });

  const handleRequestClose = useCallback(() => {
    flushSync(() => {
      closeSuggestionsDropdown();
    });
    onClose();
  }, [closeSuggestionsDropdown, onClose]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleRequestClose}
      title={intl.formatMessage({ id: "client.details.addTag.title" })}
      maxWidth="400px"
      className="add-tag-modal"
      buttons={[
        {
          click: () => {
            if (isSavePending) return;
            handleRequestClose();
          },
          buttonModel: {
            content: intl.formatMessage({
              id: "client.details.addTag.cancel",
            }),
            disabled: isSavePending,
          },
        },
        {
          click: () => {
            if (isSavePending) return;
            void handleSave();
          },
          buttonModel: {
            isPrimary: true,
            content: isSavePending
              ? intl.formatMessage({ id: "loading" })
              : intl.formatMessage({ id: "client.details.addTag.save" }),
            disabled: isSavePending,
          },
        },
      ]}
    >
      <div ref={rootRef} className="flex flex-col gap-4">
        <Controller
          name="tagTitle"
          control={control}
          rules={{
            required: intl.formatMessage({
              id: "client.details.addTag.required",
            }),
            validate: (value) =>
              /[^a-zA-Z0-9\u0600-\u06FF\s]/.test(value)
                ? intl.formatMessage({
                    id: "client.details.addTag.specialChars",
                  })
                : true,
          }}
          render={({ field }) => (
            <>
              <div className="flex flex-col gap-1">
                <div ref={anchorRef}>
                  <SyncfusionInput
                    label={intl.formatMessage({
                      id: "client.details.addTag.label",
                    })}
                    placeholder={intl.formatMessage({
                      id: "client.details.addTag.placeholder",
                    })}
                    value={field.value}
                    change={(e: { value?: string }) => {
                      setSelectedTagId(null);
                      field.onChange(e?.value ?? "");
                    }}
                    input={(e: { value?: string }) => {
                      setSelectedTagId(null);
                      field.onChange(e?.value ?? "");
                    }}
                    error={!!errors.tagTitle}
                    htmlAttributes={{ maxlength: "20", autocomplete: "off" }}
                  />
                </div>
                <ErrorMessage
                  errors={errors}
                  name="tagTitle"
                  render={({ message }) => (
                    <FieldErrorMessage message={message} className="mt-1" />
                  )}
                />
              </div>
              {showSuggestionsDropdown &&
                menuRect &&
                createPortal(
                  <div
                    ref={portalDropdownRef}
                    className="rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
                    style={{
                      position: "fixed",
                      left: menuRect.left,
                      top: menuRect.top,
                      width: menuRect.width,
                      maxHeight: menuRect.maxHeight,
                      overflowY: "auto",
                      zIndex: 10_000_000,
                    }}
                    role="listbox"
                  >
                    {isFetching && (
                      <div className="px-3 py-2 text-sm text-gray-500">
                        {intl.formatMessage({ id: "loading" })}
                      </div>
                    )}
                    {!isFetching &&
                      searchResults.map((tag) => (
                        <button
                          key={tag.id}
                          type="button"
                          role="option"
                          className="flex w-full cursor-pointer px-3 py-2 text-left text-sm text-gray-800 hover:bg-gray-50"
                          onClick={() => {
                            field.onChange(tag.name);
                            setSelectedTagId(tag.id);
                            setDropdownOpen(false);
                          }}
                        >
                          {tag.name}
                        </button>
                      ))}
                  </div>,
                  document.body,
                )}
            </>
          )}
        />
      </div>
    </Modal>
  );
}
