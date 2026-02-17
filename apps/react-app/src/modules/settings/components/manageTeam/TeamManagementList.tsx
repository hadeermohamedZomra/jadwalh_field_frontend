import { useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
    GridComponent,
    ColumnsDirective,
    ColumnDirective,
} from "@syncfusion/ej2-react-grids";
import { FiPlus } from "react-icons/fi";
import { SyncfusionButton, SyncfusionInput } from "@jadwalh-field/ui";
import ActionMenu from "./ActionMenu";
import { useGetTeamMembers } from "@/services/team-service";
import type { TeamMember } from "@/services/types";
import "./teamManagementGrid.css";

interface TeamManagementListProps {
    onAddNew?: () => void;
    onEditMember?: (member: TeamMember) => void;
}

export default function TeamManagementList({ onAddNew, onEditMember }: TeamManagementListProps) {
    const { formatMessage } = useIntl();
    const isMobile = useMediaQuery("(max-width: 1000px)");
    const [searchQuery, setSearchQuery] = useState("");

    const { data, isLoading } = useGetTeamMembers({
        search: searchQuery || undefined,
    });

    const teamMembers: TeamMember[] = data?.data ?? [];

    const handleAddNew = () => {
        // TODO: Implement add new user modal/form
        console.log("Add new user");
        onAddNew?.();
    };

    const handleMemberClick = (member: TeamMember) => {
        onEditMember?.(member);
    };

    const nameTemplate = (props: TeamMember) => (
        <div>
            <div>{props.full_name}</div>
    const nameTemplate = (props: any) => (
        <div
            className="cursor-pointer"
            onClick={() => {
                const member = teamMembers.find((m) => m.id === props.id);
                if (member) handleMemberClick(member);
            }}
        >
            <div>{props.name}</div>
            <div>{props.role}</div>
        </div>
    );

    const actionsTemplate = (props: TeamMember) => {
        return <ActionMenu member={props} />;
    };

    return (
        <div className={`${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden`}>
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
            <div className="px-4 py-3 flex flex-row items-center gap-3">
                <SyncfusionButton
                    onClick={handleAddNew}
                    variant="primary"
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                    }}
                >
                    <FiPlus size={16} />
                    {formatMessage({ id: "settings.addNew" })}
                </SyncfusionButton>

                <div className={isMobile ? "flex-1" : "w-auto"}>
                    <SyncfusionInput
                        width={isMobile ? "100%" : 150}
                        placeholder={formatMessage({
                            id: "settings.enterName",
                        })}
                        value={searchQuery}
                        input={(e: any) => setSearchQuery(e.value || "")}
                    />
                </div>
            </div>

            {isLoading ? (
                <div className="px-4 py-8 text-center text-sm text-[#6B7280]">
                    {formatMessage({ id: "loading" })}
                </div>
            ) : teamMembers.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[#6B7280]">
                    {formatMessage({ id: "settings.noResults" })}
                </div>
            ) : (
                <>
                    {/* Grid - Desktop */}
                    <div className="hidden sm:block overflow-x-auto">
                        <GridComponent
                            dataSource={teamMembers}
                            allowSorting={true}
                            height="auto"
                            cssClass="team-management-grid"
                        >
                            <ColumnsDirective>
                                <ColumnDirective
                                    field="full_name"
                                    headerText={formatMessage({ id: "settings.name" })}
                                    width="150"
                                    template={nameTemplate}
                                />
                                <ColumnDirective
                                    field="email"
                                    headerText={formatMessage({
                                        id: "settings.emailAddress",
                                    })}
                                    width="200"
                                />
                                <ColumnDirective
                                    headerText={formatMessage({
                                        id: "settings.actions",
                                    })}
                                    width="80"
                                    textAlign="Left"
                                    template={actionsTemplate}
                                />
                            </ColumnsDirective>
                        </GridComponent>
                    </div>

                    {/* Card List - Mobile */}
                    <div className="sm:hidden divide-y divide-[#F3F4F6]">
                        {teamMembers.map((member) => (
                            <div
                                key={member.id}
                                className="px-4 py-3 flex items-center justify-between gap-3 cursor-pointer"
                                onClick={() => handleMemberClick(member)}
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="text-sm font-medium text-[#111827] truncate">
                                        {member.full_name}
                                    </div>
                                    <div className="text-xs text-[#6B7280] mt-0.5">
                                        {member.role}
                                    </div>
                                    <div className="text-xs text-[#6B7280] mt-0.5">
                                        {member.email}
                                    </div>
                                    <div className="text-xs text-[#9CA3AF] mt-0.5">
                                        {member.status_label}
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
