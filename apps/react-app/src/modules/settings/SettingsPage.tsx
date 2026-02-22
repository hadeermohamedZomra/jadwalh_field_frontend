import { useState, useRef } from "react";
import { useIntl } from "react-intl";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { SettingsSidebar } from "./components/SettingsSidebar";
import CompanyProfile from "./components/companyProfile";
import type { TeamMember } from "./types";
import TeamManagementList from "./components/manageTeam/TeamManagementList";
import { AddMemberForm } from "./components/manageTeam/AddMemberForm";

import { HiMiniArrowRight } from "react-icons/hi2";
import { useNavigate, useParams } from "react-router-dom";
import { SyncfusionSelect } from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";

export default function SettingsPage() {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";

  const { tabId: activeTab = "company-settings" } = useParams<{
    tabId: string;
  }>();
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const navigate = useNavigate();
  const isMobile = useMediaQuery("(max-width: 1000px)");

  const renderActiveTab = () => {
    switch (activeTab) {
      case "company-settings":
        return <CompanyProfile />;
      case "business-profile":
        return <div>business profile</div>; 
      case "products-services":
        return <div>products services</div>;
      case "custom-fields":
        return <div>custom fields</div>;
      case "automations":
        return <div>automations</div>;
      case "manage-team":
        return (
          <TeamManagementList
            onAddNew={() => setIsAddingMember(true)}
            onEditMember={(member: TeamMember) => {
              setEditingMemberId(member.id);
            }}
          />
        );
      case "work-settings":
        return <div>work settings</div>;
      case "schedule":
        return <div>work settings</div>;
      case "location-services":
        return <div> location </div>;
      case "route-optimization":
          return <div>route optimization</div>;
      case "job-forms":
        return <div>job forms</div>;
      case "client-hub":
        return <div>client hub</div>;
      case "emails-text-messages":
        return <div>emails text messages</div>;
      case "requests":
        return <div>requests</div>;
      case "bookings":
        return <div>bookings</div>;
      case "payment-integrations":
        return (
          <div className="w-full">
            <h2
              className={`text-2xl font-bold text-gray-900 mb-4 ${isRTL ? "text-right" : "text-left"}`}
            >
              {intl.formatMessage({
                id: `settings.sidebar.${activeTab.replace(/-/g, "")}` as any,
              }) || activeTab}
            </h2>
            <p className="text-gray-600">
              {intl.formatMessage({ id: "settings.title" })} - {activeTab}
            </p>
          </div>
        );
      default:
        return null;
    }
  };

  // When adding or editing a member, render the form full-width (no sidebar)
  if (isAddingMember) {
    return <AddMemberForm mode="add" onBack={() => setIsAddingMember(false)} />;
  }

  if (editingMemberId) {
    return (
      <AddMemberForm
        mode="edit"
        memberId={editingMemberId}
        onBack={() => setEditingMemberId(null)}
      />
    );
  }

  return (
    <div
      className={`min-h-screen bg-[#f5f5f5] ${isRTL ? "rtl" : "ltr"} ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="w-full flex flex-col align-center justify-center">
        {/* Left Sidebar Navigation */}
        <div className="w-full flex items-center justify-center py-[15px]">
          <div
            className={`flex items-center justify-between ${isMobile ? "w-full" : "w-[950px]"}`}
          >
            <div
              className="flex gap-2 items-center cursor-pointer"
              onClick={() => navigate("/home")}
            >
              <HiMiniArrowRight className="w-4 h-4" />
              <p className="text-lg font-medium text-[#111827]">
                {intl.formatMessage({ id: "settings.title" })}
              </p>
            </div>
          </div>
        </div>
        {/* Main Content Area */}
        <main className="flex-1">
          <div
            className={`flex justify-center gap-4 ${isMobile ? "flex-col items-center" : "flex-row"}`}
          >
            {!isMobile ? (
              <SettingsSidebar />
            ) : (
              <SyncfusionSelect
                change={(e: any) => navigate(`/settings/${e.value}`)}
                dataSource={[
                  {
                    value: "company-settings",
                    text: intl.formatMessage({
                      id: "settings.sidebar.companySettings",
                    }),
                  },
                  {
                    value: "business-profile",
                    text: intl.formatMessage({
                      id: "settings.sidebar.businessProfile",
                    }),
                  },
                  {
                    value: "products-services",
                    text: intl.formatMessage({
                      id: "settings.sidebar.productsServices",
                    }),
                  },
                  {
                    value: "custom-fields",
                    text: intl.formatMessage({
                      id: "settings.sidebar.customFields",
                    }),
                  },
                  {
                    value: "automations",
                    text: intl.formatMessage({
                      id: "settings.sidebar.automations",
                    }),
                  },
                  {
                    value: "manage-team",
                    text: intl.formatMessage({
                      id: "settings.sidebar.manageTeam",
                    }),
                  },
                  {
                    value: "work-settings",
                    text: intl.formatMessage({
                      id: "settings.sidebar.workSettings",
                    }),
                  },
                  {
                    value: "schedule",
                    text: intl.formatMessage({
                      id: "settings.sidebar.schedule",
                    }),
                  },
                  {
                    value: "location-services",
                    text: intl.formatMessage({
                      id: "settings.sidebar.locationServices",
                    }),
                  },
                  {
                    value: "route-optimization",
                    text: intl.formatMessage({
                      id: "settings.sidebar.routeOptimization",
                    }),
                  },
                  {
                    value: "job-forms",
                    text: intl.formatMessage({
                      id: "settings.sidebar.jobForms",
                    }),
                  },
                  {
                    value: "client-hub",
                    text: intl.formatMessage({
                      id: "settings.sidebar.clientHub",
                    }),
                  },
                  {
                    value: "payment-integrations",
                    text: intl.formatMessage({
                      id: "settings.sidebar.paymentIntegrations",
                    }),
                  },
                ]}
                className="w-full max-w-[70%] bg-white"
                fields={{ text: "text", value: "value" }}
                value={activeTab}
              />
            )}
            <div className={`${isMobile ? "w-full" : ""}`}>
              {renderActiveTab()}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
