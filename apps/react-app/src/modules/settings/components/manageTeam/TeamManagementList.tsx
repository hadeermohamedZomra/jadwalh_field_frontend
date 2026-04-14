import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import {
  GridComponent,
  ColumnsDirective,
  ColumnDirective,
  Inject,
  Sort,
} from "@syncfusion/ej2-react-grids";
import { FiPlus } from "react-icons/fi";
import { SyncfusionButton, SyncfusionInput } from "@jadwalh-field/ui";
import ActionMenu from "./ActionMenu";
import { TeamManagementListSkeleton } from "./TeamManagementListSkeleton";
import { SettingsPagination } from "../SettingsPagination";
import { useGetTeamMembers } from "@/services/team-service";
import type { TeamMember } from "@/services/types";
import "./teamManagementGrid.css";

/** Load enough rows for client-side paging (same pattern as products & services settings). */
const TEAM_LIST_FETCH_LIMIT = 30;

const PAGE_SIZE = 8;
const TEAM_VISIBLE_PAGER_COUNT = 4;
const TEAM_COL_RATIO_NAME = 42;
const TEAM_COL_RATIO_EMAIL = 48;
const TEAM_COL_RATIO_ACTIONS = 10;
type TeamSortField = "full_name" | "email";
type TeamSortDirection = "Ascending" | "Descending";

export default function TeamManagementList() {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortState, setSortState] = useState<{
    field: TeamSortField;
    direction: TeamSortDirection;
  } | null>(null);
  const { data, isLoading } = useGetTeamMembers({
    search: searchQuery || undefined,
    page: 1,
    limit: TEAM_LIST_FETCH_LIMIT,
  });

  const teamMembers: TeamMember[] = data?.data ?? [];
  const collator = useMemo(
    () => new Intl.Collator(locale, { numeric: true, sensitivity: "base" }),
    [locale],
  );

  const sortedTeamMembers = useMemo(() => {
    if (!sortState) {
      return teamMembers;
    }

    const sorted = [...teamMembers];
    const multiplier = sortState.direction === "Ascending" ? 1 : -1;

    sorted.sort((left, right) => {
      const leftValue =
        sortState.field === "email" ? left.email ?? "" : left.full_name ?? "";
      const rightValue =
        sortState.field === "email" ? right.email ?? "" : right.full_name ?? "";

      return collator.compare(leftValue, rightValue) * multiplier;
    });

    return sorted;
  }, [collator, sortState, teamMembers]);

  const totalPages = Math.max(1, Math.ceil(sortedTeamMembers.length / PAGE_SIZE));

  const pagedTeamMembers = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return sortedTeamMembers.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage, sortedTeamMembers]);

  const teamSortSettings = useMemo(
    () => ({
      columns: sortState ? [sortState] : [],
    }),
    [sortState],
  );
  const teamColumnWidths = useMemo(() => {
    const total =
      TEAM_COL_RATIO_NAME + TEAM_COL_RATIO_EMAIL + TEAM_COL_RATIO_ACTIONS;
    const toPercent = (ratio: number) => `${((ratio / total) * 100).toFixed(2)}%`;

    return {
      name: toPercent(TEAM_COL_RATIO_NAME),
      email: toPercent(TEAM_COL_RATIO_EMAIL),
      actions: toPercent(TEAM_COL_RATIO_ACTIONS),
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "auto" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const handleSortActionBegin = (args: any) => {
    if (args?.requestType !== "sorting") return;

    const field = args?.columnName as TeamSortField | undefined;
    if (!field || !["full_name", "email"].includes(field)) {
      return;
    }

    args.cancel = true;
    setCurrentPage(1);
    setSortState((prevState) => {
      if (!prevState || prevState.field !== field) {
        return { field, direction: "Ascending" };
      }

      if (prevState.direction === "Ascending") {
        return { field, direction: "Descending" };
      }

      return null;
    });
  };

  useEffect(() => {
    setCurrentPage((prevPage) => Math.max(1, Math.min(prevPage, totalPages)));
  }, [totalPages]);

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
          className="syncfusion-btn-compact shrink-0"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          <FiPlus size={16} className="block shrink-0 text-current" />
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
          <div className="hidden sm:block w-full min-w-0">
            <GridComponent
              dataSource={pagedTeamMembers}
              allowSorting={true}
              enableRtl={isRTL}
              locale={locale}
              width="100%"
              height={420}
              cssClass="team-management-grid"
              sortSettings={teamSortSettings}
              actionBegin={handleSortActionBegin}
            >
              <ColumnsDirective>
                <ColumnDirective
                  field="full_name"
                  headerText={formatMessage({
                    id: "settings.name",
                  })}
                  width={teamColumnWidths.name}
                  template={nameTemplate}
                />
                <ColumnDirective
                  field="email"
                  headerText={formatMessage({
                    id: "settings.emailAddress",
                  })}
                  width={teamColumnWidths.email}
                />
                <ColumnDirective
                  headerText={formatMessage({
                    id: "settings.actions",
                  })}
                  width={teamColumnWidths.actions}
                  textAlign="Left"
                  template={actionsTemplate}
                  customAttributes={{ class: "actions-col" }}
                  allowSorting={false}
                />
              </ColumnsDirective>
              <Inject services={[Sort]} />
            </GridComponent>
          </div>

          {/* Card List - Mobile */}
          <div className="sm:hidden divide-y divide-[#F3F4F6]">
            {pagedTeamMembers.map((member) => (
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

          <SettingsPagination
            currentPage={currentPage}
            pageSize={PAGE_SIZE}
            totalItems={sortedTeamMembers.length}
            onPageChange={setCurrentPage}
            maxVisiblePages={TEAM_VISIBLE_PAGER_COUNT}
          />
        </>
      )}
    </div>
  );
}
