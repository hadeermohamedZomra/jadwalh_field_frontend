import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import { useSelector } from "react-redux";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { useLayout } from "@/contexts/LayoutContext";
import { getProfileData } from "@/store/profile.slice";
import { NotesPanel } from "@/components/notes/NotesPanel";
import type { Note } from "@/components/notes/types";
import type { NoteFormData } from "@/components/notes/NoteModal";
import { OverviewPanel } from "./components/details/OverviewPanel";
import { DUMMY_REQUEST_DETAILS } from "./data/dummyRequests";

let _nextNoteId = 1;

export function RequestDetailsPage() {
  const navigate = useNavigate();
  const { requestId } = useParams<{ requestId: string }>();
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const profile = useSelector(getProfileData);
  const [notes, setNotes] = useState<Note[]>([]);

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const request = requestId ? DUMMY_REQUEST_DETAILS[requestId] ?? null : null;

  const authorFirstName = profile?.full_name?.split(" ")[0] ?? "";
  const authorLastName = profile?.full_name?.split(" ").slice(1).join(" ") ?? "";

  const handleNoteSave = (data: NoteFormData, noteId?: string) => {
    if (noteId) {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId
            ? { ...n, content: data.content, images: data.existingImages }
            : n
        )
      );
    } else {
      const newNote: Note = {
        id: String(_nextNoteId++),
        authorFirstName,
        authorLastName,
        createdAt: new Date().toISOString(),
        content: data.content,
        images: data.newImageItems.map((item, i) => ({
          id: `img-${Date.now()}-${i}`,
          url: item.url,
          name: item.file.name,
        })),
      };
      setNotes((prev) => [newNote, ...prev]);
    }
  };

  const handleNoteDelete = (noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  if (!request) {
    return (
      <div className="-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] flex items-center justify-center">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "requests.details.notFound" })}
        </span>
      </div>
    );
  }

  return (
    <div className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] ${isMobile ? "px-4" : "px-0"}`}>
      <div className="w-full flex flex-col items-center">
        {/* Page header */}
        <div className="w-full border-b-[0.5px] border-[#3C3C434A]/29 mb-[15px]">
          <div className={`flex items-center justify-between py-[15px] ${containerWidth} mx-auto`}>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-[#111827] hover:opacity-70 transition-opacity bg-transparent border-none cursor-pointer p-0"
            >
              {isRTL ? (
                <HiMiniArrowRight className="w-4 h-4" />
              ) : (
                <HiMiniArrowLeft className="w-4 h-4" />
              )}
              <span className="text-lg font-semibold">{request.title}</span>
            </button>
          </div>
        </div>

        {/* Two-column layout */}
        <div
          className={`flex ${isMobile ? "flex-col" : "flex-row items-start"} gap-4 pb-10 ${containerWidth}`}
        >
          {/* Left column — placeholder for future tabs */}
          <div className="flex-1 min-w-0">
            <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29 p-6 text-sm text-[#6B7280]">
              {intl.formatMessage({ id: "requests.details.comingSoon" })}
            </div>
          </div>

          {/* Right column */}
          <div className={`${isMobile ? "w-full" : "w-[340px]"} shrink-0 space-y-4`}>
            <OverviewPanel request={request} />
            <NotesPanel
              notes={notes}
              onSave={handleNoteSave}
              onDelete={handleNoteDelete}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
