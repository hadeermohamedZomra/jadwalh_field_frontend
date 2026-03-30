import { useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import {
  GridComponent,
  ColumnsDirective,
  ColumnDirective,
  Inject,
  Page,
  Sort,
} from "@syncfusion/ej2-react-grids";
import { FiPlus } from "react-icons/fi";
import { SyncfusionButton, SyncfusionInput } from "@jadwalh-field/ui";
import ActionMenu from "./ActionMenu";
import { TeamManagementListSkeleton } from "./TeamManagementListSkeleton";
import { useGetTeamMembers } from "@/services/team-service";
import type { TeamMember } from "@/services/types";
import "./teamManagementGrid.css";
import "../productsServices/productsServicesGrid.css";

/** Load enough rows for client-side paging (same pattern as products & services settings). */
const TEAM_LIST_FETCH_LIMIT = 30;

const PAGE_SIZE = 5;

export default function TeamManagementList() {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const { data, isLoading } = useGetTeamMembers({
    search: searchQuery || undefined,
    page: 1,
    limit: TEAM_LIST_FETCH_LIMIT,
  });

  const gridRef = useRef<GridComponent | null>(null);
  const teamMembers: TeamMember[] = data?.data ?? [];

  const forceActionsColumnWidth = () => {
    const grid = gridRef.current;
    if (!grid) return;
    const el = grid.element;
    if (!el) return;
    el.querySelectorAll("colgroup").forEach((cg) => {
      const lastCol = cg.querySelector("col:last-child");
      if (lastCol) (lastCol as HTMLElement).style.width = "65px";
    });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "auto" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const nameTemplate = (props: any) => (
    <div
      className="cursor-pointer"
      onClick={() => {
        scrollToTop();
        navigate(`/settings/manage-team/${props.id}/edit`);
      }}
    >
      <div>{props.full_name}</div>
      <div>{props.role_value}</div>
    </div>
  );

  const actionsTemplate = (props: TeamMember) => <ActionMenu member={props} />;

  return (
    <div
      className={`${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden mb-12`}
    >
      {/* Title Bar */}
      <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <h2 className="text-lg font-medium text-[#111827] py-[12px]">
          {formatMessage({ id: "settings.teamManagement" })}
        </h2>
      </div>

      {/* Description */}
      <div className="px-4 py-3 border-b-[0.5px] border-[#3C3C434A]">
        <p className="text-sm text-[#000000] leading-relaxed">
          {formatMessage({
            id: "settings.teamManagementDescription",
          })}
        </p>
      </div>

      {/* Controls */}
      <div
        className={`px-4 py-3 flex gap-3 ${isMobile ? "flex-col items-stretch" : "flex-row items-center"}`}
      >
        <SyncfusionButton
          onClick={() => {
            scrollToTop();
            navigate("/settings/manage-team/new");
          }}
          variant="primary"
          fullWidth={false}
          className="syncfusion-btn-compact w-[106px] min-w-[106px] max-w-[106px] shrink-0"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            width: 106,
            minWidth: 106,
            maxWidth: 106,
          }}
        >
          <FiPlus size={16} />
          {formatMessage({ id: "settings.addNew" })}
        </SyncfusionButton>

        <div className="w-[148px] min-w-[148px] max-w-[148px]">
          <SyncfusionInput
            width={148}
            fullWidth={false}
            className="input-compact team-search-input"
            placeholder={formatMessage({
              id: "settings.enterName",
            })}
            value={searchQuery}
            input={(e: any) => {
              setSearchQuery(e.value || "");
              setCurrentPage(1);
              gridRef.current?.goToPage(1);
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <TeamManagementListSkeleton />
      ) : teamMembers.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-[#6B7280]">
          {formatMessage({ id: "settings.noResults" })}
        </div>
      ) : (
        <>
          {/* Grid - Desktop */}
          <div className="hidden sm:block overflow-x-auto ">
            <GridComponent
              ref={gridRef}
              dataSource={teamMembers}
              allowSorting={true}
              allowPaging={true}
              enableRtl={isRTL}
              locale={locale}
              height={420}
              cssClass="team-management-grid products-services-grid"
              pageSettings={{ pageSize: PAGE_SIZE, currentPage }}
              actionComplete={(args: {
                requestType?: string;
                currentPage?: number;
              }) => {
                if (args?.requestType === "paging") {
                  setCurrentPage(args.currentPage ?? 1);
                }
              }}
              dataBound={forceActionsColumnWidth}
              created={forceActionsColumnWidth}
            >
              <ColumnsDirective>
                <ColumnDirective
                  field="full_name"
                  headerText={formatMessage({
                    id: "settings.name",
                  })}
                  template={nameTemplate}
                />
                <ColumnDirective
                  field="email"
                  headerText={formatMessage({
                    id: "settings.emailAddress",
                  })}
                />
                <ColumnDirective
                  headerText={formatMessage({
                    id: "settings.actions",
                  })}
                  width={65}
                  minWidth={65}
                  maxWidth={65}
                  textAlign="Left"
                  template={actionsTemplate}
                  customAttributes={{ class: "actions-col" }}
                />
              </ColumnsDirective>
              <Inject services={[Page, Sort]} />
            </GridComponent>
          </div>

          {/* Card List - Mobile */}
          <div className="sm:hidden divide-y divide-[#F3F4F6]">
            {teamMembers.map((member) => (
              <div
                key={member.id}
                className="px-4 py-3 flex items-center justify-between gap-3 cursor-pointer"
              >
                <div
                  onClick={() => {
                    scrollToTop();
                    navigate(`/settings/manage-team/${member.id}/edit`);
                  }}
                  className="min-w-0 flex-1"
                >
                  <div className="text-sm font-medium text-[#111827] truncate">
                    {member.full_name}
                  </div>
                  <div className="text-xs text-[#6B7280] mt-0.5">
                    {member.role_value}
                  </div>
                  <div className="text-xs text-[#6B7280] mt-0.5">
                    {member.email}
                  </div>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">
                    {member.status_value}
                  </div>
                </div>
                <div className="shrink-0">
                  <ActionMenu member={member} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
