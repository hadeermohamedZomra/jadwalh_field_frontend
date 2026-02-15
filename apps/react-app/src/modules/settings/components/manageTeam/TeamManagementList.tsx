import { useState } from "react";
import { useIntl } from "react-intl";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { TextBoxComponent } from "@syncfusion/ej2-react-inputs";
import {
    GridComponent,
    ColumnsDirective,
    ColumnDirective,
} from "@syncfusion/ej2-react-grids";
import { FiPlus, FiMoreHorizontal } from "react-icons/fi";

interface TeamMember {
    id: string;
    name: string;
    role: string;
    email: string;
    lastLogin: string;
}

export default function TeamManagementList() {
    const { formatMessage, locale } = useIntl();
    const [searchQuery, setSearchQuery] = useState("");
    const isRTL = locale === "ar";

    // Sample data - replace with actual data from API
    const [teamMembers] = useState<TeamMember[]>([
        {
            id: "1",
            name: "Mansour Ali",
            role: "Account owner",
            email: "Mansour Ali",
            lastLogin: "Nov 14, 2025",
        },
        {
            id: "2",
            name: "Mansour Ali",
            role: "Project manager",
            email: "Mansour Ali",
            lastLogin: "Nov 14, 2025",
        },
    ]);

    // Filter team members based on search query
    const filteredMembers = teamMembers.filter(
        (member) =>
            member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            member.email.toLowerCase().includes(searchQuery.toLowerCase()),
    );

    const handleAddNew = () => {
        // TODO: Implement add new user functionality
        console.log("Add new user");
    };

    const handleMoreActions = (member: TeamMember) => {
        // TODO: Implement more actions menu
        console.log("More actions for:", member.name);
    };

    // Template functions for Grid columns
    const nameTemplate = (props: any) => {
        return (
            <div>
                <div>{props.name}</div>
                <div>{props.role}</div>
            </div>
        );
    };

    const moreTemplate = (props: any) => {
        return (
            <div className="flex items-center justify-center">
                <button
                    onClick={() => handleMoreActions(props)}
                    className="p-1 hover:bg-gray-100 rounded cursor-pointer"
                    aria-label="More actions"
                >
                    <FiMoreHorizontal size={18} className="text-gray-600" />
                </button>
            </div>
        );
    };

    return (
        <div className="w-full max-w-[630px] bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden">
            {/* Title Bar */}
            <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
                <h2 className="text-lg font-medium text-[#111827] py-[12px]">
                    {formatMessage({ id: "settings.teamManagement" })}
                </h2>
            </div>

            {/* Description Section */}
            <div className="px-4 py-3 border-b-[0.5px] border-[#3C3C434A]">
                <p className="text-sm text-[#000000] leading-relaxed">
                    {formatMessage({
                        id: "settings.teamManagementDescription",
                    })}
                </p>
            </div>

            {/* Controls Section */}
            <div className="px-4 py-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <ButtonComponent
                    onClick={handleAddNew}
                    cssClass="e-primary"
                    style={{
                        backgroundColor: "#000000",
                        color: "white",
                        borderRadius: "8px",
                        padding: "5px 14px",
                        fontSize: "14px",
                        fontWeight: "500",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                    }}
                >
                    <FiPlus size={16} />
                    {formatMessage({ id: "settings.addNew" })}
                </ButtonComponent>

                <div className="w-full sm:w-auto">
                    <TextBoxComponent
                        placeholder={formatMessage({
                            id: "settings.enterName",
                        })}
                        value={searchQuery}
                        change={(e: any) => setSearchQuery(e.value || "")}
                        cssClass="e-outline"
                        style={{
                            width: "100%",
                            maxWidth: "100%",
                            paddingRight: !isRTL ? "0" : "12px",
                            paddingLeft: isRTL ? "0" : "12px",
                        }}
                    />
                </div>
            </div>

            {/* Grid Section - Desktop */}
            <div className="hidden sm:block overflow-x-auto">
                <style>{`
          .team-management-grid {
            border: none !important;
          }
          .team-management-grid .e-gridheader {
            border-bottom: 1px solid #E5E7EB !important;
          }
          .team-management-grid .e-gridheader .e-headercelldiv {
            height: 40px !important;
            line-height: 40px !important;
            padding: 0 16px !important;
            overflow: visible !important;
            text-overflow: unset !important;
          }
          .team-management-grid .e-gridheader .e-headercelldiv .e-headertext {
            font-size: 12px !important;
            font-weight: 500 !important;
            line-height: 18px !important;
            color: #6B7280 !important;
            text-transform: uppercase !important;
            letter-spacing: 0.05em !important;
          }
          .team-management-grid .e-gridheader .e-headercell {
            height: 40px !important;
            padding: 0 !important;
            background-color: #F9FAFB !important;
          }
          .team-management-grid .e-row {
            height: 64px !important;
          }
          .team-management-grid .e-row td {
            height: 64px !important;
            padding: 0 16px !important;
            vertical-align: middle !important;
            border-color: #F3F4F6 !important;
          }
          .team-management-grid .e-row td div {
            font-size: 14px !important;
            font-weight: 400 !important;
            color: #374151 !important;
          }
          .team-management-grid .e-gridcontent {
            overflow-y: auto !important;
          }
          .team-management-grid .e-pager {
            display: none !important;
          }
          .team-management-grid .e-gridcontent .e-content {
            overflow: hidden !important;
          }
        .team-management-grid .e-rowcell{
        overflow: hidden !important;
        }
        `}</style>
                <GridComponent
                    dataSource={filteredMembers}
                    allowSorting={true}
                    height="auto"
                    cssClass="team-management-grid"
                >
                    <ColumnsDirective>
                        <ColumnDirective
                            field="name"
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
                            field="lastLogin"
                            headerText={formatMessage({
                                id: "settings.lastLogin",
                            })}
                            width="200"
                        />
                        <ColumnDirective
                            headerText={formatMessage({ id: "settings.more" })}
                            width="80"
                            textAlign="Center"
                            template={moreTemplate}
                        />
                    </ColumnsDirective>
                </GridComponent>
            </div>

            {/* Card List - Mobile */}
            <div className="sm:hidden divide-y divide-[#F3F4F6]">
                {filteredMembers.map((member) => (
                    <div
                        key={member.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                        <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-[#111827] truncate">
                                {member.name}
                            </div>
                            <div className="text-xs text-[#6B7280] mt-0.5">
                                {member.role}
                            </div>
                            <div className="text-xs text-[#6B7280] mt-0.5">
                                {member.email}
                            </div>
                            <div className="text-xs text-[#9CA3AF] mt-0.5">
                                {formatMessage({ id: "settings.lastLogin" })}:{" "}
                                {member.lastLogin}
                            </div>
                        </div>
                        <button
                            onClick={() => handleMoreActions(member)}
                            className="p-1 hover:bg-gray-100 rounded cursor-pointer shrink-0"
                            aria-label="More actions"
                        >
                            <FiMoreHorizontal
                                size={18}
                                className="text-gray-600"
                            />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
